"""11/29(일 17시) 조용필 셋째 날 'H 같은 공연 전날 보정' 10분 모델을 공연 전에 고정하고, 11/28(토 18시)을 채점해요.
- 11/28 실측 10분 곡선과 11/28 예측의 오차(실제 증가 − 예측 증가, 그날 새벽 기준)를 공연 시작 기준으로 맞춰(18시 → 17시, 10분 칸 −6)
  11/29 고정 예측(tenmin_forecasts_20261126.json)에 0.8배 더함. 시작 −6시간 ~ +6시간만(11/28 carry와 같은 창).
- 두 갈래:
    '… +H(11/28 고정본 오차)'  = 11/29 고정 + 0.8 × (11/28 실측 − 11/28 고정 예측)
    '… +H(11/28 carry본 오차)' = 11/29 고정 + 0.8 × (11/28 실측 − 11/28 carry 예측)   ← 어제 실제로 낸 carry 예측의 오차를 이어 씀
- 실측: 서울시 실시간 '올림픽공원'(5분)을 PPLTN_TIME 기준 10분 평균(맥 citydata와 같은 방식). 맥이 잠든 동안 빈 칸이 있어 Supabase samples에서 뽑은 값을 씀.
  실측 값 파일은 저장소에 올리지 않아요(맥 data/checks에 둠).
사용: python3 analysis/tenmin_carry_20261129.py <rt10.csv>  (열: d,k,mid,lo,hi)"""
import sys, os, json, hashlib, datetime as dt, numpy as np, pandas as pd
HERE = os.path.dirname(os.path.abspath(__file__)); NB = 144; MIN10 = np.arange(NB) * 10
rt = pd.read_csv(sys.argv[1]); RT = {(r.d, int(r.k)): (r.mid, r.lo, r.hi) for r in rt.itertuples()}
def curve(d, i=0): return np.array([RT[(d, k)][i] if (d, k) in RT else np.nan for k in range(NB)])
def dawn_of(d):
    v = [RT[(d, k)][0] for k in range(12, 30) if (d, k) in RT]
    return float(np.median(v)) if v else None
def score(d, base, M, beta):  # tenmin.py score와 같은 식
    tr, lo, hi = curve(d), curve(d, 1), curve(d, 2); out = {}
    for name, inc in M.items():
        p = base + np.array(inc, float); p2 = p.copy()
        for k in range(12, NB): p2[k] = p[k] + beta * ((tr[k - 12] if not np.isnan(tr[k - 12]) else p[k - 12]) - p[k - 12])
        m = (MIN10 >= 420) & ~np.isnan(tr); r = {}
        for lab, q in (('내일', p), ('2시간 앞', p2)):
            e = np.abs(q[m] - tr[m]); t30 = tr[m][: (m.sum() // 3) * 3].reshape(-1, 3).mean(1); q30 = q[m][: (m.sum() // 3) * 3].reshape(-1, 3).mean(1)
            r[lab] = dict(acc=round(100 * (1 - e.sum() / tr[m].sum()), 1), mae=round(float(e.mean())), inband=round(100 * float(np.mean((q[m] >= lo[m]) & (q[m] <= hi[m]))), 0), acc30=round(100 * (1 - np.abs(q30 - t30).sum() / t30.sum()), 1))
        out[name] = r
    return out
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]
FP, CP = os.path.join(HERE, 'tenmin_forecasts_20261126.json'), os.path.join(HERE, 'tenmin_forecasts_20261128_carry.json')
F, C = json.load(open(FP, encoding='utf-8')), json.load(open(CP, encoding='utf-8'))
P, D, ALPHA = '2026-11-28', '2026-11-29', 0.8
f28, c28, f29 = F['days'][P], C['days'][P], F['days'][D]
# 1) 11/28 채점: 고정본 vs carry본
M28 = {**{k: v for k, v in f28['models'].items()}, **{k: v for k, v in c28['models'].items()}}
sc = {lab: score(P, base, M28, f28['beta']) for lab, base in (('고정한 새벽 값', f28['anchor']), ('그날 새벽 값', dawn_of(P)))}
# 2) 11/29 H
act = curve(P) - dawn_of(P); sp, sd = int(round(f28['start'] * 6)), int(round(f29['start'] * 6)); sh = sd - sp
win = np.arange(max(0, sp - 36), min(NB, sp + 36))
def carry(base29, inc28):
    r = act - np.array(inc28, float); rr = pd.Series(r[win]).interpolate(limit_direction='both').values; m = np.array(base29, float).copy()
    for j, k in enumerate(win):
        t = k + sh
        if 0 <= t < NB: m[t] += ALPHA * rr[j]
    return [round(float(x)) for x in m], (round(float(np.nanmean(np.abs(r[win])))), round(float(np.nanmean(r[win]))))
out = {'made_at': dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).isoformat(timespec='minutes'),
       'note': "11/29 'H 같은 공연 전날 보정' 모델. 각 값은 그날 새벽 값(anchor)에 더할 10분별 증가(명). 11/29 고정 모델 + 0.8 × 11/28 오차(시작 기준으로 −6칸 옮김, 시작 −6시간~+6시간만). 오차는 11/28 고정본 기준과 carry본 기준 두 갈래.",
       'from': {'forecasts': 'analysis/tenmin_forecasts_20261126.json (sha256 %s)' % sha(FP), 'carry_20261128': 'analysis/tenmin_forecasts_20261128_carry.json (sha256 %s)' % sha(CP),
                'prev_day': P, 'prev_dawn': round(dawn_of(P)), 'alpha': ALPHA, 'shift_10min': sh, 'window_rel_h': [-6, 6], 'rt': '서울시 실시간 올림픽공원 10분 평균(Supabase samples, PPLTN_TIME 기준), 저장소에 없음'},
       'days': {D: {k: f29[k] for k in f29 if k != 'models'}}}
out['days'][D]['models'] = {}; dbg = {}
for name, base in f29['models'].items():
    m1, e1 = carry(base, f28['models'][name]); out['days'][D]['models'][name + ' +H(11/28 고정본 오차)'] = m1; dbg[name + ' 고정본'] = e1
    cn = name + ' +H 전날 보정'
    if cn in c28['models']:
        m2, e2 = carry(base, c28['models'][cn]); out['days'][D]['models'][name + ' +H(11/28 carry본 오차)'] = m2; dbg[name + ' carry본'] = e2
dst = os.path.join(HERE, 'tenmin_forecasts_20261129_carry.json')
json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False)
json.dump({'day': P, 'scored_at': out['made_at'], 'slots_07_24': int(np.sum(~np.isnan(curve(P)[42:]))), 'dawn': dawn_of(P), 'anchor': f28['anchor'], 'score': sc,
           'err_window_mean_abs_and_mean(실제−예측)': dbg}, open(os.path.join(HERE, 'tenmin_score_20261128.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('11/28 새벽', dawn_of(P), '고정 새벽', f28['anchor'], '| 07~24시 칸', int(np.sum(~np.isnan(curve(P)[42:]))))
for lab, res in sc.items():
    print('\n== 11/28 채점(%s)' % lab)
    for name, r in sorted(res.items(), key=lambda x: -x[1]['내일']['acc']): print('   %-34s 내일 %5.1f%% (%4d명, 범위 안 %3.0f%%) | 2시간 앞 %5.1f%% (%4d명)' % (name, r['내일']['acc'], r['내일']['mae'], r['내일']['inband'], r['2시간 앞']['acc'], r['2시간 앞']['mae']))
a = f29['anchor']; print('\n11/29 예측(고정 새벽 %d명 + 증가):' % a)
for nm, mm in out['days'][D]['models'].items(): print('  %-46s 15:00 %6d  17:00 %6d  18:00 %6d  19:00 %6d  20:00 %6d' % (nm, a + mm[90], a + mm[102], a + mm[108], a + mm[114], a + mm[120]))
print('sha256', sha(dst), '스크립트', sha(os.path.abspath(__file__)))

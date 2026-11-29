"""조용필 공연 3일(11/27 금 19시, 11/28 토 18시, 11/29 일 17시) 10분 사람 수 모델 채점.
- 고정 모델(tenmin_forecasts_20261126.json, 11/26에 고정): A 계단, B 직선, C 매끈, G 공연 시각 맞춤, G ×0.84, E 11/22 실시간, F 섞기
- 전날 보정 H: 11/28은 tenmin_forecasts_20261128_carry.json(11/28 새벽 고정), 11/29는 tenmin_forecasts_20261129_carry.json(11/29 새벽 고정).
  11/29의 주 H는 11/28과 같은 규칙인 '11/28 고정본 오차'(= 11/29 고정 + 0.8 × (11/28 실측 − 11/28 고정 예측)). '11/28 carry본 오차'는 참고.
- 실측: 서울시 실시간 '올림픽공원' 5분 값을 PPLTN_TIME 기준 10분 평균(Supabase samples). 맥 citydata에 있는 칸과는 모두 같은 값(11/29 131칸 확인).
  실측 값 파일은 저장소에 올리지 않아요(맥 data/checks/rt10_supabase_*.csv).
- 채점 식은 tenmin.py score와 같음: 07~24시 10분 칸, 정확도 = 100 × (1 − Σ|예측−실제| ÷ Σ실제), 2시간 앞 = 예측 + β × (2시간 전 실제 − 그때 예측).
- 11/26(목, 공연 없음) 평일 모델(A·B·C·S 사이트·E·F)도 같은 식으로 채점해 tenmin_score_20261126.json에 남겨요(실측 = 맥 citydata 10분 평균, 144칸 빠짐 없음).
사용: python3 analysis/tenmin_score_3days.py rt10_supabase_20261127_28.csv rt10_supabase_20261129.csv [rt10_mac_20261126.csv]"""
import sys, os, json, hashlib, datetime as dt, numpy as np, pandas as pd
HERE = os.path.dirname(os.path.abspath(__file__)); NB = 144; MIN10 = np.arange(NB) * 10
rt = pd.concat([pd.read_csv(p) for p in sys.argv[1:]]); RT = {(r.d, int(r.k)): (r.mid, r.lo, r.hi) for r in rt.itertuples()}
def curve(d, i=0): return np.array([RT[(d, k)][i] if (d, k) in RT else np.nan for k in range(NB)])
def dawn_of(d):
    v = [RT[(d, k)][0] for k in range(12, 30) if (d, k) in RT]
    return float(np.median(v)) if v else None
def pred(d, base, inc, beta):
    tr = curve(d); p = base + np.array(inc, float); p2 = p.copy()
    for k in range(12, NB): p2[k] = p[k] + beta * ((tr[k - 12] if not np.isnan(tr[k - 12]) else p[k - 12]) - p[k - 12])
    return p, p2
def score(d, base, M, beta):  # tenmin.py score와 같은 식
    tr, lo, hi = curve(d), curve(d, 1), curve(d, 2); out = {}
    for name, inc in M.items():
        p, p2 = pred(d, base, inc, beta); m = (MIN10 >= 420) & ~np.isnan(tr); r = {}
        for lab, q in (('내일', p), ('2시간 앞', p2)):
            e = np.abs(q[m] - tr[m]); t30 = tr[m][: (m.sum() // 3) * 3].reshape(-1, 3).mean(1); q30 = q[m][: (m.sum() // 3) * 3].reshape(-1, 3).mean(1)
            r[lab] = dict(acc=round(100 * (1 - e.sum() / tr[m].sum()), 1), mae=round(float(e.mean())), inband=round(100 * float(np.mean((q[m] >= lo[m]) & (q[m] <= hi[m]))), 0), acc30=round(100 * (1 - np.abs(q30 - t30).sum() / t30.sum()), 1),
                          sum_abs=float(e.sum()), sum_true=float(tr[m].sum()))
        out[name] = r
    return out
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
FP, C28, C29 = (os.path.join(HERE, f) for f in ('tenmin_forecasts_20261126.json', 'tenmin_forecasts_20261128_carry.json', 'tenmin_forecasts_20261129_carry.json'))
F, H28, H29 = (json.load(open(p, encoding='utf-8')) for p in (FP, C28, C29))
DAYS = ['2026-11-27', '2026-11-28', '2026-11-29']; BASE = list(F['days']['2026-11-27']['models'])
now = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).isoformat(timespec='minutes')
strip = lambda S: {a: {m: {k: {x: y for x, y in v.items() if x not in ('sum_abs', 'sum_true')} for k, v in r.items()} for m, r in res.items()} for a, res in S.items()}
# 0) 11/26 평일(있으면)
if ('2026-11-26', 50) in RT:
    d = '2026-11-26'; f = F['days'][d]
    sc26 = {lab: score(d, base, f['models'], f['beta']) for lab, base in (('그날 새벽 값', dawn_of(d)), ('고정한 새벽 값', f['anchor']))}
    json.dump({'day': d, 'scored_at': now, 'slots_07_24': int(np.sum(~np.isnan(curve(d)[42:]))), 'dawn': dawn_of(d), 'anchor': f['anchor'], 'forecasts_sha256': {'fixed': sha(FP)[:16]}, 'score': strip(sc26)},
              open(os.path.join(HERE, 'tenmin_score_20261126.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('11/26 새벽', dawn_of(d), '고정', f['anchor'])
    for m, r in sorted(sc26['그날 새벽 값'].items(), key=lambda x: -x[1]['내일']['acc']): print('   %-14s 내일 %5.1f%% (%4d명) | 2시간 앞 %5.1f%% (%4d명)' % (m, r['내일']['acc'], r['내일']['mae'], r['2시간 앞']['acc'], r['2시간 앞']['mae']))
# 1) 11/29 하루(고정 + H 두 갈래), 새벽 값 두 가지
d = '2026-11-29'; f = F['days'][d]; M = {**f['models'], **H29['days'][d]['models']}
sc29 = {lab: score(d, base, M, f['beta']) for lab, base in (('고정한 새벽 값', f['anchor']), ('그날 새벽 값', dawn_of(d)))}
json.dump({'day': d, 'scored_at': now, 'slots_07_24': int(np.sum(~np.isnan(curve(d)[42:]))), 'dawn': dawn_of(d), 'anchor': f['anchor'],
           'forecasts_sha256': {'fixed': sha(FP)[:16], 'carry_20261129': sha(C29)[:16]}, 'score': strip(sc29)},
          open(os.path.join(HERE, 'tenmin_score_20261129.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# 2) 세 날 표(고정한 새벽 값 기준) + 둘째 날 이후(11/28·29) 합산
A = '고정한 새벽 값'; tab = {}; pool = {}
for d in DAYS:
    f = F['days'][d]; M = dict(f['models'])
    if d == '2026-11-28': M.update({k.replace(' +H 전날 보정', ' +H'): v for k, v in H28['days'][d]['models'].items()})
    if d == '2026-11-29':
        for k, v in H29['days'][d]['models'].items():
            if k.endswith('+H(11/28 고정본 오차)'): M[k.replace(' +H(11/28 고정본 오차)', ' +H')] = v
            else: M[k.replace(' +H(11/28 carry본 오차)', ' +H(carry본 참고)')] = v
    res = score(d, f['anchor'], M, f['beta']); tab[d] = {m: {k: r[k]['acc'] for k in ('내일', '2시간 앞')} for m, r in res.items()}
    if d != '2026-11-27':
        for m, r in res.items():
            for k in ('내일', '2시간 앞'):
                a = pool.setdefault(m, {}).setdefault(k, [0.0, 0.0]); a[0] += r[k]['sum_abs']; a[1] += r[k]['sum_true']
second = {m: {k: round(100 * (1 - v[0] / v[1]), 1) for k, v in r.items()} for m, r in pool.items()}
summary = {'made_at': now, 'anchor': A, 'slots_07_24_each_day': 102, 'rule_H': "고정 + 0.8 × 전날 (실측 − 고정 예측), 시작 기준으로 옮김, 시작 −6~+6시간 (11/28·29 새벽에 고정)",
           'forecasts_sha256': {'fixed': sha(FP)[:16], 'carry_20261128': sha(C28)[:16], 'carry_20261129': sha(C29)[:16]},
           'by_day': tab, 'second_day_on_pooled(11/28+11/29)': second,
           'note': '2025 시험(showmodel.py, 시간별, 둘째 날 이후 큰 공연 81→89%)과 같은 비교: 둘째 날 이후 고정 모델 vs 같은 모델 +H. 두 날뿐이라 유의성 판정 없음.'}
json.dump(summary, open(os.path.join(HERE, 'tenmin_score_20261127_29.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('11/29 새벽', dawn_of('2026-11-29'), '| 07~24시 칸', int(np.sum(~np.isnan(curve('2026-11-29')[42:]))))
for m in BASE:
    row = [tab['2026-11-27'][m]['내일'], tab['2026-11-28'][m]['내일'], tab['2026-11-28'].get(m + ' +H', {}).get('내일'), tab['2026-11-29'][m]['내일'], tab['2026-11-29'].get(m + ' +H', {}).get('내일'), tab['2026-11-29'].get(m + ' +H(carry본 참고)', {}).get('내일')]
    row2 = [tab['2026-11-27'][m]['2시간 앞'], tab['2026-11-28'][m]['2시간 앞'], tab['2026-11-28'].get(m + ' +H', {}).get('2시간 앞'), tab['2026-11-29'][m]['2시간 앞'], tab['2026-11-29'].get(m + ' +H', {}).get('2시간 앞'), tab['2026-11-29'].get(m + ' +H(carry본 참고)', {}).get('2시간 앞')]
    print('%-34s 내일 27 %s | 28 %s → H %s | 29 %s → H %s (carry %s)' % (m, *row)); print('%-34s 2시간 27 %s | 28 %s → H %s | 29 %s → H %s (carry %s)' % ('', *row2))
    print('%-34s 둘째 날 이후 합산 내일 %s → H %s | 2시간 %s → H %s' % ('', second[m]['내일'], second[m + ' +H']['내일'], second[m]['2시간 앞'], second[m + ' +H']['2시간 앞']))

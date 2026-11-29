"""공연 날 사람 수 예측을 '모델을 고정한 채로' 2024년과 2025년에 각각 채점해요(2026-11-30, 갱민 요청).
모델(바꾸지 않고 그대로 씀)
  M0 사이트 방식: 7종류(월~목 / 금·토·일 × KSPO DOME 공연 있음·없음, 평일 공휴일은 공연 없으면 월~목)별 시계 시각 중앙값을 그날 새벽(2~4시 중앙값)에 더함.
     showmodel.py의 m0_cls와 같은 규칙. 배우는 자료는 '다른 해 전체'(2024 채점은 2025로, 2025 채점은 2024로 배움) = 채점하는 해를 전혀 보지 않음.
  H 같은 공연 전날 보정: 같은 공연(이름)이 3일 안에 앞서 있었으면, 그날 (실제 − M0 예측)을 시작 시각 기준으로 옮겨 0.8배 더함(시작 −6 ~ +5시간 칸).
     kopis_size.py carry()와 같은 규칙 = 11/28·29 실시간 채점에 쓴 규칙의 시간별 판.
  2시간 앞: 예측 + 0.82 × (2시간 전 실제 − 그때 예측) (사이트 공연 날 규칙).
자료: 서울시 생활인구 행정동 11710566(KSPO DOME이 있는 동) 시간별 2024·2025(livingpop_songpa_2024_2025.csv),
      KSPO DOME 공연 날·시작 시각·공연 이름 checks/patterns_2024_2025.csv(2024 97일, 2025 115일), 공휴일(2025 holidays.csv, 2024 아래 목록).
채점: 07~23시, 정확도 = 100 × (1 − Σ|예측 − 실제| ÷ Σ실제). 행정동은 사는 사람이 많아(새벽 약 1만 5천 명) 이 정확도가 공원 영역보다 높게 나와서,
      '늘어난 사람 기준'(1 − Σ|오차| ÷ Σ|실제 − 새벽|)과 시간당 평균 오차(명)도 같이 남겨요. 신뢰구간 = 같은 공연(이름) 묶음째 재표집 10,000번, 95%.
사용: data 폴더에서 python3 ../analysis/showday_fixed_2024_2025.py → ../analysis/showday_fixed_2024_2025.json(요약만)"""
import json, os, numpy as np, pandas as pd, warnings; warnings.filterwarnings('ignore')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'showday_fixed_2024_2025.json')
H24 = ['20240101', '20240209', '20240210', '20240211', '20240212', '20240301', '20240410', '20240505', '20240506', '20240515', '20240606', '20240815',
       '20240916', '20240917', '20240918', '20241001', '20241003', '20241009', '20241225']
HOL = set(H24) | set(pd.read_csv('holidays.csv', encoding='utf-8-sig', dtype=str).date)
L = pd.read_csv('livingpop_songpa_2024_2025.csv', dtype={'date': str, 'hour': str, 'dong': str}, encoding='utf-8-sig'); L = L[L.dong == '11710566']
L['d'] = pd.to_datetime(L.date).dt.strftime('%Y-%m-%d'); L['h'] = L.hour.astype(int)
Y = L.pivot_table(index='d', columns='h', values='total').dropna(); DAWN = Y[[2, 3, 4]].median(axis=1); INC = Y.sub(DAWN, axis=0)
P = pd.read_csv('checks/patterns_2024_2025.csv', encoding='utf-8-sig')
ST = {r.d: float(r.시작) for r in P.itertuples() if r.d in Y.index}; NAME = {r.d: str(r.이름) for r in P.itertuples()}
days = list(Y.index); wd = {d: pd.Timestamp(d).weekday() for d in days}
def cls(d):  # showmodel.py m0_cls와 같은 규칙
    b = wd[d]; big = d in ST
    if b < 4: return 'wk'
    k = 'fri' if b == 4 else 'sat' if b == 5 else 'hol'
    if d.replace('-', '') in HOL and b < 5 and not big: k = 'wk'
    return k + ('_show' if big else '')
def fit(train):
    C = {}
    for d in train: C.setdefault(cls(d), []).append(INC.loc[d].values)
    return {k: np.median(v, axis=0) for k, v in C.items()}
def prev_run(d):
    c = [x for x in ST if x < d and NAME.get(x) == NAME.get(d) and (pd.Timestamp(d) - pd.Timestamp(x)).days <= 3]
    return max(c) if c else None
HRS = list(range(7, 24)); R = {}
for yr, tr in (('2024', '2025'), ('2025', '2024')):
    M = fit([d for d in days if d.startswith(tr)]); test = sorted(d for d in ST if d.startswith(yr))
    m0 = {d: M.get(cls(d), M['wk']).copy() for d in test}; h = {d: v.copy() for d, v in m0.items()}
    for d in test:
        p = prev_run(d)
        if p is None or p not in m0: continue
        r = INC.loc[p].values - m0[p]; sp, sd = int(ST[p]), int(ST[d])
        for rel in range(-6, 6):
            if 0 <= sp + rel < 24 and 0 <= sd + rel < 24: h[d][sd + rel] += 0.8 * r[sp + rel]
    def ahead2(pr, d):
        y = Y.loc[d].values; p = DAWN[d] + pr[d]; q = p.copy()
        for k in range(2, 24): q[k] = p[k] + 0.82 * (y[k - 2] - p[k - 2])
        return q
    R[yr] = dict(test=test, first=[d for d in test if prev_run(d) is None], later=[d for d in test if prev_run(d) is not None],
                 pred={'M0 내일': {d: DAWN[d] + m0[d] for d in test}, 'H 내일': {d: DAWN[d] + h[d] for d in test},
                       'M0 2시간 앞': {d: ahead2(m0, d) for d in test}, 'H 2시간 앞': {d: ahead2(h, d) for d in test}})
rng = np.random.default_rng(20261130); B = 10000
def parts(pr, ds):  # 날마다 Σ|오차|, Σ실제
    return np.array([np.abs(pr[d][HRS] - Y.loc[d, HRS].values).sum() for d in ds]), np.array([Y.loc[d, HRS].values.sum() for d in ds])
def boot(ds, *prs):
    cl = sorted({NAME[d] for d in ds}); idx = {c: [i for i, d in enumerate(ds) if NAME[d] == c] for c in cl}
    P_ = [parts(pr, ds) for pr in prs]; acc = lambda e, a: 100 * (1 - e.sum() / a.sum())
    est = [acc(e, a) for e, a in P_]; bs = np.empty((B, len(prs)))
    for b in range(B):
        pick = np.concatenate([idx[cl[j]] for j in rng.integers(0, len(cl), len(cl))]); bs[b] = [acc(e[pick], a[pick]) for e, a in P_]
    return est, bs, len(cl)
out = {'made_at': pd.Timestamp.now(tz='Asia/Seoul').isoformat(timespec='minutes'), 'unit': '행정동 11710566 시간별 생활인구, 07~23시', 'train': '다른 해 전체', 'boot': B, 'years': {}}
for yr, r in R.items():
    Y_ = {}
    for grp, ds in (('전체', r['test']), ('첫날', r['first']), ('둘째 날 이후', r['later'])):
        g = {'days': len(ds)}
        for lab in ('내일', '2시간 앞'):
            keys = ['M0 ' + lab] + (['H ' + lab] if grp == '둘째 날 이후' else [])
            est, bs, ncl = boot(ds, *[r['pred'][k] for k in keys]); g['tours'] = ncl
            for i, k in enumerate(keys):
                e, a = parts(r['pred'][k], ds); daily = 100 * (1 - e / a)
                g[k] = dict(acc=round(est[i], 1), ci95=[round(float(np.percentile(bs[:, i], 2.5)), 1), round(float(np.percentile(bs[:, i], 97.5)), 1)],
                            day_p10=round(float(np.percentile(daily, 10)), 1), day_med=round(float(np.median(daily)), 1), mae=round(float(e.sum() / len(ds) / len(HRS))),
                            inc_acc=round(float(100 * (1 - e.sum() / sum(np.abs(INC.loc[d, HRS].values).sum() for d in ds))), 1))
            if len(keys) == 2:
                dd = bs[:, 1] - bs[:, 0]; g['H − M0 ' + lab] = dict(diff=round(est[1] - est[0], 1), ci95=[round(float(np.percentile(dd, 2.5)), 1), round(float(np.percentile(dd, 97.5)), 1)], p_le0=round(float(np.mean(dd <= 0)), 4))
        Y_[grp] = g
    out['years'][yr] = Y_
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for yr, Y_ in out['years'].items():
    for grp, g in Y_.items():
        s = ' | '.join(f"{k} {v['acc']}% ({v['ci95'][0]}~{v['ci95'][1]}, 하루 10% {v['day_p10']}%)" for k, v in g.items() if isinstance(v, dict) and 'acc' in v)
        dfs = ' | '.join(f"{k} {v['diff']:+}%p ({v['ci95'][0]:+}~{v['ci95'][1]:+})" for k, v in g.items() if k.startswith('H − M0'))
        print(f"{yr} {grp} {g['days']}일·공연 {g['tours']}개: {s} {dfs}")

"""W2(고정한 세 저녁 표)를 2024·2025 KSPO DOME 정시 시작 공연 전체에 적용해 10분 추정 곡선을 만들어요(2026-11-28 23시 갱민 요청).
- 1시간 값: 행정동 11710566 생활인구(livingpop_songpa_2024_2025.csv), S−4 ~ S+1 6칸. 공연 목록: checks/patterns_2024_2025.csv.
- 같은 1시간 값을 C(평균 보존 매끈, 확률표 없음)로도 나눠 나란히 둬요. 두 결과가 비슷하면 자료에서 나온 것, 다르면 확률표가 만든 몫이에요.
- 공연마다 −180~+60분 10분 칸 24개에서:
  - 10분당 증가: 120~60분 전 평균, 60분 전~시작 평균, 둘의 비(뒤 ÷ 앞)
  - 10분 증가가 가장 큰 칸(가운데 시각)
  - 증가 50% 시각: lo = 처음 3칸 평균, hi = 시작 뒤 6칸 평균
- 실측이 아닌 추정이에요. 1시간 합계만 실측과 같아요.
사용: data 폴더에서 python3 ../analysis/arrivalw2_apply.py → checks/arrivalw2_apply_2024_2025.json(공연별, 맥에만), ../analysis/arrivalw2_apply_summary.json"""
import sys, json, numpy as np, pandas as pd
sys.path.insert(0, '../analysis')
from arrivalw2 import W2, mp_blocks, TAU

T = json.load(open('checks/arrivalw2_table_20261129.json'))
g = np.array(T['g'])
P = pd.read_csv('checks/patterns_2024_2025.csv', encoding='utf-8-sig')
L = pd.read_csv('livingpop_songpa_2024_2025.csv', dtype={'date': str, 'hour': str, 'dong': str}, encoding='utf-8-sig')
L = L[L.dong == '11710566']
POP = {(r.date, int(r.hour)): r.total for r in L.itertuples()}


def feats(v):
    inc = np.diff(v)  # inc[i] = v[i+1] − v[i], 칸 경계 시각 TAU[i]+5
    edge = TAU[:-1] + 5
    a = inc[(edge > -120) & (edge <= -60)].mean()
    b = inc[(edge > -60) & (edge <= 0)].mean()
    lo, hi = v[:3].mean(), v[18:].mean()
    lv = lo + 0.5 * (hi - lo)
    t50 = int(TAU[int(np.argmax(v >= lv))]) if (hi > lo and (v >= lv).any()) else None
    pre = edge <= 0
    return dict(per10_120_60=float(a), per10_60_0=float(b), ratio=float(b / a) if a > 0 else None,
                maxinc_at=int(edge[pre][int(np.argmax(inc[pre]))]), t50=t50)


rows = []
for r in P.itertuples():
    S = int(round(r.시작 * 60))
    if S % 60:
        continue
    h, dd = S // 60, r.d.replace('-', '')
    H = [POP.get((dd, h + k)) for k in range(-4, 2)]
    if any(x is None for x in H):
        continue
    w2 = W2(H, g)[6:30]
    c = mp_blocks(H)[6:30]
    rows.append(dict(d=r.d, year=int(r.해), name=r.이름, start=f'{h:02d}:00', W2=feats(w2), C=feats(c),
                     curves=dict(W2=np.round(w2).tolist(), C=np.round(c).tolist())))


def dist(a):
    a = np.array([x for x in a if x is not None], float)
    return dict(n=int(len(a)), min=float(a.min()), p10=float(np.percentile(a, 10)), median=float(np.median(a)),
                p90=float(np.percentile(a, 90)), max=float(a.max()))


K = ['per10_120_60', 'per10_60_0', 'ratio', 'maxinc_at', 't50']
summ = dict(made='2026-11-28', table_sha256_prefix='94009d21', n=len(rows),
            W2={k: dist([x['W2'][k] for x in rows]) for k in K},
            C={k: dist([x['C'][k] for x in rows]) for k in K},
            agree_maxinc_within10=int(sum(abs(x['W2']['maxinc_at'] - x['C']['maxinc_at']) <= 10 for x in rows)),
            W2_steeper_last_hour=int(sum((x['W2']['ratio'] or 0) > 1 for x in rows)),
            C_steeper_last_hour=int(sum((x['C']['ratio'] or 0) > 1 for x in rows)),
            median_curve=dict(tau=TAU.tolist(),
                              W2=np.round(np.median([np.subtract(x['curves']['W2'], np.mean(x['curves']['W2'][:3])) for x in rows], axis=0)).tolist(),
                              C=np.round(np.median([np.subtract(x['curves']['C'], np.mean(x['curves']['C'][:3])) for x in rows], axis=0)).tolist()),
            note='추정: 1시간 합계만 실측, 시간 안쪽 모양은 W2가 2026 세 저녁 표를 절반 섞음')
json.dump(dict(summary=summ, rows=rows), open('checks/arrivalw2_apply_2024_2025.json', 'w'), ensure_ascii=False, indent=1)
json.dump(summ, open('../analysis/arrivalw2_apply_summary.json', 'w'), ensure_ascii=False, indent=1)
f = lambda D: f"n{D['n']} 최소 {D['min']:.0f} 10% {D['p10']:.0f} 중앙 {D['median']:.0f} 90% {D['p90']:.0f} 최대 {D['max']:.0f}"
fr = lambda D: f"n{D['n']} 최소 {D['min']:.2f} 10% {D['p10']:.2f} 중앙 {D['median']:.2f} 90% {D['p90']:.2f} 최대 {D['max']:.2f}"
for m in ('W2', 'C'):
    for k in K:
        print(m, k, (fr if k == 'ratio' else f)(summ[m][k]))
print('가장 가파른 칸이 10분 안에서 같은 공연', summ['agree_maxinc_within10'], '/', len(rows))
print('마지막 1시간이 더 가파른 공연 W2', summ['W2_steeper_last_hour'], 'C', summ['C_steeper_last_hour'])
print('중앙 곡선(처음 3칸 대비)', summ['median_curve'])

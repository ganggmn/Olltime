"""운영판 관객 수 기본값의 근거(2026-12-22): 공연이 끝난 뒤 주변 역 승차 증가를 무엇이 가장 잘 맞히나, 2025년 KSPO DOME 공연 날로 확인.
정답: 공연 예정 끝 시각이 든 1시간부터 3시간 동안 올림픽공원(5·9호선)·몽촌토성·한성백제역 승차 − 공연 없는 같은 종류 날(평일 / 주말·공휴일, ±28일, 모자라면 넓힘)의 중앙값.
견주는 값: 고정값(다른 날 평균), KOPIS 그날 KSPO DOME 판매 매수, 공연 중 늘어난 사람(2025 생활인구를 서울시 '올림픽공원' 영역에 맞춘 정시 값,
공연 중 중앙값 − 시작 5~6시간 전). 맞히는 오차는 하루씩 빼고 직선을 맞춘 평균 차이.
자료(재배포하지 않음): checks/shows_site_2024-12_2025-12.json, checks/park_population_2025_hourly_poi127_full.csv, ../analysis/kopis_daily_2025.csv,
서울교통공사 역별 일별 시간대별 승하차인원(2025), 9호선 2·3단계 역별일별시간대별승하차인원(2025), holidays.csv
사용: data 폴더에서 python3 ../analysis/sales_vs_subway_2025.py → ../analysis/sales_vs_subway_2025.json"""
import json, numpy as np, pandas as pd
from scipy.stats import pearsonr

J = json.load(open('checks/shows_site_2024-12_2025-12.json'))
first = {}
for s in J['list']:
    if s['venue'] == 'KSPO DOME' and s['d'].startswith('2025') and (s['d'] not in first or s['t'] < first[s['d']]['t']): first[s['d']] = s
dome = {s['d'] for s in J['list'] if s['venue'] == 'KSPO DOME'}
P = pd.read_csv('checks/park_population_2025_hourly_poi127_full.csv', parse_dates=['ts']).set_index('ts')['park_pop']
K = pd.read_csv('../analysis/kopis_daily_2025.csv', dtype=str)
K['totnmrs'] = pd.to_numeric(K.totnmrs, errors='coerce'); K['d'] = pd.to_datetime(K['from']).dt.strftime('%Y-%m-%d')
kspo = K[K.prfnmplc.str.contains('KSPO')].groupby('d').totnmrs.sum()
hol = set(pd.read_csv('holidays.csv', dtype=str).iloc[:, 0].str[:10])
typ = lambda d: '주말·공휴일' if (pd.Timestamp(d).weekday() >= 5 or d in hol) else '평일'

A = pd.read_csv('서울교통공사_역별 일별 시간대별 승하차인원_20251231.csv', encoding='cp949', dtype=str)
B = pd.read_csv('9호선_서울교통공사_9호선2_3단계 역별일별시간대별승하차인원_20251231.csv', encoding='cp949', dtype=str)
hA = {int(c[:2]): c for c in A.columns if c[:2].isdigit() and '-' in c}
hB = {int(c[:2]): c for c in B.columns if c.endswith('시') and '-' in c}
BO = {}
for _, r in A[A.역명.isin(['올림픽공원(한국체대)', '몽촌토성(평화의문)']) & (A.승하차구분 == '승차')].iterrows():
    v = BO.setdefault(r.수송일자, np.zeros(24))
    for h, c in hA.items():
        if h < 24: v[h] += float(str(r[c]).replace(',', '') or 0)
for _, r in B[B.역사명.isin(['한성백제', '올림픽공원']) & (B.구분 == '순승차')].iterrows():
    v = BO.setdefault(r.날짜, np.zeros(24))
    for h, c in hB.items(): v[h] += float(str(r[c]).replace(',', '') or 0)

def sub_inc(d, h0, n=3):
    if d not in BO or h0 + n > 24: return np.nan
    for w in (28, 56, 91, 182):
        ref = [x for x in BO if x not in dome and typ(x) == typ(d) and abs((pd.Timestamp(x) - pd.Timestamp(d)).days) <= w]
        if len(ref) >= 4: break
    if len(ref) < 4: return np.nan
    return BO[d][h0:h0 + n].sum() - np.median([BO[x][h0:h0 + n].sum() for x in ref])

rows = []
for d, s in sorted(first.items()):
    st = int(s['t'][:2]) * 60 + int(s['t'][3:5]); run = s['run'] or 150; t0 = pd.Timestamp(d)
    hp = {int((t - t0).total_seconds() // 60): v for t, v in P[(P.index >= t0) & (P.index < t0 + pd.Timedelta(days=1))].items()}
    pick = lambda lo, hi: [v for m, v in hp.items() if lo <= m <= hi]
    dur = pick(st + 30, st + run - 15) or pick(st + 30, st + run); base = pick(st - 360, st - 300)
    if not dur or not base: continue
    rows.append(dict(d=d, grp=typ(d), inshow=float(np.median(dur) - np.median(base)), tickets=float(kspo.get(d, np.nan)), sub=sub_inc(d, (st + run) // 60)))
T = pd.DataFrame(rows).dropna(); T = T[T.tickets > 0]

def lodo(x, y):
    e = []
    for i in range(len(y)):
        b, a = np.polyfit(np.delete(x, i), np.delete(y, i), 1); e.append(abs(a + b * x[i] - y[i]))
    return round(float(np.mean(e)))
const = lambda y: round(float(np.mean([abs(np.mean(np.delete(y, i)) - y[i]) for i in range(len(y))])))
out = {}
for g, X in [('전체', T), ('평일', T[T.grp == '평일']), ('주말·공휴일', T[T.grp == '주말·공휴일'])]:
    y = X['sub'].values
    out[g] = dict(days=len(X), fixed=const(y), tickets=lodo(X.tickets.values, y), inshow=lodo(X.inshow.values, y),
                  r_tickets=round(float(pearsonr(X.tickets, y)[0]), 2), r_inshow=round(float(pearsonr(X.inshow, y)[0]), 2))
    print('%s %d일 | 끝난 뒤 3시간 승차 증가를 맞히는 평균 차이: 고정값 %d명 · 판매 매수 %d명(상관 %.2f) · 공연 중 늘어난 사람 %d명(상관 %.2f)' % (
        g, out[g]['days'], out[g]['fixed'], out[g]['tickets'], out[g]['r_tickets'], out[g]['inshow'], out[g]['r_inshow']))
json.dump(out, open('../analysis/sales_vs_subway_2025.json', 'w'), ensure_ascii=False, indent=1)

"""2025 기록만으로 낸 주차 예보(bt_own.py, 2026 값은 쓰지 않음)를 11월 23~29일 올타임 저장소 실측으로 채점해요.
파이썬 표준 라이브러리만 써요. 사용: python3 analysis/score_bt.py

예측: backtest_20261123_29.json (bt_own.py, 맥 data 폴더에서 만듦. bt_schedule.py와 같은 방법)
  공연 없는 월~목 11/23~26: 2025 같은 요일 공연 없는 날
  공연 날 11/27(금 19시)·11/28(토 18시)·11/29(일 17시) 조용필: 2025 같은 요일, 관객 9,000명 이상, 시작 −2~0시간 범위의 큰 공연 날
실제: actual_parking_olltime_20261123_29.csv
  올타임 저장소(/api/trend, 한국체육산업개발 실시간 주차현황을 5분마다 저장)에서 칸 시각 ±10분 안의 가장 가까운 기록.
  누구나 /api/trend?day=날짜 로 같은 값을 다시 뽑을 수 있어요.
정확도 = 100 × (1 − Σ|예측 − 실제| ÷ Σ실제), 07:00~23:30의 30분 칸.
'2시간 전 값으로 고침'은 2시간 전 칸의 (실제 − 예측)에 남는 비율(공연 없는 날 0.88, 공연 날 0.85, model.js BETA)을 곱해 더해요.
"""
import csv, json, os, collections, datetime
H = os.path.dirname(os.path.abspath(__file__))
act = collections.defaultdict(dict)
for r in csv.DictReader(open(os.path.join(H, 'actual_parking_olltime_20261123_29.csv'), encoding='utf-8')):
    if r['parking_sum']: act[r['day']][int(r['slot'][:2]) * 60 + int(r['slot'][3:])] = int(r['parking_sum'])


def score(fn):
    B = json.load(open(os.path.join(H, fn), encoding='utf-8')); slots = [int(s[:2]) * 60 + int(s[3:]) for s in B['slots']]
    out = {}
    for d, x in B['days'].items():
        beta = 0.85 if x['show'] else 0.88
        e0 = e2 = s = 0; n = inb = 0; bias = 0
        for i, m in enumerate(slots):
            if m < 420: continue
            a = act[d].get(m)
            if a is None: continue
            f = x['mid'][i]; n += 1; s += a; e0 += abs(f - a); bias += f - a; inb += x['low'][i] <= a <= x['high'][i]
            j = slots.index(m - 120) if m - 120 in slots else None; a2 = act[d].get(m - 120) if j is not None else None
            g = f + beta * (a2 - x['mid'][j]) if a2 is not None else f
            e2 += abs(g - a)
        out[d] = dict(show=x['show'], n=n, sum=s, e0=e0, e2=e2, bias=bias, inb=inb)
    return out


def line(lab, rs):
    n = sum(r['n'] for r in rs); s = sum(r['sum'] for r in rs)
    if not n: return '%-28s 채점할 실제 값 없음' % lab
    e0 = sum(r['e0'] for r in rs); e2 = sum(r['e2'] for r in rs); b = sum(r['bias'] for r in rs)
    return '%-28s %3d칸  정확도 %5.1f%% (평균 %3.0f대, 치우침 %+5.1f%%)  2시간 전 값으로 고침 %5.1f%%  범위 안 %3.0f%%' % (lab, n, 100 * (1 - e0 / s), e0 / n, 100 * b / s, 100 * (1 - e2 / s), 100 * sum(r['inb'] for r in rs) / n)


W = '월화수목금토일'
R = score('backtest_20261123_29.json')
for d, r in R.items():
    print(line('%s(%s)%s' % (d[5:], W[datetime.date.fromisoformat(d).weekday()], ' 공연' if r['show'] else ''), [r]))
print(line('공연 없는 월~목 4일', [r for r in R.values() if not r['show']]))
print(line('공연 날 3일', [r for r in R.values() if r['show']]))
print(line('7일 전체', list(R.values())))

"""검증 13번: 공연 전에 등록한 11/27~29 주차 예보(src/forecasts/forecast_2026112X.json, 11/24 커밋)를 올타임 저장소 실측으로 채점해요.
예보는 2025 같은 요일 큰 공연 날의 중앙값(rt_mid, 실시간 주차 API 눈금)이에요. 파이썬 표준 라이브러리만 써요.
실제: actual_parking_olltime_20261123_29.csv(/api/trend에서 30분 칸 시각 ±10분 안의 가장 가까운 기록)
정확도 = 100 × (1 − Σ|예보 − 실제| ÷ Σ실제), 07:00~23:30의 30분 칸. 사용: python3 analysis/score_prereg_parking.py"""
import csv, json, os
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H)
act = {}
for r in csv.DictReader(open(os.path.join(H, 'actual_parking_olltime_20261123_29.csv'), encoding='utf-8')):
    if r['parking_sum']: act[(r['day'], r['slot'])] = int(r['parking_sum'])
for d in ('2026-11-27', '2026-11-28', '2026-11-29'):
    F = json.load(open(os.path.join(R, 'src', 'forecasts', 'forecast_%s.json' % d.replace('-', '')), encoding='utf-8'))
    e = s = n = inb = 0; best_f = (0, ''); best_a = (0, '')
    for h in F['hourly']:
        t = h['time']
        if t < '07:00': continue
        a = act.get((d, t))
        if h['rt_mid'] > best_f[0]: best_f = (h['rt_mid'], t)
        if a is None: continue
        n += 1; s += a; e += abs(h['rt_mid'] - a); inb += h['rt_low'] <= a <= h['rt_high']
        if a > best_a[0]: best_a = (a, t)
    print('%s  %d칸  정확도 %.1f%%  평균 오차 %d대  범위 안 %d/%d  예보 가장 찰 때 %s %s대  실제 가장 찰 때 %s %s대'
          % (d, n, 100 * (1 - e / s), round(e / n), inb, n, best_f[1], format(best_f[0], ','), best_a[1], format(best_a[0], ',')))

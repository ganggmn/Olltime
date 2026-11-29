"""입장 확률표 고친 판(W2). 2026-11-28 23시에 고정했고, 11/29(일 17:00 조용필)로 처음 채점해요.

W(arrivalw.py) 결과(커밋 230b3c2)를 보고 두 가지를 고쳤어요.
① 매시 정각에서 끊김: 평균 보존 매끈(C)에 확률표 모양을 반만 섞고, 평균을 지키며 10번 다듬어요.
② 공연 시간에 다른 저녁 모양을 가져옴: 시작 뒤 칸(S)은 확률표를 쓰지 않고 C 그대로 둬요.

고정한 규칙(바꾸지 않음):
- 입력: 1시간 평균 6칸 H(S−4 ~ S+1). 출력: −180~+60분 10분 칸 24개.
- 확률표 g: arrivalw.py와 같게 만들어요(저녁별 (x−lo)/(hi−lo)의 평균, 3칸 이동평균).
  - 11/29 채점용 g는 11/22·11/27·11/28 세 저녁으로 만들어 checks/arrivalw2_table_20261129.json에 저장해요.
- 계산 순서:
  1. C = mp(H6), 60번 다듬기(tenmin.py와 같음).
  2. 시작 전 칸(S−3, S−2, S−1)에서 시간 안쪽 오르내림을 바꿔요:
     - 새 오르내림 = 0.5 × C의 오르내림 + 0.5 × R·(g − 그 시간 g 평균)
     - R = H(S) − H(S−3)
     - 바깥 칸(S−4, S+1)과 공연 칸(S)은 C 그대로예요.
  3. 다듬기 10번: [0.25, 0.5, 0.25]로 부드럽게 한 뒤 1시간 평균을 다시 맞추기를 되풀이해요. 마지막에 한 번 더 평균을 맞춰요.
- 채점(11/29):
  - 정답: 사이트가 모은 서울시 '올림픽공원' 5분 값(기준 시각, /api/trend?day=2026-11-29의 r[5]) → checks/seoul5_20261129.csv. 없으면 맥 citydata raw.
  - 5분 → 10분 칸 평균, 빈 5분은 시간 보간. 같은 값으로 1시간 평균 H를 만들어 각 방식에 넣어요.
  - 비교: W2 vs C(주 비교), 그리고 W, B 직선, A 계단.
  - 지표:
    - 주 지표: 24칸 MAE
    - 버금 지표: 가파른 구간(−90~0분 9칸) MAE, 증가 50% 도달 시각 오차(실제 lo·hi 기준)
  - 한 저녁이라 유의성 판정은 하지 않고, 어느 쪽이 나았는지와 차이만 적어요.
사용(data 폴더):
  python3 ../analysis/arrivalw2.py freeze  → checks/arrivalw2_table_20261129.json(세 저녁 표, 채점 전 고정)
  python3 ../analysis/arrivalw2.py ref     → 이미 본 세 저녁 한 저녁 빼기(참고용, 고친 기준이 된 자료라 좋게 나오기 쉬움)
  python3 ../analysis/arrivalw2.py score 2026-11-29 17:00 checks/seoul5_20261129.csv"""
import sys, gzip, json, hashlib, numpy as np, pandas as pd

ALPHA, NIT = 0.5, 10
EVE = {'2026-11-22': 1020, '2026-11-27': 1140, '2026-11-28': 1080}
TAU = np.arange(-180, 60, 10) + 5


def load5(d, csv=None):
    if csv:
        t = pd.read_csv(csv)
        return dict(zip(t.stamp_min, (t.lo + t.hi) / 2))
    if d == '2026-11-28':
        return load5(d, 'checks/seoul5_20261128.csv')
    s = {}
    for line in gzip.open(f'citydata/raw_{d.replace("-", "")}.jsonl.gz', 'rt', encoding='utf-8'):
        try:
            p = json.loads(line)['response']['CITYDATA']['LIVE_PPLTN_STTS'][0]
        except Exception:
            continue
        t = p['PPLTN_TIME']
        if t[:10] == d:
            s[int(t[11:13]) * 60 + int(t[14:16])] = (float(p['AREA_PPLTN_MIN']) + float(p['AREA_PPLTN_MAX'])) / 2
    return s


def ten(s, S, a=-240, b=120):
    m = np.arange(S + a, S + b, 5)
    k = sorted(s)
    miss = int(sum(x not in s for x in m))
    return np.interp(m, k, [s[q] for q in k]).reshape(-1, 2).mean(1), miss


def lin_blocks(H, n=6):
    H = np.asarray(H, float)
    return np.interp(np.arange(len(H) * n), np.arange(len(H)) * n + (n - 1) / 2, H)


def fix_mean(y, H, n=6):
    return y + np.repeat(H - y.reshape(-1, n).mean(1), n)


def smooth(y):
    z = np.r_[y[0], y, y[-1]]
    return 0.25 * z[:-2] + 0.5 * z[1:-1] + 0.25 * z[2:]


def mp_blocks(H, it=60):
    H = np.asarray(H, float)
    y = lin_blocks(H)
    for _ in range(it):
        y = smooth(fix_mean(y, H))
    return fix_mean(y, H)


def shape(x):
    lo, hi = x[:3].mean(), x[18:].mean()
    return (x - lo) / (hi - lo)


def table(Fs):
    g = np.mean(Fs, axis=0)
    z = np.r_[g[0], g, g[-1]]
    return (z[:-2] + z[1:-1] + z[2:]) / 3


def W1(H4, g):
    gb = g.reshape(4, 6).mean(1)
    b, R = np.linalg.lstsq(np.c_[np.ones(4), gb], H4, rcond=None)[0]
    return np.repeat(H4, 6) + R * (g - np.repeat(gb, 6))


def W2(H6, g):
    H6 = np.asarray(H6, float)
    C = mp_blocks(H6)
    y = C.copy()
    R = H6[4] - H6[1]
    for j in (1, 2, 3):  # S−3, S−2, S−1 (6칸 중 2~4번째)
        sl = slice(6 * j, 6 * j + 6)
        gs = g[6 * (j - 1):6 * (j - 1) + 6]
        y[sl] = H6[j] + (1 - ALPHA) * (C[sl] - H6[j]) + ALPHA * R * (gs - gs.mean())
    for _ in range(NIT):
        y = fix_mean(smooth(y), H6)
    return fix_mean(y, H6)


def evaluate(x6, g):
    H6 = x6.reshape(6, 6).mean(1)
    truth = x6[6:30]
    P = {'W2': W2(H6, g)[6:30], 'C': mp_blocks(H6)[6:30], 'W': W1(H6[1:5], g),
         'B': lin_blocks(H6)[6:30], 'A': np.repeat(H6[1:5], 6)}
    lo, hi = truth[:3].mean(), truth[18:].mean()
    lv = lo + 0.5 * (hi - lo)
    t50 = lambda v: int(TAU[int(np.argmax(v >= lv))]) if (v >= lv).any() else None
    st = (TAU >= -90) & (TAU < 0)
    return dict(truth_t50=t50(truth),
                res={k: dict(mae=float(np.abs(v - truth).mean()), mae_steep=float(np.abs(v - truth)[st].mean()), t50=t50(v)) for k, v in P.items()},
                curves={'tau': TAU.tolist(), 'truth': np.round(truth).tolist(), **{k: np.round(v).tolist() for k, v in P.items()}})


def show(tag, r):
    print(tag, '실제 50%', r['truth_t50'], '|', ' '.join(f"{k} {v['mae']:.0f}/{v['mae_steep']:.0f}/{v['t50']}" for k, v in r['res'].items()))


if __name__ == '__main__':
    cmd = sys.argv[1]
    cur = {d: ten(load5(d), S)[0] for d, S in EVE.items()}
    if cmd == 'freeze':
        g = table([shape(cur[d][6:30]) for d in EVE])
        src = open(__file__, 'rb').read()
        json.dump(dict(made='2026-11-28', for_day='2026-11-29', evenings=list(EVE), alpha=ALPHA, n_iter=NIT,
                       code_sha256=hashlib.sha256(src).hexdigest(), tau=TAU.tolist(), g=g.round(6).tolist()),
                  open('checks/arrivalw2_table_20261129.json', 'w'), ensure_ascii=False, indent=1)
        print('고정', hashlib.sha256(open('checks/arrivalw2_table_20261129.json', 'rb').read()).hexdigest())
    elif cmd == 'ref':
        out = {}
        for d in EVE:
            g = table([shape(cur[k][6:30]) for k in EVE if k != d])
            out[d] = evaluate(cur[d], g)
            show(d, out[d])
        for k in ('W2', 'C', 'W', 'B', 'A'):
            print('평균', k, round(np.mean([out[d]['res'][k]['mae'] for d in out])), round(np.mean([out[d]['res'][k]['mae_steep'] for d in out])))
        json.dump(dict(note='참고용: 이 세 저녁을 보고 고친 판이라 좋게 나오기 쉬움', res=out), open('../analysis/arrivalw2_ref_20261128.json', 'w'), ensure_ascii=False, indent=1)
    elif cmd == 'score':
        d, S, csv = sys.argv[2], sys.argv[3], (sys.argv[4] if len(sys.argv) > 4 else None)
        S = int(S[:2]) * 60 + int(S[3:5])
        T = json.load(open('checks/arrivalw2_table_20261129.json'))
        x6, miss = ten(load5(d, csv), S)
        r = evaluate(x6, np.array(T['g']))
        r.update(day=d, start=sys.argv[3], missing5=miss, table_sha256=hashlib.sha256(open('checks/arrivalw2_table_20261129.json', 'rb').read()).hexdigest())
        show(d, r)
        json.dump(r, open(f'../analysis/arrivalw2_score_{d.replace("-", "")}.json', 'w'), ensure_ascii=False, indent=1)

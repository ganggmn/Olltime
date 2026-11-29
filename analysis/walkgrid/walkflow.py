"""보행 구간별 인원 추정(2026-11-28, 갱민 요청). 측정이 아니라 있는 자료로 나눠 실은 추정이에요.

길: 5m 걷는 칸.
  - 돔 구역(X 966880~967420, Y 1946330~1946920)은 dome_layer(값 11~35 걷는 칸, 41·51 못 지나감)를 써요.
  - 나머지는 cells_v3(값 1~20 칠한 칸)를 써요.
  - 8방향으로 움직이고, dome_barriers.json 선(울타리·난간)을 가로지르는 이동은 막아요.
도착: 올림픽체조경기장(KSPO DOME, OSM 건물 75956855) 둘레 15m 안의 걷는 칸.
출발점: 사이트 지도(src/app.js의 STN·GATES 좌표)를 5179로 바꾼 뒤 가장 가까운 이어진 칸에 붙여요.
  - 역: 올림픽공원역(5·9), 한성백제역(9), 몽촌토성역(8)
  - 주차장·걸어오는 사람: 북2·동2·남2·서2문
교통수단 몫: 2025 생활이동 공연 82일(checks/newdata_shows_modes_2025.csv, 늘어난 도착 2,000건 이상인 날) 중앙값.
  - 지하철 39.4%(10~90% 31.3~46.5), 차량 28.9%(21.9~37.9), 도보 20.7%, 일반·광역버스 2.7%, 기타 7.3%
  - 지하철 역 몫: 공연 뒤 늘어난 승차 중앙값(station_split_backtest). 올림픽공원 97%, 한성백제 1%, 몽촌토성 1%(나머지 1%는 올림픽공원에)
  - 차량·기타는 2025 큰 공연(판매 9,000매 이상) 76저녁의 문별 몫으로 나눠요.
    - 입장: 시작 3시간 전~시작 입차 기준. 북2 42%, 동2 30%, 남2 24%, 서2 4%
    - 퇴장: 시작+2~4시간 출차 기준. 동2 39%, 북2 34%, 남2 24%, 서2 3%
    - 주차 대수를 사람 수로 바꾸지 않아요. 문별 '몫'만 써요.
  - 도보는 네 문에 똑같이, 버스는 올림픽공원역 쪽에 붙여요.
관객: 15,000명(KSPO DOME 만석 기준 가정). 결과는 관객 수에 비례해요.
시간 모양:
  - 입장(30분 칸 4개, 시작 120분 전~시작):
    - A: 2026 서울시 '올림픽공원' 5분 실측 세 저녁(11/22·27·28) 각각
    - B: 2024·2025 행정동 시간별 192일 중앙 곡선(W2 추정)
  - 퇴장(15분 칸 3개, 주차 출차 시작 = 0): 2026 서울시 5분 값이 빠진 몫. 11/27·11/28 각각, 기준 시각 기준이에요.
  - 범위: 시간 모양 × 교통수단 몫(10%·중앙·90%) 조합의 최소~최대. 기준값은 A 세 저녁 평균 × 중앙 몫이에요.
혼잡 단계: 1m 폭당 분당 통행(Fruin 보행로 기준). A ≤23, B ≤33, C ≤49, D ≤66, E ≤82, F >82명/m/분.
  - 폭은 칸 가운데에서 반지름 12.5m 원 안의 걷는 칸 보행 면적 합 ÷ 25m예요(칸 면적 단계 가운데 값). 곧은 길에서는 폭과 같고, 갈림길에서는 크게, 광장은 약 20m에서 멈춰요. ±2~5m 틀릴 수 있어요.
한계:
  - 모두 가장 짧은 길로만 가요(실제는 여러 길로 흩어짐). 그래서 한 길에 몰리게 나와요.
  - 10분 단위 구간 값은 검증하지 못했어요. 가상 세계 시험에서 정확도는 약 50%, 정점 밀도는 실제의 절반쯤이었어요.
사용: python3 walkflow.py → walkflow.json(페이지용), walkflow_summary.json"""
import base64, zlib, json, heapq, numpy as np, shapely
from shapely.geometry import LineString, Point
import osm

W, H = 315, 294
X0, Y0 = 965500 + 69 * 5, 1945750 + 41 * 5
dec = lambda fn: np.frombuffer(zlib.decompress(base64.urlsafe_b64decode((s := open(fn).read().strip()) + '=' * (-len(s) % 4)), -15), np.uint8).reshape(H, W)
V3, DL = dec('cells_v3.b64'), dec('dome_layer.b64')
i0, i1, j0, j1 = (966880 - X0) // 5, (967420 - X0) // 5, (1946330 - Y0) // 5, (1946920 - Y0) // 5
inbox = np.zeros((H, W), bool)
inbox[j0:j1, i0:i1] = True
walk = np.where(inbox, (DL >= 11) & (DL <= 35), (V3 >= 1) & (V3 <= 20))
acls = np.where(inbox, DL % 10, (V3.astype(int) - 1) % 5 + 1)
AREA = {1: 2.5, 2: 7.5, 3: 12.5, 4: 17.5, 5: 25.0}
area = np.vectorize(lambda c: AREA.get(int(c), 0.0))(acls) * walk
cx = lambda i: X0 + i * 5 + 2.5
cy = lambda j: Y0 + j * 5 + 2.5
BAR = [LineString(seg) for _, _, g in json.load(open('dome_barriers.json', encoding='utf-8')) for seg in g]
BT = shapely.STRtree(BAR)
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def blocked(j, i, jj, ii):
    if not (inbox[j, i] or inbox[jj, ii]):
        return False
    s = LineString([(cx(i), cy(j)), (cx(ii), cy(jj))])
    return len(BT.query(s, predicate='intersects')) > 0


R = osm.load('osm_exp3.txt')
dome = shapely.Polygon(next(r['xy'] for r in R if r['kind'] == 'B' and r['id'] == '75956855'))
ring = dome.buffer(15)
dest = [(j, i) for j in range(H) for i in range(W) if walk[j, i] and ring.contains(Point(cx(i), cy(j)))]
# 도착에서 거꾸로 가장 짧은 거리(다익스트라). mult = 칸마다 비용 배수(붐비면 커짐)
def dijkstra(mult):
    dist = np.full((H, W), np.inf)
    nxt = -np.ones((H, W, 2), int)
    pq = []
    for j, i in dest:
        dist[j, i] = 0
        heapq.heappush(pq, (0.0, j, i))
    while pq:
        d, j, i = heapq.heappop(pq)
        if d > dist[j, i]:
            continue
        for dj, di in NB:
            jj, ii = j + dj, i + di
            if 0 <= jj < H and 0 <= ii < W and walk[jj, ii]:
                nd = d + (7.071 if dj and di else 5.0) * mult[jj, ii]
                if nd < dist[jj, ii] and not blocked(j, i, jj, ii):
                    dist[jj, ii] = nd
                    nxt[jj, ii] = (j, i)
                    heapq.heappush(pq, (nd, jj, ii))
    return dist, nxt


dist, nxt = dijkstra(np.ones((H, W)))
A = np.array([[0.5495701, -0.0022064, 440.8232244], [-0.0022082, -0.5500227, 389.6031694]])
INV = np.linalg.inv(A[:, :2])


def mapXY(mx, my):
    d = INV @ (np.array([mx, my]) - A[:, 2])
    return d[0] + 966500, d[1] + 1946750


ORG = {'올림픽공원역': (925, 590), '한성백제역': (213, 560), '몽촌토성역': (41, 506), '북2문': (780, 129), '동2문': (902, 607), '남2문': (534, 706), '서2문': (196, 221)}
reach = np.argwhere(np.isfinite(dist))
start, snap = {}, {}
for n, (mx, my) in ORG.items():
    X, Y = mapXY(mx, my)
    k = int(np.argmin((X0 + reach[:, 1] * 5 + 2.5 - X) ** 2 + (Y0 + reach[:, 0] * 5 + 2.5 - Y) ** 2))
    j, i = map(int, reach[k])
    start[n] = (j, i)
    snap[n] = dict(map_xy=[mx, my], X=round(X), Y=round(Y), snap_off_m=round(float(np.hypot(cx(i) - X, cy(j) - Y))), shortest_m=round(float(dist[j, i])))


def trace(nxt, j, i):
    p = [(j, i)]
    while nxt[j, i][0] >= 0:
        j, i = map(int, nxt[j, i])
        p.append((j, i))
    return p


def width_any(j, i, r=12.5):
    """반지름 r 원 안 걷는 칸 면적 ÷ 원 지름: 곧은 길이면 길 폭과 같아요(방향과 상관없음). 넓은 광장은 약 20m에서 멈춰요."""
    k = int(np.ceil(r / 5))
    tot = 0.0
    for dj in range(-k, k + 1):
        for di in range(-k, k + 1):
            jj, ii = j + dj, i + di
            if 0 <= jj < H and 0 <= ii < W and walk[jj, ii] and (dj * 5) ** 2 + (di * 5) ** 2 <= r * r:
                tot += area[jj, ii]
    return min(40.0, max(1.5, tot / (2 * r)))


WIDA = np.zeros((H, W))
for j, i in np.argwhere(walk):
    WIDA[j, i] = width_any(j, i)

AUD = 15000
MODES = {'지하철 적게(10%)': dict(sub=31.3, car=37.9, walk=20.7, bus=2.7, oth=7.4),
         '중앙': dict(sub=39.4, car=28.9, walk=20.7, bus=2.7, oth=7.3),
         '지하철 많이(90%)': dict(sub=46.5, car=21.9, walk=20.7, bus=2.7, oth=8.2)}
GIN = {'북2문': .42, '동2문': .30, '남2문': .24, '서2문': .04}
GOUT = {'동2문': .39, '북2문': .34, '남2문': .24, '서2문': .03}


def origin_share(m, gates):
    t = sum(m.values())
    m = {k: v / t for k, v in m.items()}
    s = {'올림픽공원역': m['sub'] * .98 + m['bus'], '한성백제역': m['sub'] * .01, '몽촌토성역': m['sub'] * .01}
    for g in GIN:
        s[g] = (m['car'] + m['oth']) * gates[g] + m['walk'] / 4
    return s


AR = json.load(open('../arrivalw_result.json', encoding='utf-8'))
TAU = AR['tau']
DONG = json.load(open('../arrivalw2_apply_summary.json', encoding='utf-8'))['median_curve']['W2']


def cumF(curve):
    v = np.array(curve, float)
    lo = v[:3].mean()
    top = v[np.array(TAU) <= 0].max()
    return np.maximum.accumulate(np.clip((v - lo) / (top - lo), 0, 1))


def entry_shares(curve):
    F = cumF(curve)
    at = lambda b: F[TAU.index(b - 5)]  # b에서 끝나는 10분 칸
    bs = [-120, -90, -60, -30, 0]
    return [float(at(bs[k + 1]) - at(bs[k])) for k in range(4)]


TIN = {f'A {d[5:]}': entry_shares(AR['test1'][d]['curves']['truth']) for d in AR['test1']}
TIN['B 2024·25 행정동'] = entry_shares(DONG)
# 퇴장: 서울시 5분 값(기준 시각). L0 = 출차 시작 전 30분 중앙, 끝 = +85분 값
EX = {'11/27': (21 * 60 + 15, {20 * 60 + 45: 15000, 20 * 60 + 50: 15000, 20 * 60 + 55: 15000, 21 * 60: 17000, 21 * 60 + 5: 17000, 21 * 60 + 10: 17000,
                               21 * 60 + 30: 17000, 21 * 60 + 45: 11000, 22 * 60: 9750, 22 * 60 + 40: 7250}),
      '11/28': (20 * 60 + 20, {19 * 60 + 50: 17000, 19 * 60 + 55: 17000, 20 * 60: 17000, 20 * 60 + 5: 17000, 20 * 60 + 10: 17000, 20 * 60 + 15: 17000,
                               20 * 60 + 35: 17000, 20 * 60 + 50: 11000, 21 * 60 + 5: 9750, 21 * 60 + 45: 5750})}


def exit_shares(on, s):
    L0 = float(np.median([v for k, v in s.items() if on - 30 <= k < on]))
    Le = s[on + 85]
    F = [0.0] + [min(1, max(0, (L0 - s[on + m]) / (L0 - Le))) for m in (15, 30, 45)]
    F = np.maximum.accumulate(F)
    return [float(F[k + 1] - F[k]) for k in range(3)]


TOUT = {k: exit_shares(*v) for k, v in EX.items()}
# 2025 공연 뒤 늘어난 출차 64저녁 누적(egress/data/calibrate.json obs.cum_median, 5분 간격)을 사람은 2배 빠르게(역 승차 시험에서 정한 모양 압축 0.5)
_CUM = json.load(open('../egress/data/calibrate.json', encoding='utf-8'))['obs']['cum_median']
_pc = lambda t: float(np.interp(2 * t, np.arange(len(_CUM)) * 5, _CUM))
TOUT = {'2025 주차 출차 64저녁': [_pc(15) - _pc(0), _pc(30) - _pc(15), _pc(45) - _pc(30)], **{'서울시 5분 ' + k: v for k, v in TOUT.items()}}
SLOTS_IN = ['시작 120~90분 전', '90~60분 전', '60~30분 전', '30분 전~시작']
SLOTS_OUT = ['출차 시작 0~15분', '15~30분', '30~45분']


def assign(rate):
    """rate[출발점] = 가장 붐비는 칸의 분당 인원. 25%씩 4번 싣고, 실을 때마다 1m당 분당 통행 x로 칸 비용 1 + (x/49)² 을 다시 셈."""
    load = np.zeros((H, W))
    P = {n: [] for n in rate}
    for _ in range(4):
        x = np.divide(load, WIDA, out=np.zeros_like(load), where=WIDA > 0)
        _, nx = dijkstra(1 + (x / 49) ** 2)
        for n, (j, i) in start.items():
            p = trace(nx, j, i)
            P[n].append(p)
            for c in p:
                load[c] += 0.25 * rate[n]
    return P


def flows(P, shares_o, tshares, slot_min):
    out = {}
    for n, ps in P.items():
        for p in ps:
            for c in p:
                out.setdefault(c, np.zeros(len(tshares)))
                out[c] += 0.25 * AUD * shares_o[n] * np.array(tshares) / slot_min
    return out


def scen(kind):
    T, sm, gates, pk = (TIN, 30, GIN, 2) if kind == 'in' else (TOUT, 15, GOUT, 1)
    base_t = np.mean([v for k, v in T.items() if k.startswith('A')], axis=0) if kind == 'in' else np.array(T['2025 주차 출차 64저녁'])
    so = origin_share(MODES['중앙'], gates)
    P = assign({n: AUD * so[n] * max(base_t) / sm for n in so})
    base = flows(P, so, base_t, sm)
    allf = [flows(P, origin_share(m, gates), t, sm) for m in MODES.values() for t in T.values()]
    return base, allf, P


LOS = [(23, 'A'), (33, 'B'), (49, 'C'), (66, 'D'), (82, 'E'), (1e9, 'F')]
los = lambda q: next(l for t, l in LOS if q <= t)
res = {k: scen(k) for k in ('in', 'out')}
cells = sorted(set(c for k in res for ps in res[k][2].values() for p in ps for c in p))
out = dict(made='2026-11-28', audience=AUD, origins=snap, shares_in=origin_share(MODES['중앙'], GIN), shares_out=origin_share(MODES['중앙'], GOUT),
           timing_in=TIN, timing_out=TOUT, slots_in=SLOTS_IN, slots_out=SLOTS_OUT,
           route_m={k: {n: [round(sum(7.071 if (a[0] != b[0] and a[1] != b[1]) else 5.0 for a, b in zip(p, p[1:]))) for p in ps] for n, ps in res[k][2].items()} for k in res}, cells=[])
for c in cells:
    w = float(WIDA[c])
    row = dict(j=int(c[0]), i=int(c[1]), X=round(cx(c[1]), 1), Y=round(cy(c[0]), 1), w=round(w, 1))
    for kind in ('in', 'out'):
        base, allf, P = res[kind]
        b = base.get(c, np.zeros(4 if kind == 'in' else 3))
        A_ = np.array([f.get(c, np.zeros_like(b)) for f in allf])
        lo, hi = A_.min(0), A_.max(0)
        row[kind] = dict(q=np.round(b).tolist(), qlo=np.round(lo).tolist(), qhi=np.round(hi).tolist(),
                         qpm=np.round(b / w, 1).tolist(), los=[los(x / w) for x in b], los_hi=[los(x / w) for x in hi],
                         via=sorted({n for n, ps in P.items() for p in ps if c in p}))
    out['cells'].append(row)
# 다른 길(카카오 도보 길 등)에 같은 사람 수를 싣는 데 쓰는 값: 출발점별 분당 인원(기준값, 교통수단 몫×시간 모양 조합 전부)과 모든 걷는 칸의 폭
def per_origin(kind):
    T, sm, gates = (TIN, 30, GIN) if kind == 'in' else (TOUT, 15, GOUT)
    base_t = np.mean([v for k, v in T.items() if k.startswith('A')], axis=0) if kind == 'in' else np.array(T['2025 주차 출차 64저녁'])
    so = origin_share(MODES['중앙'], gates)
    r = lambda so_, t: {n: np.round(AUD * so_[n] * np.array(t) / sm, 2).tolist() for n in so_}
    return dict(base=r(so, base_t), all=[r(origin_share(m, gates), t) for m in MODES.values() for t in T.values()])
out['per_origin'] = {k: per_origin(k) for k in ('in', 'out')}
_w = np.clip(np.round(WIDA * 5), 0, 255).astype(np.uint8)  # 0.2m 단위, 0 = 걷는 칸 아님
out['wid'] = dict(W=W, H=H, X0=X0, Y0=Y0, unit=0.2, b64=base64.urlsafe_b64encode(zlib.compress(_w.tobytes(), 9)[2:-4]).decode().rstrip('='))
json.dump(out, open('walkflow.json', 'w'), ensure_ascii=False)
# 요약: 출발점마다 경로 길이·가장 좁은 곳, 시간 칸별 가장 붐비는 칸
summ = dict(made=out['made'], audience=AUD, origins=snap, shares_in=out['shares_in'], shares_out=out['shares_out'], timing_in=TIN, timing_out=TOUT)
for kind, slots in (('in', SLOTS_IN), ('out', SLOTS_OUT)):
    top = []
    for s, name in enumerate(slots):
        r = max(out['cells'], key=lambda x: x[kind]['qpm'][s])
        cnt = {L: sum(1 for x in out['cells'] if x[kind]['los'][s] == L) for L in 'ABCDEF'}
        top.append(dict(slot=name, max_q_per_m=r[kind]['qpm'][s], at=[r['X'], r['Y']], width=r['w'], via=r[kind]['via'], q=r[kind]['q'][s],
                        q_range=[r[kind]['qlo'][s], r[kind]['qhi'][s]], los=r[kind]['los'][s], los_hi=r[kind]['los_hi'][s], cells_by_los=cnt))
    summ[kind] = top
json.dump(summ, open('walkflow_summary.json', 'w'), ensure_ascii=False, indent=1)
print(json.dumps(summ, ensure_ascii=False, indent=1)[:4000])

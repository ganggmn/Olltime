"""교통약자 모드: 차에서 내리는 곳(주차장 문)·역에서 공연장까지 '계단 없는' 보행 경로 (2026-11-29, 갱민 요청)

길 자료는 analysis/walkgrid의 5m 걷는 칸을 그대로 읽기만 해요(그 폴더 파일은 고치지 않아요).
  - 돔 구역은 dome_layer(값 11~35 걷는 칸), 나머지는 cells_v3(값 1~20 칠한 칸). walkflow.py와 같아요.
  - dome_barriers.json 선(울타리·난간)을 가로지르는 이동은 막아요.
  - 여기서 더하는 것: OpenStreetMap에 계단(highway=steps)으로 적힌 길 둘레 3.5m 안 칸을 막아요.
    osm_exp3.txt 5곳 + osm_dome.txt 1곳(겹침). 지도에 없는 계단·턱·경사는 모르는 채예요.
도착: 공연장 건물(OSM) 둘레 15m 안의 걷는 칸 가운데 관람객 출입구가 있는 쪽(GATE_ARC)만.
  - 올림픽홀은 이 칸 자료로 계산하지 않아요: 돔 구역 밖이라 cells_v3만 쓰는데 둘레 120m 안에 길이 없어(추출본에 빠짐) 크게 돌아 나와요.
    대신 OpenStreetMap 길 그래프로 계산한 olympichall_osm.json(osm_route.js)을 붙여요. 카카오맵 도보 '편안한길'과 비교해 적어 뒀어요. KSPO DOME 75956855, 핸드볼경기장(SK올림픽핸드볼경기장) 75956853.
출발: 사이트 지도 좌표(src/app.js GATES·STN)
  - 차를 대는 주차장 문: 북2·동2·남2·서2문 (차에서 내리는 곳 후보)
  - 올림픽공원역(지도 표시 자리)
  - 몽촌토성역 4번 출구(엘리베이터): OSM 길 그래프로 따로(mongchon_osm.json), 올림픽공원역 엘리베이터 보수 중일 때 대체 길
결과: src/data/stepfree.json
  { 공연장: { 출발: { m: 계단 없는 길 길이, m0: 계단 상관없는 가장 짧은 길, pts: [[지도 x, y], ...] } } }
사용: cd analysis/walkgrid && python3 ../access/stepfree.py
"""
import base64, zlib, json, heapq, pathlib, sys
import numpy as np, shapely
from shapely.geometry import LineString, Point
sys.path.insert(0, '.')
import osm, osm_dome

W, H = 315, 294
X0, Y0 = 965500 + 69 * 5, 1945750 + 41 * 5
dec = lambda fn: np.frombuffer(zlib.decompress(base64.urlsafe_b64decode((s := open(fn).read().strip()) + '=' * (-len(s) % 4)), -15), np.uint8).reshape(H, W)
V3, DL = dec('cells_v3.b64'), dec('dome_layer.b64')
i0, i1, j0, j1 = (966880 - X0) // 5, (967420 - X0) // 5, (1946330 - Y0) // 5, (1946920 - Y0) // 5
inbox = np.zeros((H, W), bool)
inbox[j0:j1, i0:i1] = True
walk = np.where(inbox, (DL >= 11) & (DL <= 35), (V3 >= 1) & (V3 <= 20))
cx = lambda i: X0 + i * 5 + 2.5
cy = lambda j: Y0 + j * 5 + 2.5
BAR = [LineString(seg) for _, _, g in json.load(open('dome_barriers.json', encoding='utf-8')) for seg in g]
BT = shapely.STRtree(BAR)
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

R = osm.load('osm_exp3.txt')
RD = osm_dome.load('osm_dome.txt')
STEPS = [LineString(r['xy']) for r in R if osm.tagval(r['raw'], 'highway') == 'steps']
STEPS += [LineString(r['xy']) for r in RD if r['tags'].get('highway') == 'steps']
stepzone = shapely.unary_union(STEPS).buffer(3.5)
nostep = walk.copy()
for j, i in np.argwhere(walk):
    if stepzone.contains(Point(cx(i), cy(j))):
        nostep[j, i] = False
print('계단 칸', int(walk.sum() - nostep.sum()), '/ 걷는 칸', int(walk.sum()))


def blocked(j, i, jj, ii):
    if not (inbox[j, i] or inbox[jj, ii]):
        return False
    s = LineString([(cx(i), cy(j)), (cx(ii), cy(jj))])
    return len(BT.query(s, predicate='intersects')) > 0


def dijkstra(ok, dest):
    dist = np.full((H, W), np.inf)
    nxt = -np.ones((H, W, 2), int)
    pq = []
    for j, i in dest:
        if ok[j, i]:
            dist[j, i] = 0
            heapq.heappush(pq, (0.0, j, i))
    while pq:
        d, j, i = heapq.heappop(pq)
        if d > dist[j, i]:
            continue
        for dj, di in NB:
            jj, ii = j + dj, i + di
            if 0 <= jj < H and 0 <= ii < W and ok[jj, ii]:
                nd = d + (7.071 if dj and di else 5.0)
                if nd < dist[jj, ii] and not blocked(j, i, jj, ii):
                    dist[jj, ii] = nd
                    nxt[jj, ii] = (j, i)
                    heapq.heappush(pq, (nd, jj, ii))
    return dist, nxt


A = np.array([[0.5495701, -0.0022064, 440.8232244], [-0.0022082, -0.5500227, 389.6031694]])
INV = np.linalg.inv(A[:, :2])
toMap = lambda X, Y: A[:, :2] @ np.array([X - 966500, Y - 1946750]) + A[:, 2]


def mapXY(mx, my):
    d = INV @ (np.array([mx, my]) - A[:, 2])
    return d[0] + 966500, d[1] + 1946750


VEN = {'KSPO DOME': '75956855', '핸드볼경기장': '75956853'}
# 관람객 출입구가 있는 쪽(건물 가운데에서 본 방위각, 북 0°·동 90°). 한국체육산업개발 공연장안내 좌석배치도의 출입구 설명으로 잡음.
#  KSPO DOME: 관람객 출입구 GATE 2-1·2-2·2-3(배치도 위쪽 C블록 쪽, C블록 뒤 장애인석). 장비 반입구 1-3이 북쪽 배달존 쪽이라 배치도 위쪽 = 남쪽(한얼광장 쪽).
#  핸드볼경기장: 2-1(9시)~2-5(3시)가 관람객 출입구, 1-1~1-5(4~8시)는 VIP·선수·단체. 구역 이름이 N·E·S·W라 배치도 위쪽 = 북쪽(한얼광장 쪽).
GATE_ARC = {'KSPO DOME': (105, 255), '핸드볼경기장': (255, 105)}
inarc = lambda b, lo, hi: lo <= b <= hi if lo < hi else (b >= lo or b <= hi)
ORG = {'북2문': (780, 129), '동2문': (902, 607), '남2문': (534, 706), '서2문': (196, 221), '올림픽공원역': (925, 590)}


def trace(nxt, j, i):
    p = [(j, i)]
    while nxt[j, i][0] >= 0:
        j, i = map(int, nxt[j, i])
        p.append((j, i))
    return p


out = {}
for v, oid in VEN.items():
    poly = shapely.Polygon(next(r['xy'] for r in R if r['kind'] == 'B' and r['id'] == oid))
    ring = poly.buffer(15)
    c = poly.centroid
    brg = lambda j, i: float(np.degrees(np.arctan2(cx(i) - c.x, cy(j) - c.y)) % 360)
    dest = [(j, i) for j, i in np.argwhere(walk) if ring.contains(Point(cx(i), cy(j))) and inarc(brg(j, i), *GATE_ARC[v])]
    d0, _ = dijkstra(walk, dest)
    d1, n1 = dijkstra(nostep, dest)
    out[v] = {}
    reach = np.argwhere(np.isfinite(d1))
    for n, (mx, my) in ORG.items():
        X, Y = mapXY(mx, my)
        k = int(np.argmin((cx(reach[:, 1]) - X) ** 2 + (cy(reach[:, 0]) - Y) ** 2))
        j, i = map(int, reach[k])
        off = float(np.hypot(cx(i) - X, cy(j) - Y))
        path = trace(n1, j, i)
        line = LineString([(cx(i), cy(j)) for j, i in path]).simplify(4)
        pts = [[round(float(a), 1) for a in toMap(x, y)] for x, y in line.coords]
        out[v][n] = dict(m=round(float(d1[j, i]) + off), m0=round(float(d0[j, i]) + off), snap=round(off), pts=pts)
        print(v, n, '계단 없이', out[v][n]['m'], 'm  (가장 짧은 길', out[v][n]['m0'], 'm, 붙인 거리', round(off), 'm, 점', len(pts), ')')

# 올림픽홀: 5m 칸 자료에 둘레 길이 없어 OpenStreetMap 길 그래프로 따로 계산한 결과(olympichall_osm.json, osm_route.js)를 붙여요.
import pyproj
_T = pyproj.Transformer.from_crs(4326, 5179, always_xy=True)
OH = json.load(open(pathlib.Path(__file__).with_name('olympichall_osm.json'), encoding='utf-8'))
out['올림픽홀'] = {}
for n, r in OH['routes'].items():
    pts = [[round(float(a), 1) for a in toMap(*_T.transform(lo, la))] for la, lo in r['pts']]
    out['올림픽홀'][n] = dict(m=r['m'], m0=r['m0'], snap=r['snap'], pts=pts, src='osm')
    print('올림픽홀', n, r['m'], 'm (OSM 길 그래프)')
# 몽촌토성역 4번 출구: 5m 칸 자료 밖(서쪽 약 110m)이라 OpenStreetMap 길 그래프로 따로 계산한 결과(mongchon_osm.json).
# 올림픽공원역 승강장 엘리베이터가 보수 중일 때 사이트가 대신 안내하는 길이에요.
MC = json.load(open(pathlib.Path(__file__).with_name('mongchon_osm.json'), encoding='utf-8'))
for v, r in MC['routes'].items():
    pts = [[round(float(a), 1) for a in toMap(*_T.transform(lo, la))] for la, lo in r['pts']]
    out[v]['몽촌토성역'] = dict(m=r['m'], m0=r['m0'], snap=r['snap'], pts=pts, src='osm')
    print(v, '몽촌토성역', r['m'], 'm (OSM 길 그래프)')
poly = shapely.Polygon(next(r['xy'] for r in R if r['kind'] == 'B' and r['id'] == '75956846'))
print('올림픽홀 건물 가운데(지도 좌표)', [round(float(a)) for a in toMap(poly.centroid.x, poly.centroid.y)])

dst = pathlib.Path(__file__).resolve().parents[2] / 'src' / 'data' / 'stepfree.json'
dst.write_text(json.dumps(dict(made='2026-11-29', how='analysis/access/stepfree.py', speed_mps=0.7, routes=out), ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
print('wrote', dst)

"""방문 계획 '산책·운동' 코스 (2026-11-30)

길: OpenStreetMap 보행로(analysis/walkgrid/osm_exp3.txt, 돔 둘레는 osm_dome.txt도, © OpenStreetMap 기여자)를 길 그래프로 이어요.
  - 쓰는 길: highway = footway · path · pedestrian · living_street · service(공원 안 차량 통로, 1.3배 무겁게) · steps
  - 자전거길(cycleway)은 빼요.
  - 코스마다 지도 좌표로 지나갈 점(WP)을 정하고, 점과 점 사이를 가장 짧은 길로 이어 한 바퀴를 만들어요.
    이미 지난 길은 다시 지나지 않도록 무겁게(×6) 해서 같은 길을 되돌아오는 코스를 피해요.
  - nostep=True인 코스는 계단(steps)을 지나지 않아요.
그늘(shade·sun·cover): walkshade.json(나무 높이 지도로 브라우저에서 계산, walkshade_browser.js)을 읽어요.
  - shade = 7월 중순 11~16시 평균 그늘 비율(%), sun = 9~18시 매시 그늘 비율(%), cover = 나무 아래 비율(%)
  - 코스 길이가 walkshade.json과 1m 넘게 다르면 멈춰요(코스를 바꾸면 --samples로 점을 다시 뽑아 브라우저에서 다시 계산).
위성 가림(hid): analysis/walkgrid cells_v3 값 6~10 = 여름(2025) 위성사진에서 길이 나무에 가려 안 보인 칸.
  - 코스 선을 2.5m마다 나눠, 그 점에서 5m 안 가장 가까운 걷는 칸이 이 칸이면 셉니다.
물가: 코스 선 가운데 OSM 물(88호수·몽촌해자·성내천 등)에서 25m 안인 길이 비율.
흙길: highway=path이거나 surface가 흙·잔디·자갈 등인 길이 비율.
길 안내(g): 갈림길에서 30도 넘게 꺾는 곳마다 끊은 구간. [꺾는 쪽, 처음 20m 8방위, 길이 m, 끝 지도 x, y]
경사: 높이 자료가 아직 없어 계산하지 않아요.
결과: src/data/walkcourse.json
  { made, how, courses: [{ n, frm, m(이은 길 길이), shade(%), cover(%), sun[9~18시 %], hid(%), water(%), steps(계단 수), dirt(%),
    to(편도일 때 도착), off{m, min, lv, route, src}(공식 안내 값), stops[[이름, x, y]], sp[[이름, 코스 위 m, 선에서 떨어진 m]], g, pts: [[지도 x, y], ...] }] }
--samples 파일: 나무 높이 지도에서 읽을 점(walkshade_browser.js 입력)
사용: cd analysis/walkgrid && python3 ../access/walkcourse.py [--png 확인용.png]
"""
import base64, zlib, json, heapq, pathlib, sys, collections
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon
sys.path.insert(0, '.')
import osm, osm_dome

W, H = 315, 294
X0, Y0 = 965500 + 69 * 5, 1945750 + 41 * 5
dec = lambda fn: np.frombuffer(zlib.decompress(base64.urlsafe_b64decode((s := open(fn).read().strip()) + '=' * (-len(s) % 4)), -15), np.uint8).reshape(H, W)
V3 = dec('cells_v3.b64')
walk = (V3 >= 1) & (V3 <= 20)
tree = (V3 >= 6) & (V3 <= 10)
WC = np.argwhere(walk)
WCX, WCY = X0 + WC[:, 1] * 5 + 2.5, Y0 + WC[:, 0] * 5 + 2.5

A = np.array([[0.5495701, -0.0022064, 440.8232244], [-0.0022082, -0.5500227, 389.6031694]])
INV = np.linalg.inv(A[:, :2])
toMap = lambda X, Y: A[:, :2] @ np.array([X - 966500, Y - 1946750]) + A[:, 2]


def mapXY(mx, my):
    d = INV @ (np.array([mx, my]) - A[:, 2])
    return d[0] + 966500, d[1] + 1946750


R = osm.load('osm_exp3.txt')
USE = {'footway': 1.0, 'path': 1.0, 'pedestrian': 1.0, 'living_street': 1.0, 'service': 1.3, 'steps': 1.0}
WATER = shapely.unary_union([Polygon(r['xy']) for r in R if r['kind'] in 'WL' and len(r['xy']) > 2]).buffer(25)

# 길 그래프: 꼭짓점 = 좌표(1cm 반올림), 이음 = 길 한 토막
key = lambda p: (round(p[0], 2), round(p[1], 2))
XY, ADJ = {}, {}
for r in R:
    hw = osm.tagval(r['raw'], 'highway')
    if r['kind'] != 'H' or hw not in USE:
        continue
    for a, b in zip(r['xy'], r['xy'][1:]):
        ka, kb = key(a), key(b)
        if ka == kb:
            continue
        XY[ka], XY[kb] = a, b
        d = float(np.hypot(a[0] - b[0], a[1] - b[1]))
        e = dict(d=d, w=d * USE[hw], step=hw == 'steps', id=r['id'], hw=hw, sf=osm.tagval(r['raw'], 'surface'))
        ADJ.setdefault(ka, []).append((kb, e))
        ADJ.setdefault(kb, []).append((ka, e))

# 돔 둘레(osm_dome.txt, 더 촘촘한 좌표): 위 자료에 없는 길만 더해요. 차도는 빼고, 돔 서쪽 통로(239951300)는
# walkgrid README대로 차로 표시 없는 넓은 포장 광장이라 걷는 길로 넣어요. 위 꼭짓점과 1.5m 안이면 같은 점으로 봐요.
have = {r['id'] for r in R}
KX = np.array([k[0] for k in XY])
KY = np.array([k[1] for k in XY])


def near_key(p):
    d2 = (KX - p[0]) ** 2 + (KY - p[1]) ** 2
    j = int(np.argmin(d2))
    return (KX[j], KY[j]) if d2[j] <= 1.5 ** 2 else key(p)


for r in osm_dome.load('osm_dome.txt'):
    hw = r['tags'].get('highway')
    if r['type'] != 'w' or r['id'] in have or r['tags'].get('area') == 'yes':
        continue
    if not (hw in ('footway', 'path', 'pedestrian', 'steps') or r['id'] == '239951300'):
        continue
    ks = [near_key(p) for p in r['xy']]
    for ka, kb, a, b in zip(ks, ks[1:], r['xy'], r['xy'][1:]):
        if ka == kb:
            continue
        XY.setdefault(ka, a)
        XY.setdefault(kb, b)
        d = float(np.hypot(a[0] - b[0], a[1] - b[1]))
        e = dict(d=d, w=d, step=hw == 'steps', id=r['id'], hw=hw or 'service', sf=r['tags'].get('surface'))
        ADJ.setdefault(ka, []).append((kb, e))
        ADJ.setdefault(kb, []).append((ka, e))


def main_part():
    seen, best = set(), set()
    for s in ADJ:
        if s in seen:
            continue
        comp, st = {s}, [s]
        while st:
            u = st.pop()
            for v, _ in ADJ[u]:
                if v not in comp:
                    comp.add(v)
                    st.append(v)
        seen |= comp
        if len(comp) > len(best):
            best = comp
    return best


MAIN = main_part()
NODES = [k for k in MAIN]
NX = np.array([XY[k][0] for k in NODES])
NY = np.array([XY[k][1] for k in NODES])


def snap(mx, my):
    X, Y = mapXY(mx, my)
    return NODES[int(np.argmin((NX - X) ** 2 + (NY - Y) ** 2))]


def route(a, b, nostep, used, pref={}):
    g, prev, pq = {a: 0.0}, {}, [(0.0, a)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == b:
            break
        if d > g[u]:
            continue
        for v, e in ADJ[u]:
            if nostep and e['step']:
                continue
            nd = d + e['w'] * pref.get(e['hw'], 1) * (6 if frozenset((u, v)) in used else 1)
            if nd < g.get(v, np.inf):
                g[v] = nd
                prev[v] = (u, e)
                heapq.heappush(pq, (nd, v))
    path, edges = [b], []
    while path[-1] != a:
        u, e = prev[path[-1]]
        edges.append((u, path[-1], e))
        path.append(u)
    return path[::-1], edges[::-1]


def shade_of(line):
    n = max(2, int(line.length / 2.5))
    hit = tot = 0
    for k in range(n + 1):
        p = line.interpolate(k / n, normalized=True)
        d2 = (WCX - p.x) ** 2 + (WCY - p.y) ** 2
        j = int(np.argmin(d2))
        if d2[j] <= 25:
            tot += 1
            hit += bool(tree[tuple(WC[j])])
    return hit / tot if tot else 0.0


DIRT = {'ground', 'dirt', 'grass', 'gravel', 'unpaved', 'sand', 'earth', 'mud'}


def guide(path):
    """갈림길(세 갈래 이상)마다 꺾는 방향을 봐요. 30도 넘게 꺾는 갈림길에서만 끊고, 30m 안에서 또 꺾으면 앞 구간에 합쳐요.
    돌려주는 값: [[꺾는 쪽(-1 왼쪽 · 1 오른쪽 · 0 처음), 구간 처음 20m 방향(0 북 … 7 북서, 8방위), 길이(m), 끝 지도 x, y], ...]"""
    P = [XY[k] for k in path]
    cum = [0.0]
    for a, b in zip(P, P[1:]):
        cum.append(cum[-1] + float(np.hypot(b[0] - a[0], b[1] - a[1])))
    line = LineString(P)
    at = lambda s: line.interpolate(min(max(s, 0), cum[-1]))
    brg = lambda a, b: float(np.degrees(np.arctan2(b.x - a.x, b.y - a.y)) % 360)
    cuts = [0]
    for k in range(1, len(path) - 1):
        if len(ADJ[path[k]]) < 3:
            continue
        s0 = cum[k]
        tn = (brg(at(s0), at(s0 + 15)) - brg(at(s0 - 15), at(s0)) + 540) % 360 - 180
        if abs(tn) >= 30 and s0 - cum[cuts[-1]] >= 30:
            cuts.append(k)
    if len(cuts) > 1 and cum[-1] - cum[cuts[-1]] < 30:
        cuts.pop()
    cuts.append(len(path) - 1)
    G = []
    for n, (i, j) in enumerate(zip(cuts, cuts[1:])):
        a, b = Point(P[i]), Point(P[j])
        if n == 0:
            turn = 0
        else:
            s0 = cum[i]
            turn = 1 if (brg(at(s0), at(s0 + 15)) - brg(at(s0 - 15), at(s0)) + 540) % 360 - 180 > 0 else -1
        d = round(brg(at(cum[i]), at(cum[i] + 20)) / 45) % 8
        G.append([turn, d, round(cum[j] - cum[i]), *[round(float(v), 1) for v in toMap(*P[j])]])
    return G


# 코스: 이름, 출발 이름, 지나갈 점(지도 좌표, 첫 점 = 출발·도착), 계단 피함, 그 밖(opts)
# opts: loop=False 편도(마지막 점 = 도착, to = 도착 이름) · trail=True 흙길(path) 0.6배로 가볍게(토성 능선길 따라가게)
#       off = 공식 안내 값 · stops = 경유지 이름과 지도 좌표(길 안내 '근처' 이름에 먼저 써요)
# 공식 3개(몽촌둘레길·역사문화길·토성언덕길): 서울시 「보행정보 안내환경 유니버설디자인 가이드북」(2022) 060쪽 '주요경로 안내'
#   (올림픽공원 보행정보안내 사인 하단, 공공누리 제4유형). 거리·시간·난이도(1 쉬움 평지~1/12, 2 보통 1/12~1/8, 3 어려움 1/8~1/4, 030쪽)는 안내 값 그대로.
#   경유지 위치: OSM(충헌공 김구묘역·한성백제박물관·움집터·서울백제어린이박물관·야생화 체험장·88호수·88잔디마당), 카카오맵 장소(몽촌정 팔각정=팔각정1·피크닉장·지구촌공원·가족놀이동산·망월봉·서울역사편찬원).
#   진입광장은 위치를 못 찾아 지나갈 점에서 뺐어요(한성백제박물관에서 북쪽으로 가는 길에 지나요).
#   몽촌정 팔각정은 계단으로만 닿는 자리라(쉬움 코스) 지나갈 점은 해자 서쪽·북쪽 길로 잡았어요.
#   지구촌공원·백제집자리전시관·서울역사편찬원은 큰길에서 들어가는 막다른 길 끝이라, 지나갈 점은 그 앞 큰길로 잡았어요(되돌아 나오는 길 없게).
OFFSRC = '서울시 보행정보 안내환경 유니버설디자인 가이드북(2022) 060쪽'
COURSES = [
    ('몽촌해자 한 바퀴', '몽촌해자 남쪽', [(300, 488), (222, 330), (250, 190), (335, 165), (290, 300), (345, 400), (360, 480)], True, {}),
    ('몽촌토성 · 나홀로나무', '88잔디마당 서쪽', [(565, 410), (520, 250), (415, 190), (350, 300), (490, 381)], False, {}),
    ('88호수 둘레', '88호수 남쪽', [(640, 300), (612, 240), (640, 175), (712, 180), (690, 250), (668, 314)], True, {}),
    ('88잔디마당 둘레', '88잔디마당 북쪽', [(640, 346), (699, 410), (628, 488)], True, {}),
    ('몽촌둘레길', '몽촌해자', [(300, 488), (222, 330), (250, 190), (335, 165), (523, 99), (612, 240), (699, 410), (628, 488), (450, 528)], True,
     dict(off=dict(m=3100, min=45, lv=[1], route=1), stops=[('몽촌해자', 292, 364), ('몽촌정 팔각정', 292, 151), ('피크닉장', 523, 99), ('88호수', 660, 245), ('88마당', 640, 418), ('지구촌공원', 414, 585)])),
    ('역사문화길', '한성백제박물관', [(432, 633), (600, 280), (603, 121)], False,
     dict(loop=False, to='서울백제어린이박물관', off=dict(m=1200, min=20, lv=[1, 2], route=2), stops=[('한성백제박물관', 432, 633), ('백제집자리전시관', 616, 333), ('서울역사편찬원', 608, 245), ('서울백제어린이박물관', 603, 121)])),
    ('토성언덕길', '충헌공김구묘역', [(421, 370), (329, 247), (515, 249), (489, 413)], False,
     dict(trail=True, off=dict(m=2300, min=40, lv=[1, 2, 3], route=3), stops=[('충헌공김구묘역', 421, 370), ('망월봉', 329, 247), ('가족놀이동산', 515, 249), ('야생화학습장', 489, 413)])),
]

_sp = pathlib.Path(__file__).with_name('walkshade.json')
SHADE = {c['n']: c for c in json.load(open(_sp, encoding='utf-8'))['courses']} if _sp.exists() else {}
CHM_BB0, CHM_BB3, CHM_RES = 14128008.812005699, 4539747.983913188, 1.1943285669557895
CHMWIN = [18076, 22546, 20221, 24662]
out, LINES = [], []
for name, frm, wp, ns, opt in COURSES:
    nodes = [snap(*p) for p in wp]
    used, path, edges = set(), [], []
    loop = opt.get('loop', True)
    PREF = {'path': 0.6} if opt.get('trail') else {}
    for a, b in zip(nodes, nodes[1:] + nodes[:1] if loop else nodes[1:]):
        p, es = route(a, b, ns, used, PREF)
        used |= {frozenset((u, v)) for u, v, _ in es}
        path += p if not path else p[1:]
        edges += es
    xy = [XY[k] for k in path]
    line = LineString(xy)
    LINES.append(line)
    m = sum(e['d'] for _, _, e in edges)
    steps = len({e['id'] for _, _, e in edges if e['step']})
    rep = sum(e['d'] for k, (u, v, e) in enumerate(edges) if frozenset((u, v)) in {frozenset((a, b)) for a, b, _ in edges[:k]})
    wat = line.intersection(WATER).length / line.length
    sh = shade_of(line)
    W_ = SHADE.get(name)
    if W_:
        assert abs(W_['m'] - round(m)) <= 1, (name, W_['m'], m)
    pts = [[round(float(v), 1) for v in toMap(x, y)] for x, y in line.simplify(2).coords]
    dirt = sum(e['d'] for _, _, e in edges if e['hw'] == 'path' or e['sf'] in DIRT)
    if W_:
        mid = [v for h, v in W_['sun'] if 11 <= h <= 16]
        shd = dict(shade=round(sum(mid) / len(mid)), cover=round(W_['cover']), sun=[round(v) for h, v in W_['sun']])
    else:
        shd = dict(shade=None, cover=None, sun=None)
    ext = {}
    if not loop:
        ext['to'] = opt['to']
    if 'off' in opt:
        ext['off'] = dict(opt['off'], src=OFFSRC)
        ext['stops'] = [[n_, x_, y_] for n_, x_, y_ in opt['stops']]
        # 경유지가 코스 선 위 몇 m 지점인지(가장 가까운 점). 출발·도착 30m 안과 출발·도착 이름은 빼요. 길 안내에서 이 순서대로 '근처' 줄을 넣어요
        sp = []
        for n_, x_, y_ in opt['stops']:
            q = Point(*mapXY(x_, y_))
            at_ = line.project(q) / line.length * m
            if 30 < at_ < m - 30 and n_ not in (frm, opt.get('to')):
                sp.append([n_, round(at_), round(line.distance(q))])
        ext['sp'] = sorted(sp, key=lambda v: v[1])
    out.append(dict(n=name, frm=frm, m=round(m), **shd, hid=round(sh * 100), water=round(wat * 100), steps=steps, dirt=round(dirt / m * 100), **ext, g=guide(path), pts=pts))
    by = collections.Counter()
    for _, _, e in edges:
        by[(e['hw'], e['sf'])] += e['d']
    print('   ', {f'{k[0]}/{k[1]}': round(v) for k, v in by.most_common()})
    c = out[-1]
    print(f'{name}: {round(m)} m · 한낮 그늘 {c["shade"]}% · 나무 아래 {c["cover"]}% · 위성 가림 {c["hid"]}% · 물가 {c["water"]}% · 계단 {steps}곳 · 흙길 {c["dirt"]}% · 되밟은 길 {round(rep)} m · 점 {len(pts)} · 안내 {len(c["g"])}구간')
    print('   ', c['g'])

if '--samples' in sys.argv:
    # 나무 높이 지도(Meta·WRI CHM v2, 타일 1321103201, EPSG:3857, 1.194m 칸)에서 읽을 점: 코스 선을 2m마다 나눈 점의 칸 번호.
    # 칸 번호는 타일 왼쪽 위 기준에서 CHMWIN 왼쪽 위를 뺀 값. 이어지는 점의 차이(-3~3, -3~3)를 글자 하나로 적어요.
    import pyproj, datetime, math
    T3857 = pyproj.Transformer.from_crs(5179, 3857, always_xy=True)
    pxy = lambda X, Y: (lambda q: ((q[0] - CHM_BB0) / CHM_RES - CHMWIN[0], (CHM_BB3 - q[1]) / CHM_RES - CHMWIN[1]))(T3857.transform(X, Y))
    S = []
    for c, ln in zip(out, LINES):
        n = int(ln.length / 2)
        P = [tuple(round(v) for v in pxy(*ln.interpolate(k / n, normalized=True).coords[0])) for k in range(n + 1)]
        enc = ''
        for (x0, y0), (x1, y1) in zip(P, P[1:]):
            dx, dy = x1 - x0, y1 - y0
            assert -3 <= dx <= 3 and -3 <= dy <= 3, (dx, dy)
            enc += chr(48 + (dx + 3) * 7 + (dy + 3))
        vv = ''
        for k in range(n + 1):
            q = ln.interpolate(k / n, normalized=True)
            d2 = (WCX - q.x) ** 2 + (WCY - q.y) ** 2
            j = int(np.argmin(d2))
            v = int(V3[tuple(WC[j])]) if d2[j] <= 25 else 0
            vv += 'h' if 6 <= v <= 10 else 'v' if 1 <= v <= 5 else '-'
        S.append(dict(n=c['n'], m=c['m'], x=P[0][0], y=P[0][1], e=enc, v=vv))
    # 해 위치(NOAA 식): 2026-07-15 서울 올림픽공원(37.52, 127.12), 9~18시 매시
    def sun(dt, lat=37.52, lon=127.12):
        jd = dt.timestamp() / 86400 + 2440587.5
        T = (jd - 2451545) / 36525
        L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360
        M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
        e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
        C = math.sin(math.radians(M)) * (1.914602 - T * (0.004817 + 0.000014 * T)) + math.sin(math.radians(2 * M)) * (0.019993 - 0.000101 * T) + math.sin(math.radians(3 * M)) * 0.000289
        lam = L0 + C - 0.00569 - 0.00478 * math.sin(math.radians(125.04 - 1934.136 * T))
        eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * math.cos(math.radians(125.04 - 1934.136 * T))
        dec = math.degrees(math.asin(math.sin(math.radians(eps)) * math.sin(math.radians(lam))))
        y = math.tan(math.radians(eps / 2)) ** 2
        eqt = 4 * math.degrees(y * math.sin(2 * math.radians(L0)) - 2 * e * math.sin(math.radians(M)) + 4 * e * y * math.sin(math.radians(M)) * math.cos(2 * math.radians(L0)) - 0.5 * y * y * math.sin(4 * math.radians(L0)) - 1.25 * e * e * math.sin(2 * math.radians(M)))
        u = dt.astimezone(datetime.timezone.utc)
        tst = (u.hour * 60 + u.minute + eqt + 4 * lon) % 1440
        ha = tst / 4 - 180
        zen = math.degrees(math.acos(math.sin(math.radians(lat)) * math.sin(math.radians(dec)) + math.cos(math.radians(lat)) * math.cos(math.radians(dec)) * math.cos(math.radians(ha))))
        az = (math.degrees(math.atan2(math.sin(math.radians(ha)), math.cos(math.radians(ha)) * math.sin(math.radians(lat)) - math.tan(math.radians(dec)) * math.cos(math.radians(lat)))) + 180) % 360
        return round(az, 1), round(90 - zen, 1)
    KST = datetime.timezone(datetime.timedelta(hours=9))
    SUN = [[h, *sun(datetime.datetime(2026, 7, 15, h, 0, tzinfo=KST))] for h in range(9, 19)]
    json.dump(dict(win=CHMWIN, m_per_px=round(CHM_RES * math.cos(math.radians(37.52)), 4), sun=SUN, courses=S), open(sys.argv[sys.argv.index('--samples') + 1], 'w'), ensure_ascii=False, separators=(',', ':'))
    print('해', SUN)

doc = dict(made='2026-11-30', how='analysis/access/walkcourse.py · 길: OpenStreetMap 보행로(© OpenStreetMap 기여자) · 그늘: Meta·WRI 나무 높이 지도 v2(CC BY 4.0), walkshade.json. shade = 7월 중순 11~16시 평균 그늘 비율, sun = 9~18시 매시, cover = 나무 아래 비율, hid = 여름 위성사진에서 길이 나무에 가린 칸 비율', courses=out)
pathlib.Path('../../src/data/walkcourse.json').write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

if '--png' in sys.argv:
    from PIL import Image, ImageDraw, ImageFont
    S = 3.0
    img = Image.new('RGB', (int(1000 * S), int(860 * S)), 'white')
    d = ImageDraw.Draw(img)
    F = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-DemiLight.ttc', 22)
    for x in range(0, 1001, 50):
        d.line([(x * S, 0), (x * S, 860 * S)], fill=(255, 220, 220))
        d.text((x * S + 2, 2), str(x), fill=(200, 0, 0), font=F)
    for y in range(0, 861, 50):
        d.line([(0, y * S), (1000 * S, y * S)], fill=(220, 220, 255))
        d.text((2, y * S + 2), str(y), fill=(0, 0, 200), font=F)
    for r in R:
        if r['kind'] in 'WL' and len(r['xy']) > 2:
            d.polygon([tuple(toMap(x, y) * S) for x, y in r['xy']], fill=(190, 215, 245))
    for j, i in WC[tree[WC[:, 0], WC[:, 1]]]:
        mx, my = toMap(X0 + i * 5 + 2.5, Y0 + j * 5 + 2.5)
        d.rectangle([mx * S - 4, my * S - 4, mx * S + 4, my * S + 4], fill=(160, 210, 160))
    for k, adj in ADJ.items():
        for v, e in adj:
            d.line([tuple(toMap(*XY[k]) * S), tuple(toMap(*XY[v]) * S)], fill=(230, 0, 0) if e['step'] else (150, 150, 150), width=5 if e['step'] else 2)
    pal = [(0, 0, 0), (200, 0, 160), (0, 90, 220), (230, 120, 0), (0, 160, 140), (150, 90, 0), (220, 30, 30)]
    for k, c in enumerate(out):
        d.line([(x * S, y * S) for x, y in c['pts']], fill=pal[k], width=5)
        for n, (x, y) in enumerate(COURSES[k][2]):
            d.ellipse([x * S - 9, y * S - 9, x * S + 9, y * S + 9], outline=pal[k], width=3)
            d.text((x * S + 10, y * S - 12), str(n), fill=pal[k], font=F)
    img.save(sys.argv[sys.argv.index('--png') + 1])

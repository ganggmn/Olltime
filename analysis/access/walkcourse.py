"""방문 계획 '산책·운동' 코스 (2026-11-30)

길: OpenStreetMap 보행로(analysis/walkgrid/osm_exp3.txt, 돔 둘레는 osm_dome.txt도, © OpenStreetMap 기여자)를 길 그래프로 이어요.
  - 쓰는 길: highway = footway · path · pedestrian · living_street · service(공원 안 차량 통로, 1.3배 무겁게) · steps
  - 자전거길(cycleway)은 빼요.
  - 코스마다 지도 좌표로 지나갈 점(WP)을 정하고, 점과 점 사이를 가장 짧은 길로 이어 한 바퀴를 만들어요.
    이미 지난 길은 다시 지나지 않도록 무겁게(×6) 해서 같은 길을 되돌아오는 코스를 피해요.
  - nostep=True인 코스는 계단(steps)을 지나지 않아요.
나무 아래 비율: analysis/walkgrid cells_v3 값 6~10 = 여름(2025) 위성사진에서 길이 나무에 가려 안 보인 칸.
  - 코스 선을 2.5m마다 나눠, 그 점에서 5m 안 가장 가까운 걷는 칸이 이 칸이면 '나무 아래'로 셉니다.
  - 시간대별 그림자가 아니라 잎이 있을 때 나무가 길 위를 덮은 비율이에요.
물가: 코스 선 가운데 OSM 물(88호수·몽촌해자·성내천 등)에서 25m 안인 길이 비율.
흙길: highway=path이거나 surface가 흙·잔디·자갈 등인 길이 비율.
길 안내(g): 갈림길에서 30도 넘게 꺾는 곳마다 끊은 구간. [꺾는 쪽, 처음 20m 8방위, 길이 m, 끝 지도 x, y]
경사: 높이 자료가 아직 없어 계산하지 않아요.
결과: src/data/walkcourse.json
  { made, how, courses: [{ n, frm, m, shade(%), water(%), steps(계단 수), dirt(%), g, pts: [[지도 x, y], ...] }] }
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


def route(a, b, nostep, used):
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
            nd = d + e['w'] * (6 if frozenset((u, v)) in used else 1)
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


# 코스: 이름, 출발 이름, 지나갈 점(지도 좌표, 첫 점 = 출발·도착), 계단 피함
COURSES = [
    ('몽촌해자 한 바퀴', '몽촌해자 남쪽', [(300, 488), (222, 330), (250, 190), (335, 165), (290, 300), (345, 400), (360, 480)], True),
    ('몽촌토성 · 나홀로나무', '88잔디마당 서쪽', [(565, 410), (520, 250), (415, 190), (350, 300), (490, 381)], False),
    ('88호수 둘레', '88호수 남쪽', [(640, 300), (612, 240), (640, 175), (712, 180), (690, 250), (668, 314)], True),
    ('88잔디마당 둘레', '88잔디마당 북쪽', [(640, 346), (699, 410), (628, 488)], True),
]

out = []
for name, frm, wp, ns in COURSES:
    nodes = [snap(*p) for p in wp]
    used, path, edges = set(), [], []
    for a, b in zip(nodes, nodes[1:] + nodes[:1]):
        p, es = route(a, b, ns, used)
        used |= {frozenset((u, v)) for u, v, _ in es}
        path += p if not path else p[1:]
        edges += es
    xy = [XY[k] for k in path]
    line = LineString(xy)
    m = sum(e['d'] for _, _, e in edges)
    steps = len({e['id'] for _, _, e in edges if e['step']})
    rep = sum(e['d'] for k, (u, v, e) in enumerate(edges) if frozenset((u, v)) in {frozenset((a, b)) for a, b, _ in edges[:k]})
    wat = line.intersection(WATER).length / line.length
    sh = shade_of(line)
    pts = [[round(float(v), 1) for v in toMap(x, y)] for x, y in line.simplify(2).coords]
    dirt = sum(e['d'] for _, _, e in edges if e['hw'] == 'path' or e['sf'] in DIRT)
    out.append(dict(n=name, frm=frm, m=round(m), shade=round(sh * 100), water=round(wat * 100), steps=steps, dirt=round(dirt / m * 100), g=guide(path), pts=pts))
    by = collections.Counter()
    for _, _, e in edges:
        by[(e['hw'], e['sf'])] += e['d']
    print('   ', {f'{k[0]}/{k[1]}': round(v) for k, v in by.most_common()})
    c = out[-1]
    print(f'{name}: {round(m)} m · 나무 아래 {c["shade"]}% · 물가 {c["water"]}% · 계단 {steps}곳 · 흙길 {c["dirt"]}% · 되밟은 길 {round(rep)} m · 점 {len(pts)} · 안내 {len(c["g"])}구간')
    print('   ', c['g'])

doc = dict(made='2026-11-30', how='analysis/access/walkcourse.py · OpenStreetMap 보행로(© OpenStreetMap 기여자) · 나무 아래 = 여름 위성사진에서 길이 나무에 가린 칸(analysis/walkgrid cells_v3)', courses=out)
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
    pal = [(0, 0, 0), (200, 0, 160), (0, 90, 220), (230, 120, 0)]
    for k, c in enumerate(out):
        d.line([(x * S, y * S) for x, y in c['pts']], fill=pal[k], width=5)
        for n, (x, y) in enumerate(COURSES[k][2]):
            d.ellipse([x * S - 9, y * S - 9, x * S + 9, y * S + 9], outline=pal[k], width=3)
            d.text((x * S + 10, y * S - 12), str(n), fill=pal[k], font=F)
    img.save(sys.argv[sys.argv.index('--png') + 1])

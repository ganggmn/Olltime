"""우리 경로(5m 걷는 칸, 가장 짧은 길) vs 카카오맵 도보 길찾기(2026-11-28 23시 50분에 화면에 그려진 경로를 좌표로 읽음, 비교에만 씀).
카카오 경로는 저장소에 올리지 않아요. 출발점: OSM 지하철 출구·주차장 경계(돔에 가장 가까운 점)·사이트 지도 문 위치."""
import json, glob, numpy as np, pyproj, shapely
from shapely.geometry import LineString, Point
import walkflow as wf
T = pyproj.Transformer.from_crs(5181, 5179, always_xy=True)
L = pyproj.Transformer.from_crs(4326, 5179, always_xy=True)
O = json.load(open('verify_origins.json', encoding='utf-8'))
dome = wf.dome
rows = []
for f in sorted(glob.glob('/home/claude/kakao/r*.json')):
    k = json.load(open(f, encoding='utf-8'))
    n = k['name']
    kp = [T.transform(x / 2.5, y / 2.5) for x, y in k['W']]
    KL = LineString(kp)
    la, lo = O[n][0], O[n][1]
    X, Y = L.transform(lo, la)
    reach = np.argwhere(np.isfinite(wf.dist))
    i = int(np.argmin((wf.X0 + reach[:, 1] * 5 + 2.5 - X) ** 2 + (wf.Y0 + reach[:, 0] * 5 + 2.5 - Y) ** 2))
    j, ii = map(int, reach[i])
    p = wf.trace(wf.nxt, j, ii)
    OL = LineString([(wf.cx(c[1]), wf.cy(c[0])) for c in p]) if len(p) > 1 else Point(wf.cx(ii), wf.cy(j)).buffer(0.1).exterior
    snap = float(np.hypot(wf.cx(ii) - X, wf.cy(j) - Y))
    def share(a, b, tol=10):
        pts = [a.interpolate(t) for t in np.arange(0, a.length, 2.0)]
        return float(np.mean([b.distance(q) <= tol for q in pts])) if pts else float('nan')
    kend = Point(kp[-1])
    rows.append(dict(name=n, kakao_m=round(KL.length), kakao_stated=k['dist'][1] if len(k['dist']) > 1 else '', ours_m=round(float(wf.dist[j, ii])) + round(snap),
                     snap_m=round(snap), kakao_in_ours10=round(share(KL, OL) * 100), ours_in_kakao10=round(share(OL, KL) * 100), kakao_in_ours25=round(share(KL, OL, 25) * 100), ours_in_kakao25=round(share(OL, KL, 25) * 100),
                     kakao_end_from_dome_m=round(kend.distance(dome)), ours_end_from_dome_m=round(Point(OL.coords[-1]).distance(dome)), ends_apart_m=round(kend.distance(Point(OL.coords[-1]))),
                     ))
json.dump(rows, open('kakao_compare.json', 'w'), ensure_ascii=False, indent=1)
for r in rows: print(r)

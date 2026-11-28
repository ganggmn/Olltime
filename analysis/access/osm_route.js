/* 올림픽홀 계단 없는 길(2026-11-29). OpenStreetMap API의 map.json(bbox 127.1205,37.5105,127.1335,37.5205)을 받아 브라우저에서 돌린 계산과 같은 코드예요.
   walkgrid 5m 칸 자료는 올림픽홀 둘레 120m 안에 길이 없어(그 추출본에 빠짐) 이 방법을 따로 썼어요.
   길: highway가 footway·path·pedestrian·living_street·service·track·residential·unclassified·corridor·steps, cycleway는 foot=yes/designated일 때만.
       foot=no, access=no/private(foot=yes 아니면)는 뺌. 계단 없는 길에서는 steps, wheelchair=no, kerb=raised 꼭짓점을 뺌.
   도착: 건물 출입구(entrance) 꼭짓점이 없어서 건물 둘레 25m 안의 길 꼭짓점.
   출발: 사이트 지도 좌표(GATES·STN)를 위경도로 바꾼 점에서 가장 가까운 길 꼭짓점(붙인 거리는 결과에 더함).
   사용: node osm_route.js map.json > out.json */
const fs = require('fs');
const j = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const R = Math.PI / 180, hv = (a, b) => { const x = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
const N = {}, X = {}; for (const e of j.elements) if (e.type === 'node') { N[e.id] = [e.lat, e.lon]; if (e.tags) X[e.id] = e.tags; }
const WALK = new Set(['footway', 'path', 'pedestrian', 'living_street', 'service', 'track', 'cycleway', 'residential', 'unclassified', 'steps', 'corridor']);
const graph = (sf) => { const G = {}; const add = (a, b, w) => { (G[a] = G[a] || []).push([b, w]); (G[b] = G[b] || []).push([a, w]); };
  for (const e of j.elements) { const t = e.tags || {}; if (e.type !== 'way' || !WALK.has(t.highway)) continue;
    if (t.foot === 'no' || ((t.access === 'no' || t.access === 'private') && t.foot !== 'yes' && t.foot !== 'designated')) continue;
    if (t.highway === 'cycleway' && !(t.foot === 'yes' || t.foot === 'designated')) continue;
    if (sf && (t.highway === 'steps' || t.wheelchair === 'no')) continue;
    for (let k = 1; k < e.nodes.length; k++) { const a = e.nodes[k - 1], b = e.nodes[k]; if (!N[a] || !N[b]) continue;
      if (sf && [a, b].some((n) => X[n] && (X[n].kerb === 'raised' || X[n].wheelchair === 'no'))) continue; add(a, b, hv(N[a], N[b])); } }
  return G; };
const dij = (G, src) => { const dist = {}, prev = {}, Q = []; for (const s of src) { dist[s] = 0; Q.push([0, s]); }
  while (Q.length) { Q.sort((a, b) => a[0] - b[0]); const [d, u] = Q.shift(); if (d > dist[u]) continue;
    for (const [v, w] of G[u] || []) { const nd = d + w; if (dist[v] === undefined || nd < dist[v]) { dist[v] = nd; prev[v] = u; Q.push([nd, v]); } } } return { dist, prev }; };
const segD = (p, a, b) => { const k = Math.cos(p[0] * R), A = [(a[0] - p[0]) * 111320, (a[1] - p[1]) * 111320 * k], B = [(b[0] - p[0]) * 111320, (b[1] - p[1]) * 111320 * k];
  const dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, -(A[0] * dx + A[1] * dy) / L)); return Math.hypot(A[0] + dx * t, A[1] + dy * t); };
const bld = j.elements.find((e) => e.type === 'way' && e.tags && e.tags.building && e.tags.name === '올림픽홀');
const poly = bld.nodes.map((n) => N[n]), pd = (p) => Math.min(...poly.slice(1).map((b, i) => segD(p, poly[i], b)));
const O = { '동2문': [37.515872, 127.130396], '남2문': [37.51425, 127.122819], '올림픽공원역': [37.516151, 127.13087] };
const out = {};
for (const sf of [true, false]) { const G = graph(sf), T = Object.keys(G).filter((n) => pd(N[n]) <= 25), { dist, prev } = dij(G, T);
  for (const [o, ll] of Object.entries(O)) { let best = null, bd = 1e9; for (const n in dist) { const d = hv(ll, N[n]); if (d < bd) { bd = d; best = n; } }
    const r = (out[o] = out[o] || {}); r[sf ? 'm' : 'm0'] = Math.round(dist[best] + bd);
    if (sf) { r.snap = Math.round(bd); r.pts = []; for (let u = best; u !== undefined; u = prev[u]) r.pts.push(N[u].map((x) => +x.toFixed(6))); } } }
console.log(JSON.stringify(out));

/* GET /api/walk (= /api/parking?view=walk&lot=주차장코드&mode=broad|shortest|accessible&dir=in|out)
   근처 주차장 → KSPO DOME(in) 또는 KSPO DOME → 주차장(out) 도보 경로. 카카오맵 「도보 경로 조회」를 그때그때 불러요.
   GET /api/walk?from=역출구&to=공연장&mode=…[&via=ours] : 방문 계획 지도의 역 출구 → 공연장 길(WALK_PTS·WALK_VENUES 목록 안에서만).
   via=ours는 우리 계단 없는 길의 점(WALK_VIA)을 경유지로 넣어요(교통약자 모드 검증).
   GET /api/walk?lots=코드1,코드2,코드3 : 근처 주차장 표의 도보 시간을 한 번에(최대 3곳). 카카오는 한 번에 길 하나라서
   '주차장1 → DOME → 주차장2 → DOME → 주차장3 → DOME'처럼 DOME을 경유지로 끼운 길 하나를 받고, 주차장 → DOME 구간(1·3·5번째)의 시간만 돌려줘요.
   GET /api/walk?org=opk,n2,e2&dir=in|out : 보행 구간 인원 추정(/walkflow)의 출발점(WALK_ORG, 최대 3곳) ↔ KSPO DOME 길을 한 번에. 위와 같이 DOME을 경유지로 끼우고
   출발점 ↔ DOME 구간(1·3·5번째)의 거리·시간·길 좌표를 돌려줘요.
   카카오 정책상 결과를 저장하지 않아요: 응답은 CDN에도 남기지 않아요(no-store). 키는 응답에 넣지 않아요.
   올타임 본 사이트와 이 프로젝트의 미리보기 주소에서만 브라우저로 부를 수 있어요(CORS). */
import { DOME, WALK_LOTS, WALK_PTS, WALK_VENUES, WALK_VIA, WALK_ORG, MODES, kakaoWalk, kakaoLink } from './_walk.js';

const ORIGIN_OK = o => /^https:\/\/olltime(-[a-z0-9-]+-sk8292s-projects)?\.vercel\.app$/.test(o || '');
const reason = e => {
  const m = String(e && (e.name === 'TimeoutError' ? '시간 초과' : e.message) || e);
  return m === '오늘 사용량을 다 씀' || m === '형식이 다른 응답' || m === '시간 초과' || /^서버 응답 \d+$/.test(m) ? m : '연결 실패';
};

/* 근처 주차장 여러 곳 → KSPO DOME 도보 시간(분)을 카카오 한 번 부르기로 */
async function many(q, res, pt) {
  const codes = [...new Set(String(q.lots).split(',').map(c => c.trim()).filter(Boolean))];
  if (!codes.length || codes.length > 3 || codes.some(c => !WALK_LOTS[c])) return res.status(400).json({ ok: false, note: '목록에 없는 주차장이거나 3곳 넘음' });
  const key = process.env.KAKAO_REST_KEY;
  if (!key) return res.status(503).json({ ok: false, note: '카카오 키가 아직 설정되지 않았어요' });
  const L = codes.map(c => pt(WALK_LOTS[c])), via = [];
  L.slice(1).forEach(l => via.push([DOME.lat, DOME.lon], [l.lat, l.lon]));
  try {
    const w = await kakaoWalk(key, L[0], DOME, 'broad', 8000, via.length ? via : null);
    if (!w.ok) return res.status(502).json({ ok: false, note: w.note });
    if (!w.legs || w.legs.length !== codes.length * 2 - 1) return res.status(502).json({ ok: false, note: '구간 수가 다름' });
    const lots = codes.map((code, k) => { const g = w.legs[k * 2]; return { code, m: g.m, min: Math.ceil(g.s / 60) }; });
    return res.status(200).json({ ok: true, lots, at: new Date().toISOString(), source: '카카오맵 도보 경로 조회' });
  } catch (e) {
    return res.status(502).json({ ok: false, note: reason(e) });
  }
}

/* 보행 구간 출발점 여러 곳 ↔ KSPO DOME 길(좌표 포함)을 카카오 한 번 부르기로 */
async function orgs(q, res, pt) {
  const codes = [...new Set(String(q.org).split(',').map(c => c.trim()).filter(Boolean))];
  if (!codes.length || codes.length > 3 || codes.some(c => !WALK_ORG[c])) return res.status(400).json({ ok: false, note: '목록에 없는 출발점이거나 3곳 넘음' });
  const key = process.env.KAKAO_REST_KEY;
  if (!key) return res.status(503).json({ ok: false, note: '카카오 키가 아직 설정되지 않았어요' });
  const O = codes.map(c => pt(WALK_ORG[c])), V = pt(WALK_VENUES.dome), out = q.dir === 'out', via = [], P = a => [a.lat, a.lon];
  let from, to;
  if (!out) { from = O[0]; to = V; O.slice(1).forEach(o => via.push(P(V), P(o))); }
  else { from = V; to = O[O.length - 1]; O.slice(0, -1).forEach(o => via.push(P(o), P(V))); }
  try {
    const w = await kakaoWalk(key, from, to, 'broad', 8000, via.length ? via : null, { legPaths: true });
    if (!w.ok) return res.status(502).json({ ok: false, note: w.note });
    if (!w.legs || w.legs.length !== codes.length * 2 - 1) return res.status(502).json({ ok: false, note: '구간 수가 다름' });
    const routes = codes.map((code, k) => { const g = w.legs[k * 2]; return { code, name: WALK_ORG[code][0], m: g.m, min: Math.ceil(g.s / 60), path: g.path || [] }; });
    return res.status(200).json({ ok: true, dir: out ? 'out' : 'in', routes, at: new Date().toISOString(), source: '카카오맵 도보 경로 조회' });
  } catch (e) {
    return res.status(502).json({ ok: false, note: reason(e) });
  }
}

export default async function handler(req, res) {
  const q = req.query || {};
  const origin = (req.headers || {}).origin;
  if (ORIGIN_OK(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Cache-Control', 'no-store');
  const mode = MODES[q.mode] ? q.mode : 'broad';
  const pt = a => ({ name: a[0], lat: a[1], lon: a[2] });
  if (q.lots) return many(q, res, pt);
  if (q.org) return orgs(q, res, pt);
  let p, end, via = null;
  if (q.from || q.to) {
    const a = WALK_PTS[String(q.from || '')], b = WALK_VENUES[String(q.to || '')];
    if (!a || !b) return res.status(400).json({ ok: false, note: '목록에 없는 출발지·도착지' });
    p = pt(a); end = pt(b);
    if (q.via === 'ours') { via = WALK_VIA[`${q.from}|${q.to}`]; if (!via) return res.status(400).json({ ok: false, note: '경유지가 없는 길' }); }
  } else {
    const lot = WALK_LOTS[String(q.lot || '')];
    if (!lot) return res.status(400).json({ ok: false, note: '목록에 없는 주차장' });
    p = pt(lot); end = DOME;
  }
  const [from, to] = q.dir === 'out' ? [end, p] : [p, end];
  if (via && q.dir === 'out') via = [...via].reverse();
  const link = kakaoLink(from, to);
  const key = process.env.KAKAO_REST_KEY;
  if (!key) return res.status(503).json({ ok: false, link, note: '카카오 키가 아직 설정되지 않았어요' });
  try {
    const w = await kakaoWalk(key, from, to, mode, 7000, via);
    return res.status(w.ok ? 200 : 502).json({ ...w, mode, dir: q.dir === 'out' ? 'out' : 'in', ...(via ? { via: 'ours' } : {}), link: w.landing || link,
      at: new Date().toISOString(), source: '카카오맵 도보 경로 조회' });
  } catch (e) {
    return res.status(502).json({ ok: false, link, note: reason(e) });
  }
}

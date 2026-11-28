/* GET /api/walk (= /api/parking?view=walk&lot=주차장코드&mode=broad|shortest|accessible&dir=in|out)
   근처 주차장 → KSPO DOME(in) 또는 KSPO DOME → 주차장(out) 도보 경로. 카카오맵 「도보 경로 조회」를 그때그때 불러요.
   카카오 정책상 결과를 저장하지 않아요: 응답은 CDN에도 남기지 않아요(no-store). 키는 응답에 넣지 않아요. */
import { DOME, WALK_LOTS, MODES, kakaoWalk, kakaoLink } from './_walk.js';
import { why } from './_nearby.js';

export default async function handler(req, res) {
  const q = req.query || {};
  res.setHeader('Cache-Control', 'no-store');
  const lot = WALK_LOTS[String(q.lot || '')];
  if (!lot) return res.status(400).json({ ok: false, note: '목록에 없는 주차장' });
  const mode = MODES[q.mode] ? q.mode : 'broad';
  const p = { name: lot[0], lat: lot[1], lon: lot[2] };
  const [from, to] = q.dir === 'out' ? [DOME, p] : [p, DOME];
  const link = kakaoLink(from, to);
  const key = process.env.KAKAO_REST_KEY;
  if (!key) return res.status(503).json({ ok: false, link, note: '카카오 키가 아직 설정되지 않았어요' });
  try {
    const w = await kakaoWalk(key, from, to, mode);
    return res.status(w.ok ? 200 : 502).json({ ...w, mode, dir: q.dir === 'out' ? 'out' : 'in', link: w.landing || link,
      at: new Date().toISOString(), source: '카카오맵 도보 경로 조회' });
  } catch (e) {
    const note = e && e.message === '오늘 사용량을 다 씀' ? e.message : why(e);
    return res.status(502).json({ ok: false, link, note });
  }
}

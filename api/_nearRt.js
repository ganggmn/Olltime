/* GET /api/nearrt (= /api/parking?view=nearrt): 근처 주차장 칸(/nearpark)의 실시간 빈자리.
   출처: 서울 열린데이터광장 「서울시 시영주차장 실시간 주차대수 정보」(GetParkingInfo), 서울시 키(SEOUL_KEY)로 불러요.
   아래 목록(근처 주차장 칸에 나오는 17곳)의 주차장 코드(PKLT_CD)와 같은 줄만, 실시간 값이 있는 것(PRK_STTS_YN = 1)만 써요.
   목록에 있어도 서울시가 실시간을 주지 않는 곳은 '실시간 무'예요. 응답은 5분 동안 CDN에 저장해요. 키는 응답에 넣지 않아요. */
import { seoulLots, why } from './_nearby.js';

export const NEAR_RT = {
  '3242835': '한성백제박물관 주차장', '3188875': '호원아트홀 주차장', '3243206': '올림픽공원 남3문 주차장', '3243546': '올림픽파크 센트레빌 주차장',
  '3246205': '서울송파 올림픽공원 회관 외 주차장', '3075613': '강동구의회 주차장', '995468': '씨네월드', '2941582': '파크프라자 주차장',
  '668651': '강동구청 주차장', '3240180': '송파구 방이동 44-3', '173749': '방이동 공영주차장', '173874': '안말 주차장',
  '3084711': '삼원빌딩', '3222236': '사보이시티 민영주차장', '3235826': '도원빌딩 주차장', '3214558': '잠실대명밸리온', '3228568': '웅산빌딩 주차장'
};

const int = v => { const n = Number.parseInt(String(v ?? '').replace(/,/g, ''), 10); return Number.isFinite(n) ? n : null; };

/* GetParkingInfo 응답 여러 개 → { lots: { 코드: { cap, cur, free, at } }, listed: [서울시 목록에는 있지만 실시간이 없는 코드] } */
export function parseNearRt(responses) {
  const lots = {}, listed = new Set();
  for (const d of responses) {
    const body = d && d.GetParkingInfo;
    for (const r of (body && Array.isArray(body.row) ? body.row : [])) {
      const code = String(r.PKLT_CD || '').trim();
      if (!NEAR_RT[code] || lots[code]) continue;
      listed.add(code);
      if (String(r.PRK_STTS_YN) !== '1') continue;
      const cap = int(r.TPKCT), cur = int(r.NOW_PRK_VHCL_CNT);
      if (!cap || cap <= 0 || cur == null) continue;
      lots[code] = { cap, cur, free: Math.max(cap - cur, 0), at: String(r.NOW_PRK_VHCL_UPDT_TM || '').slice(0, 16) || null };
    }
  }
  return { lots, listed: [...listed].filter(c => !lots[c]) };
}
/* 임시 확인용: 이름에 이 말이 들어간 줄(코드 맞추기) */
export function peek(responses) {
  const out = [];
  for (const d of responses) for (const r of ((d && d.GetParkingInfo && d.GetParkingInfo.row) || []))
    if (/안말|방이|강동구청|한성백제|올림픽|성내|천호|둔촌|오금/.test(String(r.PKLT_NM || ''))) out.push([r.PKLT_CD, r.PKLT_NM, r.ADDR, r.PRK_STTS_YN, r.TPKCT, r.NOW_PRK_VHCL_CNT, r.PKLT_TYPE || r.PRK_TYPE_NM || '']);
  return { n: responses.map(d => (d && d.GetParkingInfo && d.GetParkingInfo.list_total_count) || 0), rows: out.slice(0, 80) };
}

export default async function handler(req, res) {
  const key = process.env.SEOUL_KEY;
  if (!key) { res.setHeader('Cache-Control', 'no-store'); return res.status(503).json({ ok: false, note: '서울시 키가 아직 설정되지 않았어요' }); }
  try {
    const raw = await seoulLots(key, 9000, 1000);
    const r = parseNearRt(raw);
    if ((req.query || {}).peek === '1') return res.status(200).json(peek(raw));
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ ok: true, at: new Date().toISOString(), ...r, source: '서울 열린데이터광장 서울시 시영주차장 실시간 주차대수 정보(GetParkingInfo)' });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ ok: false, note: why(e) });
  }
}

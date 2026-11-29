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
/* 임시 확인: 한국교통안전공단 주차정보 제공 API(공공데이터포털 15099883)를 우리 키로 부를 수 있는지, 응답 모양 */
async function probeTs(res) {
  const k = process.env.DATA_GO_KR_KEY; if (!k) return res.status(200).json({ key: false });
  const kp = /%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k), out = {};
  for (const op of ['PrkSttusInfo_v1', 'PrkOprInfo_v1', 'PrkRealtimeInfo_v1']) {
    try { const r = await fetch(`https://apis.data.go.kr/B553881/Parking_v1/${op}?serviceKey=${kp}&pageNo=1&numOfRows=3&format=2`, { signal: AbortSignal.timeout(8000) }); const t = await r.text(); out[op] = { status: r.status, body: t.split(k).join('').split(kp).join('').slice(0, 900) }; }
    catch (e) { out[op] = { err: String(e && e.name) }; }
  }
  return res.status(200).json(out);
}

async function probeMap(res) {
  const k = process.env.DATA_GO_KR_KEY; const kp = /%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k);
  const get = async (op, p, n = 1000) => { const r = await fetch(`https://apis.data.go.kr/B553881/Parking_v1/${op}?serviceKey=${kp}&pageNo=${p}&numOfRows=${n}&format=2`, { signal: AbortSignal.timeout(20000) }); return r.json(); };
  const first = await get('PrkSttusInfo_v1', 1); const tot = +first.totalCount || 0, pages = Math.ceil(tot / 1000);
  const all = [...(first.PrkSttusInfo || [])];
  const rest = await Promise.allSettled(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => get('PrkSttusInfo_v1', i + 2)));
  let fail = 0; for (const x of rest) if (x.status === 'fulfilled') all.push(...(x.value.PrkSttusInfo || [])); else fail++;
  const near = all.filter(r => /송파|강동/.test(r.prk_plce_adres_sigungu || '') && Math.hypot((+r.prk_plce_entrc_la - 37.51916) * 111, (+r.prk_plce_entrc_lo - 127.127514) * 88.2) < 1.8)
    .map(r => [r.prk_center_id, r.prk_plce_nm, r.prk_plce_adres, +r.prk_plce_entrc_la, +r.prk_plce_entrc_lo, r.prk_cmprt_co, r.prk_manage_agent_nm]);
  const r1 = await get('PrkRealtimeInfo_v1', 1); const rt = +r1.totalCount || 0, rp = Math.ceil(rt / 1000), R = [...(r1.PrkRealtimeInfo || [])];
  const rr = await Promise.allSettled(Array.from({ length: Math.max(0, rp - 1) }, (_, i) => get('PrkRealtimeInfo_v1', i + 2)));
  for (const x of rr) if (x.status === 'fulfilled') R.push(...(x.value.PrkRealtimeInfo || [])); else fail++;
  const RM = new Map(R.map(r => [r.prk_center_id, [r.pkfc_ParkingLots_total, r.pkfc_Available_ParkingLots_total]]));
  return res.status(200).json({ tot, pages, rt, fail, rtKeys: R[0] ? Object.keys(R[0]) : [], near: near.map(n => [...n, RM.get(n[0]) || null]) });
}

export default async function handler(req, res) {
  if ((req.query || {}).probe === 'ts') { res.setHeader('Cache-Control', 'no-store'); return probeTs(res); }
  if ((req.query || {}).probe === 'map') { res.setHeader('Cache-Control', 'no-store'); return probeMap(res); }
  const key = process.env.SEOUL_KEY;
  if (!key) { res.setHeader('Cache-Control', 'no-store'); return res.status(503).json({ ok: false, note: '서울시 키가 아직 설정되지 않았어요' }); }
  try {
    const r = parseNearRt(await seoulLots(key, 9000, 1000));
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ ok: true, at: new Date().toISOString(), ...r, source: '서울 열린데이터광장 서울시 시영주차장 실시간 주차대수 정보(GetParkingInfo)' });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ ok: false, note: why(e) });
  }
}

/* GET /api/parking: 올림픽공원 동2·남2·북2문 주차장에 지금 있는 차 대수.
   한국체육산업개발이 누리집에 공개한 공용 키를 써요. 10분 동안 CDN에 저장해요.
   Vercel 무료 요금제는 서버 함수가 12개까지라, 주차와 이어진 두 기능을 이 함수에 같이 둬요(vercel.json에서 주소를 이어 줌).
     /api/nearby  = /api/parking?view=nearby  근처 공영주차장 빈자리(_nearbyApi.js)
     /api/agency  = /api/parking?view=agency  기관 데이터만으로 도는 대체 모드(_agency.js)
     /api/walk    = /api/parking?view=walk    근처 주차장 ↔ KSPO DOME 도보 경로(카카오맵 도보 경로 조회, _walkApi.js)
     /api/nearrt  = /api/parking?view=nearrt  근처 주차장 칸 17곳의 실시간 빈자리(서울시 GetParkingInfo, _nearRt.js) */
import nearby from './_nearbyApi.js';
import agency from './_agency.js';
import walk from './_walkApi.js';
import nearrt from './_nearRt.js';
const URL = 'https://www.ksponco.or.kr/online/main/parkingorsApi.do?apiKey=PARKING21803504';

export default async function handler(req, res) {
  const view = (req.query || {}).view;
  if (view === 'nearby') return nearby(req, res);
  if (view === 'agency') return agency(req, res);
  if (view === 'walk') return walk(req, res);
  if (view === 'nearrt') return nearrt(req, res);
  try {
    const r = await fetch(URL, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    let body = await r.json();
    if (Array.isArray(body)) body = body[0] || {};
    const code = String(body.code || body.resultCode || '0000');
    const sum = Number.parseInt(body.parking_sum, 10);
    if (code !== '0000' || !Number.isFinite(sum)) {
      res.setHeader('Cache-Control', 's-maxage=60');
      return res.status(200).json({ ok: false, code, note: code === '9999' ? '점검 중' : '값 없음' });
    }
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json({ ok: true, sum, at: new Date().toISOString() });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ ok: false, error: String(e && e.message || e) });
  }
}

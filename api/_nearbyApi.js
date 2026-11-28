/* GET /api/nearby (= /api/parking?view=nearby): 올림픽공원 주차장(동2·남2·북2문)에 지금 있는 차 대수 + 근처 공영주차장의 빈자리.
   공원 주차장이 몇 대일 때 '만차 안내'를 띄울지는 이 함수가 정하지 않아요(화면·운영자가 정함).
   응답은 5분 동안 CDN에 저장해요. 서울시 키는 응답과 오류 문구 어디에도 넣지 않아요. */
import { parseNearby, kspoParking, seoulLots, why } from './_nearby.js';

export default async function handler(req, res) {
  const key = process.env.SEOUL_KEY;
  if (!key) { res.setHeader('Cache-Control', 'no-store'); return res.status(503).json({ ok: false, note: '서울시 키가 아직 설정되지 않았어요' }); }
  const [p, s] = await Promise.allSettled([kspoParking(), seoulLots(key)]);
  if (p.status !== 'fulfilled' && s.status !== 'fulfilled') {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ ok: false, park: { err: why(p.reason) }, nearby: { err: why(s.reason) } });
  }
  const near = s.status === 'fulfilled' ? parseNearby(s.value) : null;
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  return res.status(200).json({
    ok: true, at: new Date().toISOString(),
    park: p.status === 'fulfilled' ? { sum: p.value, source: '한국체육산업개발 올림픽공원 실시간 주차현황(공공데이터포털 15168686)' } : { sum: null, err: why(p.reason) },
    nearby: near ? { lots: near.lots, source: '서울 열린데이터광장 서울시 시영주차장 실시간 주차대수 정보(GetParkingInfo)' } : { lots: [], err: why(s.reason) }
  });
}

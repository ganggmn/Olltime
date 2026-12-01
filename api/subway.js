/* GET /api/subway: 올림픽공원역에 들어오는 다음 열차 (서울시 지하철 실시간 도착정보).
   서울시 실시간 지하철 키는 서버에만 있어요(환경변수 SEOUL_SUBWAY_KEY).
   응답은 30초 동안 CDN에 저장해요(서울시 호출 한도가 풀려서 2분에서 줄임).
   9호선은 '올림픽공원', 5호선은 '올림픽공원(한국체대)'로 따로 잡혀서 두 이름을 함께 물어요.
   화면에서는 서울시가 정보를 만든 시각부터 지난 시간을 빼고, 이미 지나간 열차는 지워요. */
import { STATIONS, ask } from './_subway.js';
import { elevators } from './_elv.js';
import { krElevators } from './_elvkr.js';
import { doors } from './_door.js';
import { stnNames } from './_stnames.js';

/* GET /api/subway?t=elv&s=강남,올림픽공원 : 그 역들의 엘리베이터·휠체어리프트 가동 상태(서울교통공사, 서울 열린데이터광장).
   Vercel 무료 요금제의 함수 12개 한도 때문에 새 함수 대신 여기에 붙였어요. 키는 SEOUL_KEY, 5분 동안 CDN에 저장해요. */
async function elv(req, res) {
  const key = process.env.SEOUL_KEY;
  const names = String(req.query?.s || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8);
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(200).json({ ok: false, note: '키 없음' }); }
  if (!names.length) return res.status(400).json({ ok: false, note: '역 이름(s)이 없어요' });
  try {
    const list = await elevators(key, names);
    list.push(...await krElevators(process.env.DATA_GO_KR_KEY, names).catch(() => []));
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=300');
    return res.status(200).json({ ok: true, fetchedAt: new Date().toISOString(), list });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(502).json({ ok: false, error: String(e && e.message || e).split(key).join('***') });
  }
}

/* GET /api/subway?t=door&s=올림픽공원 : 내리는 역에서 엘리베이터와 가까운 문(서울교통공사 빠른하차정보). 하루 동안 CDN에 저장해요. */
async function door(req, res) {
  const key = process.env.DATA_GO_KR_KEY;
  const names = String(req.query?.s || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8);
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(200).json({ ok: false, note: '키 없음' }); }
  if (!names.length) return res.status(400).json({ ok: false, note: '역 이름(s)이 없어요' });
  const hide = (t) => String(t).split(key).join('***').split(encodeURIComponent(key)).join('***');
  try {
    const list = await doors(key, names);
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=3600');
    return res.status(200).json({ ok: true, fetchedAt: new Date().toISOString(), list });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(502).json({ ok: false, error: hide(e && e.message || e) });
  }
}

/* GET /api/subway?t=names : 지하철역 이름의 영어·중국어·일본어 표기(서울교통공사 노선별 지하철역 정보, OA-15442).
   화면을 다른 언어로 볼 때 써요. 키는 SEOUL_KEY, 일주일 동안 CDN에 저장해요. */
async function names(req, res) {
  const key = process.env.SEOUL_KEY;
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(200).json({ ok: false, note: '키 없음' }); }
  try {
    const n = await stnNames(key);
    res.setHeader('Cache-Control', 's-maxage=604800, stale-while-revalidate=86400');
    return res.status(200).json({ ok: true, fetchedAt: new Date().toISOString(), source: '서울교통공사 노선별 지하철역 정보(서울 열린데이터광장 OA-15442)', names: n });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(502).json({ ok: false, error: String(e && e.message || e).split(key).join('***') });
  }
}

export default async function handler(req, res) {
  if (req.query?.t === 'names') return names(req, res);
  if (req.query?.t === 'elv') return elv(req, res);
  if (req.query?.t === 'door') return door(req, res);
  const key = process.env.SEOUL_SUBWAY_KEY;
  if (!key) {
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(200).json({ ok: false, note: '키 없음' });
  }
  const got = await Promise.allSettled(STATIONS.map((q) => ask(key, q)));
  const ok = got.filter((g) => g.status === 'fulfilled');
  if (!ok.length) {
    const why = got.map((g) => String(g.reason && g.reason.message || g.reason).split(key).join('***'));
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(502).json({ ok: false, error: why.join(' / ') });
  }
  const seen = new Set();
  const list = [];
  for (const g of ok) {
    for (const t of g.value) {
      const k = `${t.id}-${t.no}-${t.updn}`;
      if (seen.has(k)) continue;
      seen.add(k);
      list.push(t);
    }
  }
  const asked = STATIONS.map((q, i) => ({ q, n: got[i].status === 'fulfilled' ? got[i].value.length : -1 }));
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30');
  return res.status(200).json({ ok: true, fetchedAt: new Date().toISOString(), asked, list });
}

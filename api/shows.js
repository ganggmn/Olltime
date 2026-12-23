/* 공연 일정: 올림픽공원 누리집 '일정안내'를 한 시간에 한 번 읽어 날짜별 시작 시각으로 풀어 줘요.
   이 일정안내는 공공데이터포털에 한국체육산업개발이 개방한 「한국체육산업개발주식회사_올림픽공원 대관정보」(15015212, 오픈API·LINK형)가
   가리키는 원본이에요.
   GET /api/shows            오늘이 든 달부터 석 달(큰 공연장 세 곳)
   GET /api/shows?from=2026-11-01&months=2
   GET /api/shows?all=1      작은 공연장까지 모두 + 날짜별로 겹치는 행사(overlap)
   GET /api/shows?view=hol   공휴일(공공데이터포털 「한국천문연구원_특일 정보」 getRestDeInfo, 이번 달부터 넉 달). 서버 함수 수(12개) 때문에 여기에 둬요.
   GET /api/shows?view=wx    날씨 예보(공공데이터포털 「기상청_단기예보 조회서비스」 getVilageFcst, 올림픽공원 격자 62·126, 오늘부터 닷새). 방문 계획 공연 날 날씨에 써요.
   GET /api/shows?view=lost  분실물(올림픽공원 누리집 유실물센터 게시판, 공공데이터포털 15038496 LINK형 원본). 최근 4개월, 1시간마다 새로 받아요.
   GET /api/shows?view=fest  야외 행사(88잔디마당)와 누리집에 시작 시각이 없는 공연을 KOPIS 공연상세에서 채운 목록(_fest.js). 6시간마다 새로 받아요.
   GET /api/shows?view=perf  문화공공데이터광장 공연정보(API_CCA_144)와 대조: 같은 번호 수, 공연 시간 채울 회차(fill), 누리집에 없는 공연(onlyPerf)
   못 읽은 공연은 skipped에, 못 받은 달은 failed에 이유와 함께 남겨요. 한 달도 못 받으면 502. */
import { fetchShows, monthsFrom, overlapByDay } from './_shows.js';
import { SOURCE } from './_showsSource.js';
import { fetchPerf, crossCheck, PERF_SOURCE } from './_perf.js';
import { fetchLost, LOST_SOURCE } from './_lost.js';
import { fetchFest, FEST_SOURCE } from './_fest.js';
const lastDay = ym => { const y = +ym.slice(0, 4), m = +ym.slice(4, 6); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
async function perfView(req, res, today) {
  const key = process.env.KCISA_KEY_PERF;
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(503).json({ ok: false, note: '공연정보 키가 아직 연결되지 않았어요' }); }
  const hide = t => String(t).split(key).join('***').split(encodeURIComponent(key)).join('***');
  /* 문화공공데이터광장이 서버(서울 리전)에서 8초를 넘기는 때가 있어 25초까지 기다려요(이 함수 최대 30초, vercel.json) */
  const [p, s] = await Promise.allSettled([fetchPerf(key, 25000), fetchShows(monthsFrom(today, 3), 7000)]);
  if (p.status !== 'fulfilled') { res.setHeader('Cache-Control', 's-maxage=120'); const e = p.reason; return res.status(502).json({ ok: false, note: '공연정보를 받아 오지 못했어요', why: e && e.name === 'TimeoutError' ? '응답 시간 초과' : hide(e && e.message || '연결 실패').slice(0, 60) }); }
  if (s.status !== 'fulfilled' || !s.value.months.length) { res.setHeader('Cache-Control', 's-maxage=120'); return res.status(502).json({ ok: false, note: '누리집 일정을 받아 오지 못했어요' }); }
  const until = lastDay(s.value.months[s.value.months.length - 1]);
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  return res.status(200).json({ ok: true, source: PERF_SOURCE, site_source: SOURCE, read_at: new Date().toISOString(), until, ...crossCheck(s.value.list, p.value, today, until) });
}
/* 공휴일: 공공데이터포털 「한국천문연구원_특일 정보」(getRestDeInfo). 키는 서버에만 있어요(DATA_GO_KR_KEY). 하루 한 번만 새로 받아요. */
const HOL_SOURCE = '공공데이터포털 한국천문연구원_특일 정보(getRestDeInfo)';
const keyParam = k => (/%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k));
export const holItems = t => {
  try { const j = JSON.parse(t), it = j && j.response && j.response.body && j.response.body.items; const a = it && it.item ? (Array.isArray(it.item) ? it.item : [it.item]) : []; return a; }
  catch { return [...String(t).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => Object.fromEntries([...m[1].matchAll(/<([A-Za-z]+)>([^<]*)<\/\1>/g)].map(x => [x[1], x[2]]))); }
};
export const holList = items => items.filter(x => String(x.isHoliday || '') === 'Y' && /^\d{8}$/.test(String(x.locdate)))
  .map(x => { const d = String(x.locdate); return { d: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, n: String(x.dateName || '') }; });
async function holView(req, res, today) {
  const key = process.env.DATA_GO_KR_KEY;
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(503).json({ ok: false, note: '공공데이터포털 키가 아직 연결되지 않았어요' }); }
  const yms = monthsFrom(today, 4);
  const got = await Promise.allSettled(yms.map(async ym => {
    const u = `https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo?serviceKey=${keyParam(key)}&solYear=${ym.slice(0, 4)}&solMonth=${ym.slice(4, 6)}&numOfRows=50&_type=json`;
    const r = await fetch(u, { signal: AbortSignal.timeout(6000) }); const t = await r.text();
    if (!r.ok || /SERVICE_KEY|SERVICE ERROR|<returnAuthMsg>/.test(t)) throw new Error('응답 ' + r.status);
    return holList(holItems(t));
  }));
  const ok = got.filter(g => g.status === 'fulfilled');
  if (!ok.length) { res.setHeader('Cache-Control', 's-maxage=600'); return res.status(502).json({ ok: false, note: '특일 정보를 받아 오지 못했어요', months: yms }); }
  const list = ok.flatMap(g => g.value).sort((a, b) => a.d < b.d ? -1 : 1);
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=172800');
  return res.status(200).json({ ok: true, source: HOL_SOURCE, read_at: new Date().toISOString(), months: yms.filter((_, i) => got[i].status === 'fulfilled'), list });
}
/* 날씨 예보: 공공데이터포털 「기상청_단기예보 조회서비스」(getVilageFcst). 올림픽공원(방이동·KSPO DOME·올림픽공원역)은 모두 격자 62·126이에요.
   하루 여덟 번(02·05·08·11·14·17·20·23시) 발표하고 10분쯤 뒤에 받을 수 있어서, 지금 받을 수 있는 가장 최근 발표를 써요. 30분마다 새로 받아요. */
const WX_SOURCE = '공공데이터포털 기상청_단기예보 조회서비스(getVilageFcst) · 격자 62,126';
export const WX_GRID = { nx: 62, ny: 126 };
export const wxBase = ms => { const k = new Date(ms + 9 * 36e5), m = k.getUTCHours() * 60 + k.getUTCMinutes(), hs = [2, 5, 8, 11, 14, 17, 20, 23].filter(h => m >= h * 60 + 10);
  const d = hs.length ? k : new Date(k.getTime() - 864e5), h = hs.length ? hs[hs.length - 1] : 23;
  return { date: d.toISOString().slice(0, 10).replace(/-/g, ''), time: String(h).padStart(2, '0') + '00' }; };
const PTY = { 0: '없음', 1: '비', 2: '비/눈', 3: '눈', 4: '소나기' };
export const wxItems = t => { const j = JSON.parse(t), b = j && j.response && j.response.body, it = b && b.items && b.items.item; return { total: b ? +b.totalCount || 0 : 0, items: it ? (Array.isArray(it) ? it : [it]) : [] }; };
export const wxList = items => { const by = new Map();
  for (const x of items) { const at = String(x.fcstDate || '') + String(x.fcstTime || ''); if (!/^\d{12}$/.test(at)) continue; const o = by.get(at) || {}; if (x.category === 'TMP') o.t = +x.fcstValue; else if (x.category === 'PTY') o.p = PTY[+x.fcstValue] ?? '없음'; by.set(at, o); }
  return [...by].filter(([, o]) => Number.isFinite(o.t)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([at, o]) => [at, o.t, o.p || '없음']); };
async function wxView(req, res) {
  const key = process.env.DATA_GO_KR_KEY;
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(503).json({ ok: false, note: '공공데이터포털 키가 아직 연결되지 않았어요' }); }
  const B = wxBase(Date.now()), N = 1000;
  const page = async n => { const u = `https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst?serviceKey=${keyParam(key)}&pageNo=${n}&numOfRows=${N}&dataType=JSON&base_date=${B.date}&base_time=${B.time}&nx=${WX_GRID.nx}&ny=${WX_GRID.ny}`;
    const r = await fetch(u, { signal: AbortSignal.timeout(7000) }), t = await r.text();
    if (!r.ok || /SERVICE_KEY|SERVICE ERROR|<returnAuthMsg>/.test(t)) throw new Error('응답 ' + r.status + (/SERVICE_KEY_IS_NOT_REGISTERED/.test(t) ? ' · 이 키로 단기예보 활용신청이 안 돼 있어요' : ''));
    return wxItems(t); };
  try {
    const p1 = await page(1), more = Math.min(3, Math.ceil(p1.total / N)) - 1;
    const rest = more > 0 ? await Promise.all(Array.from({ length: more }, (_, i) => page(i + 2))) : [];
    const list = wxList([p1, ...rest].flatMap(p => p.items));
    if (!list.length) throw new Error('예보가 비어 있어요');
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json({ ok: true, source: WX_SOURCE, base: B.date + B.time, read_at: new Date().toISOString(), list });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(502).json({ ok: false, note: '기상청 예보를 받아 오지 못했어요', why: e && e.name === 'TimeoutError' ? '응답 시간 초과' : String(e && e.message || e).split(key).join('***') });
  }
}
/* 분실물: 누리집 유실물센터 게시판(최근 4개월). 못 받으면 502, 화면은 넣어 둔 목록을 그대로 써요 */
async function lostView(req, res, today) {
  try {
    const r = await fetchLost(today);
    if (!r.list.length) throw new Error('값이 비어 있음');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ ok: true, source: LOST_SOURCE, read_at: new Date().toISOString(), posts: r.pages, failed: r.failed, list: r.list });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(502).json({ ok: false, note: '유실물 게시판을 받아 오지 못했어요', why: e && e.name === 'TimeoutError' ? '응답 시간 초과' : String(e && e.message || e).slice(0, 80) });
  }
}
/* 야외 행사와 비어 있는 시작 시각: 누리집 일정과 KOPIS를 맞춰 봐요. 못 받으면 502, 화면은 누리집 일정만 써요 */
async function festView(req, res, from, n) {
  const key = process.env.KOPIS_KEY;
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(503).json({ ok: false, note: 'KOPIS 키가 아직 연결되지 않았어요' }); }
  try {
    const site = await fetchShows(monthsFrom(from, n), 7000, { all: true });
    if (!site.months.length) throw new Error('누리집 일정을 받아 오지 못했어요');
    const r = await fetchFest(key, site, from, n);
    /* 못 받은 상세가 있으면 10분 뒤에 다시 */
    res.setHeader('Cache-Control', r.failed.length || r.months.length < n ? 'public, s-maxage=600, stale-while-revalidate=86400' : 'public, s-maxage=21600, stale-while-revalidate=604800');
    return res.status(200).json({ ok: true, source: FEST_SOURCE, site_source: SOURCE, read_at: new Date().toISOString(), ...r });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=120');
    return res.status(502).json({ ok: false, note: '야외 행사를 받아 오지 못했어요', why: String(e && e.message || e).split(key).join('***').slice(0, 80) });
  }
}
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const q = req.query || {}, today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  if (q.view === 'perf') return perfView(req, res, today);
  if (q.view === 'hol') return holView(req, res, today);
  if (q.view === 'wx') return wxView(req, res);
  if (q.view === 'lost') return lostView(req, res, today);
  const from = /^\d{4}-\d{2}-\d{2}$/.test(q.from || '') ? q.from : today, n = Math.max(1, Math.min(4, parseInt(q.months, 10) || 3));
  if (q.view === 'fest') return festView(req, res, from, Math.min(3, n));
  const all = q.all === '1';
  const out = await fetchShows(monthsFrom(from, n), 7000, { all });
  if (!out.months.length) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ ok: false, error: '공연 일정을 받아 오지 못했어요', failed: out.failed }); }
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  const body = { ok: true, source: SOURCE, read_at: new Date().toISOString(), months: out.months, failed: out.failed, list: out.list, skipped: out.skipped };
  if (all) body.overlap = overlapByDay(out.list);
  return res.status(200).json(body);
}

/* 공연정보: 문화공공데이터광장(한국문화정보원) 「공연정보(통합)」(API_CCA_144)에서 한국체육산업개발(주)이 올린 올림픽공원 공연만 받아요.
   누리집 일정안내와 같은 공연은 같은 번호예요(공연정보 LOCAL_ID B0445178 = 'B044' + 누리집 evtSeq 5178, URL에도 evtSeq=5178. 2026-11-14 받은 2,782건 모두 이 규칙).
   공연정보에는 시작 시각이 없고 기간·공연장·공연 시간(분)이 있어요. 그래서 시작 시각은 누리집 것을 쓰고,
   공연정보로는 ① 누리집에서 읽은 공연이 맞는지 번호로 대조하고 ② 누리집에 공연 시간이 없을 때 채우고 ③ 누리집에서 시각을 못 읽은 공연을 알려요.
   키는 서버에만 있어요(환경변수 KCISA_KEY_PERF). 응답과 오류 메시지에 키를 넣지 않아요. 최근 등록 순으로 와서 첫 쪽(100건)만 받아요. */
import { venueOf } from './_shows.js';
export const PERF_URL = 'https://api.kcisa.kr/openapi/API_CCA_144/request';
export const PERF_SOURCE = '문화공공데이터광장 「공연정보(통합)」(한국문화정보원, API_CCA_144) 중 한국체육산업개발(주) 등록분';
const nk = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [String(k).replace(/_/g, '').toUpperCase(), typeof v === 'string' ? v.trim() : v]));
const find = (o, key) => { if (!o || typeof o !== 'object') return undefined; for (const [k, v] of Object.entries(o)) if (k.toLowerCase() === key) return v; for (const v of Object.values(o)) { const r = find(v, key); if (r !== undefined) return r; } return undefined; };
/* "총 130분", "약 120분 (인터미션 20분)", "2시간 40분", "150" → 분. 못 읽으면 null */
export function minOf(t) {
  const s = String(t ?? '').replace(/\s+/g, ' ');
  let m = s.match(/(\d{1,2})\s*시간(?:\s*(\d{1,2})\s*분)?/); if (m) return +m[1] * 60 + +(m[2] || 0);
  m = s.match(/(\d{2,3})\s*분/); if (m) return +m[1];
  m = s.match(/^\D*(\d{2,3})\D*$/); return m ? +m[1] : null;
}
const ymd = s => (/^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null);
/* 응답(JSON) → 공연 목록. 한국체육산업개발(주)이 아닌 것, 번호·기간을 못 읽은 것은 뺌 */
export function parsePerf(j) {
  const code = find(j, 'resultcode'), auth = find(j, 'returnauthmsg');
  if (auth && !/NORMAL/.test(String(auth))) throw new Error('인증 오류');
  let items = find(j, 'items'); if (items && !Array.isArray(items)) items = items.item ?? items.ITEM ?? [];
  if (items && !Array.isArray(items)) items = [items];
  if (!items || !items.length) { if (code != null && !/^(0+|INFO-000|NORMAL_SERVICE|03|NODATA_ERROR)$/.test(String(code).trim())) throw new Error(`결과 코드 ${String(code).trim().slice(0, 20)}`); return []; }
  const out = [];
  for (const raw of items) {
    const it = nk(raw); if (!/체육산업개발/.test(it.CNTCINSTTNM || '')) continue;
    const seq = (String(it.URL || '').match(/[?&]evtSeq=(\d+)/) || String(it.LOCALID || '').match(/^B044(\d+)$/) || [])[1], per = String(it.PERIOD || it.EVENTPERIOD || '').match(/(\d{8})\D+(\d{8})/);
    if (!seq || !per) continue;
    const site = String(it.SPATIALCOVERAGE || it.EVENTSITE || '').trim();
    out.push({ seq: +seq, title: String(it.TITLE || '').trim(), venue: venueOf(site) || site || null, from: ymd(per[1]), to: ymd(per[2]), run: minOf(it.DURATION), at: it.COLLECTEDDATE || null });
  }
  return out;
}
export async function fetchPerf(key, ms = 8000, rows = 100) {
  const k = /%[0-9A-Fa-f]{2}/.test(key) ? key : encodeURIComponent(key);
  const u = `${PERF_URL}?serviceKey=${k}&numOfRows=${rows}&pageNo=1&keyword=${encodeURIComponent('한국체육산업개발(주)')}`;
  const r = await fetch(u, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`서버 응답 ${r.status}`);
  const text = (await r.text()).trim();
  if (!text.startsWith('{') && !text.startsWith('[')) throw new Error('형식이 다른 응답');
  return parsePerf(JSON.parse(text));
}
/* 누리집 목록(큰 공연장, 날짜별 회차) ↔ 공연정보(번호별 기간). today 이후 끝나고 until(누리집에서 읽은 마지막 날) 전에 시작하는 공연만 봐요.
   fill: 누리집에 공연 시간이 없는데 공연정보에 있는 회차(같은 번호) · onlyPerf: 큰 공연장인데 누리집 목록에 번호가 없는 공연 */
export function crossCheck(site, perf, today, until = '9999-12-31') {
  const P = new Map(perf.filter(p => p.to >= today).map(p => [p.seq, p])), seen = new Set(), fill = [];
  for (const s of site) { const p = P.get(s.seq); if (!p) continue; seen.add(s.seq); if (!(s.run > 0) && p.run > 0) fill.push({ d: s.d, t: s.t, venue: s.venue, run: p.run, seq: s.seq }); }
  const siteSeq = new Set(site.map(s => s.seq));
  const onlyPerf = [...P.values()].filter(p => !siteSeq.has(p.seq) && venueOf(p.venue || '') && p.from <= until).map(p => ({ seq: p.seq, title: p.title, venue: p.venue, from: p.from, to: p.to }));
  return { matched: seen.size, fill, onlyPerf, perfN: P.size };
}

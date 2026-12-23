/* 야외 행사와 시작 시각: 누리집 일정안내에 시작 시각이 비어 있거나 아예 없는 행사를 KOPIS(공연예술통합전산망) 공연상세에서 채워요.
   - 야외(공연장이 '일대' 또는 '88잔디마당')면 88잔디마당 행사로 돌려줘요. 서울재즈·그랜드민트·서울파크뮤직처럼 '일대'인 축제도 주 무대가 88잔디마당이에요.
   - 큰 공연장은 누리집에 이름은 있는데 시각을 못 읽은 공연만 채워요.
   시각이 KOPIS에도 없으면 t: null로 돌려주고, 화면이 작년 같은 축제의 시각(src/data/fest.json)을 써요.
   KOPIS 상세는 한 건씩 받아야 해서, 누리집 일정만으로 충분한 공연은 묻지 않고 한 번에 LIMIT건까지만 물어요. */
import { parse } from './kopis.js';
import { venueOf, shortOf, cleanName, monthsFrom } from './_shows.js';
export const FEST_SOURCE = '공연예술통합전산망(KOPIS) 공연목록·공연상세';
export const LAWN = '88잔디마당', LIMIT = 14;
const pad = n => String(n).padStart(2, '0'), iso = s => String(s || '').replace(/\./g, '-'), D8 = d => d.replace(/-/g, '');
const lastDay = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(4, 6), 0)).toISOString().slice(0, 10);
const nz = s => String(s || '').toLowerCase().replace(/제\s*\d+\s*회/g, '').replace(/\b20\d{2}(-\d{2})?\b/g, '').replace(/[^0-9a-z가-힣]/g, '');
/* 같은 행사인가: 한쪽 이름이 다른 쪽에 들어 있거나 앞 여덟 글자가 같으면 같은 행사로 봐요 */
export const sameName = (a, b) => { const x = nz(a), y = nz(b); if (x.length < 3 || y.length < 3) return false; return x.includes(y) || y.includes(x) || (x.length >= 8 && x.slice(0, 8) === y.slice(0, 8)); };
/* KOPIS 공연 시간 문장: '금요일(12:00), 토요일 ~ 일요일(11:00)' → 그 날짜의 가장 이른 시각 */
const W = '일월화수목금토';
export function guideTime(text, day) {
  const w = new Date(day + 'T12:00:00Z').getUTCDay();
  for (const m of String(text || '').matchAll(/([^,()]+)\(([\d:,\s]+)\)/g)) {
    const z = [...m[1].matchAll(/([월화수목금토일])요일/g)].map(x => W.indexOf(x[1])); if (!z.length) continue;
    const seq = []; if (/~/.test(m[1]) && z.length > 1) for (let i = z[0]; ; i = (i + 1) % 7) { seq.push(i); if (i === z[z.length - 1] || seq.length > 7) break; } else seq.push(...z);
    if (seq.includes(w)) { const t = m[2].split(',').map(x => x.trim()).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => pad(+x.split(':')[0]) + ':' + x.split(':')[1]).sort(); if (t.length) return t[0]; }
  }
  return null;
}
export const runMin = s => { const h = /(\d+)\s*시간/.exec(s || ''), m = /(\d+)\s*분/.exec(s || ''), v = (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); return v >= 30 && v <= 960 ? v : null; };
const daysOf = (a, b) => { const o = []; for (let t = Date.parse(a); t <= Date.parse(b) && o.length < 40; t += 864e5) o.push(new Date(t).toISOString().slice(0, 10)); return o; };
/* KOPIS 목록에서 상세를 물어볼 것만 고르기. site = 누리집 일정({list, skipped}) */
export function pickAsk(rows, site, from) {
  return rows.filter(r => { const a = iso(r.prfpdfrom), b = iso(r.prfpdto || r.prfpdfrom);
    if (!/^PF\d{4,9}$/.test(r.mt20id || '') || !/^\d{4}-\d{2}-\d{2}$/.test(a) || b < from || daysOf(a, b).length > 10) return false;
    const on = site.list.filter(s => s.d >= a && s.d <= b && sameName(s.name, r.prfnm)); if (!on.length) return true;
    return on.some(s => s.venue === LAWN || (!s.small && s.t <= '14:00'));
  }).sort((x, y) => x.prfpdfrom < y.prfpdfrom ? -1 : x.prfpdfrom > y.prfpdfrom ? 1 : 0).slice(0, LIMIT);
}
/* 공연상세 한 건 → 날짜별 행사 */
export function fromDetail(x, site) {
  const hall = String(x.fcltynm || '').replace(/^올림픽공원\s*/, ''), out = /일대|잔디마당/.test(hall), big = out ? null : venueOf(hall);
  if (!out && !(big && site.skipped.some(s => s.why === '시작 시각을 읽지 못함' && sameName(s.name, x.prfnm)))) return [];
  const name = cleanName(x.prfnm).replace(/\s*\[[^\]]*\]\s*$/, ''), run = runMin(x.prfruntime), g = x.dtguidance;
  const ds = daysOf(iso(x.prfpdfrom), iso(x.prfpdto || x.prfpdfrom)), ts = ds.map(d => guideTime(g, d)), any = ts.some(Boolean);
  /* 시각이 적힌 요일만 여는 날. 시각이 하나도 없으면 야외 행사만 날짜를 남겨요 */
  return ds.map((d, i) => ({ d, t: ts[i], venue: out ? LAWN : big, name, short: shortOf(x.prfnm), run, id: x.mt20id, ...(out ? { small: true } : {}) })).filter(e => any ? e.t : out);
}
export async function fetchFest(key, site, from, n, ms = 7000) {
  const hide = s => String(s).split(key).join('***').split(encodeURIComponent(key)).join('***'), S = encodeURIComponent(key);
  const get = async p => { let why = ''; for (const h of ['https', 'http']) { try { const r = await fetch(`${h}://www.kopis.or.kr/openApi/restful/${p}`, { signal: AbortSignal.timeout(ms) }); if (!r.ok) { why = '서버 응답 ' + r.status; continue; } return parse(await r.text()); } catch (e) { why = e && e.name === 'TimeoutError' ? '응답 시간 초과' : hide(e && e.message || '연결 실패'); } } throw new Error(why); };
  const yms = monthsFrom(from, n), L = await Promise.allSettled(yms.map((ym, i) => get(`pblprfr?service=${S}&stdate=${D8(i ? ym + '01' : from)}&eddate=${D8(lastDay(ym))}&cpage=1&rows=100&shprfnmfct=${encodeURIComponent('올림픽공원')}`)));
  const ok = L.filter(x => x.status === 'fulfilled'); if (!ok.length) throw new Error(hide(L[0].reason && L[0].reason.message || '연결 실패'));
  const rows = [...new Map(ok.flatMap(x => x.value).filter(r => r.mt20id).map(r => [r.mt20id, r])).values()], ask = pickAsk(rows, site, from), list = [], failed = [];
  for (let i = 0; i < ask.length; i += 5) (await Promise.allSettled(ask.slice(i, i + 5).map(r => get(`pblprfr/${r.mt20id}?service=${S}`)))).forEach((g, k) => { const x = g.status === 'fulfilled' && g.value[0]; if (x && x.mt20id) list.push(...fromDetail(x, site)); else failed.push(ask[i + k].mt20id); });
  const end = lastDay(yms[yms.length - 1]);
  return { list: list.filter(e => e.d >= from && e.d <= end).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.t || '') < (b.t || '') ? -1 : 1), asked: ask.length, failed, months: yms.filter((_, i) => L[i].status === 'fulfilled') };
}

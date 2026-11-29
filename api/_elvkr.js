import { stnKey } from './_elv.js';

export const KR = { '올림픽공원': [{ no: '0129912', exit: '3', line: '9호선', sec: 'B1-1F' }] };

const keyParam = (k) => (/%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k));
const items = (x) => [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => Object.fromEntries([...m[1].matchAll(/<([A-Za-z0-9_]+)>([^<]*)<\/\1>/g)].map((t) => [t[1], t[2].trim()])));

async function get(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const t = (await r.text()).trim();
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const code = (t.match(/<resultCode>([^<]*)/) || [])[1];
  if (code !== undefined && !/^0+$/.test(code)) throw new Error(`결과 코드 ${code} ${(t.match(/<resultMsg>([^<]*)/) || [])[1] || ''}`);
  if (!/<(response|body|items)/.test(t)) throw new Error(`응답 ${(t.match(/<returnAuthMsg>([^<]+)/) || [])[1] || t.slice(0, 80)}`);
  return items(t);
}

const STATE = /^(운행중|운행정지|운행중지|휴지|폐지|철거|미운행|사용중지|정지)$/;
const when = (it) => {
  let best = 0;
  for (const v of Object.values(it)) {
    const m = /^(\d{4})-?(\d{2})-?(\d{2})(?:[ T]?(\d{2}):?(\d{2}))?/.exec(v);
    if (!m) continue;
    const ms = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4] || '00'}:${m[5] || '00'}:00+09:00`);
    if (Number.isFinite(ms) && ms > best) best = ms;
  }
  return best;
};

export async function krOne(key, no) {
  const k = keyParam(key);
  const [spec, defect] = await Promise.allSettled([
    get(`https://apis.data.go.kr/B553664/BuldElevatorService/getBuldElvtrList?serviceKey=${k}&elevator_no=${no}&pageNo=1&numOfRows=10`),
    get(`https://apis.data.go.kr/B553664/DefectElvtrInqireService/getDefectElvtrInqire?serviceKey=${k}&elevator_no=${no}&pageNo=1&numOfRows=20`),
  ]);
  const state = spec.status === 'fulfilled' ? (spec.value.map((it) => Object.values(it).find((v) => STATE.test(v))).find(Boolean) || '') : '';
  const last = defect.status === 'fulfilled' ? Math.max(0, ...defect.value.map(when)) : 0;
  const recent = last > 0 && Date.now() - last < 24 * 3600e3;
  const ok = recent || (state && state !== '운행중') ? false : state === '운행중' ? true : null;
  return { ok, state: recent ? '고장 신고' : state, last: last ? new Date(last).toISOString() : '', err: [spec, defect].filter((x) => x.status === 'rejected').map((x) => String(x.reason && x.reason.message || x.reason)) };
}

export async function krElevators(key, names) {
  if (!key) return [];
  const want = [...new Set(names.map(stnKey))].filter((n) => KR[n]);
  const out = [];
  for (const n of want) for (const e of KR[n]) {
    const r = await krOne(key, e.no);
    out.push({ stn: n, line: e.line, kind: 'EV', sec: e.sec, pos: `${e.exit}번 출입구`, exit: e.exit, out: true, toward: '', door: '', ok: r.ok, state: r.state, src: 'kr', last: r.last, err: r.err.map((x) => x.split(key).join('***').split(encodeURIComponent(key)).join('***')) });
  }
  return out;
}

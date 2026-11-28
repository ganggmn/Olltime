/* 서울교통공사 빠른하차정보(공공데이터포털 15143840, apis.data.go.kr/B553766/inout/getFstExit).
   내리는 역에서 엘리베이터와 가장 가까운 열차 칸·문 번호를 방면(다음 역)별로 줘요. 키는 DATA_GO_KR_KEY(활용신청 자동승인, 개발 계정 하루 10,000번).
   역 이름 검색 인자 이름을 문서에서 확인하지 못해서, 1,000건씩 끝까지 받아 서버에서 골라요. */
import { stnKey } from './_elv.js';

const keyParam = (k) => (/%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k));
const list = (b) => { const it = b && b.items && (b.items.item ?? b.items); return Array.isArray(it) ? it : it ? [it] : []; };

export async function page(key, p) {
  const u = `https://apis.data.go.kr/B553766/inout/getFstExit?serviceKey=${keyParam(key)}&pageNo=${p}&numOfRows=1000&dataType=JSON`;
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
  const text = (await r.text()).trim();
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  if (text.startsWith('<')) throw new Error(`응답 ${(text.match(/<returnAuthMsg>([^<]+)/) || text.match(/<resultMsg>([^<]+)/) || [])[1] || 'XML'}`);
  const j = JSON.parse(text), root = j.response || j, h = root.header || {};
  if (h.resultCode !== undefined && String(h.resultCode) !== '0' && String(h.resultCode) !== '00') throw new Error(`결과 코드 ${h.resultCode} ${h.resultMsg || ''}`);
  return { total: +((root.body || {}).totalCount) || 0, rows: list(root.body) };
}

export const pickDoor = (r) => ({
  stn: stnKey(r.stnNm), line: String(r.lineNm || ''), ud: String(r.upbdnbSe || ''), toward: stnKey(r.drtnInfo),
  door: String(r.qckgffVhclDoorNo || ''), fac: String(r.plfmCmgFac || ''), pos: String(r.facPstnNm || ''),
});

export async function doors(key, names) {
  const want = new Set(names.map(stnKey).filter(Boolean));
  const first = await page(key, 1);
  const n = Math.min(20, Math.ceil(first.total / 1000));
  const more = await Promise.all(Array.from({ length: Math.max(0, n - 1) }, (_, k) => page(key, k + 2)));
  return first.rows.concat(...more.map((m) => m.rows)).map(pickDoor).filter((d) => want.has(d.stn) && /엘리베이터/.test(d.fac + d.pos) && d.door);
}

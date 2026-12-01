/* 지하철역 이름의 영어·중국어·일본어 표기 — 서울교통공사 노선별 지하철역 정보(서울 열린데이터광장 SearchSTNBySubwayLineInfo, OA-15442).
   화면을 다른 언어로 볼 때 역 이름을 바꾸는 데 써요. 키는 SEOUL_KEY예요. 약 800건이라 1,000건씩 끝까지 받아요.
   돌려주는 모양: { '개봉': ['Gaebong', '开峰', 'ケボン'], ... } (괄호 안 덧이름과 끝의 '역'은 떼요) */
const clean = (s) => String(s || '').replace(/\(.*?\)/g, '').trim();

export async function page(key, a, b) {
  const url = `http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/SearchSTNBySubwayLineInfo/${a}/${b}/`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(await r.text());
  const body = j.SearchSTNBySubwayLineInfo;
  if (!body) throw new Error(`서울시 응답 ${(j.RESULT && j.RESULT.CODE) || '?'}`);
  return { total: +body.list_total_count || 0, rows: body.row || [] };
}

export const pickNames = (rows) => {
  const out = {};
  for (const r of rows) {
    const ko = clean(r.STATION_NM).replace(/역$/, '');
    if (!ko || out[ko]) continue;
    const v = [clean(r.STATION_NM_ENG), clean(r.STATION_NM_CHN), clean(r.STATION_NM_JPN)];
    if (v.some(Boolean)) out[ko] = v;
  }
  return out;
};

export async function stnNames(key) {
  const first = await page(key, 1, 1000);
  const rest = [];
  for (let a = 1001; a <= first.total; a += 1000) rest.push(page(key, a, Math.min(a + 999, first.total)));
  const more = await Promise.all(rest);
  return pickNames(first.rows.concat(...more.map((m) => m.rows)));
}

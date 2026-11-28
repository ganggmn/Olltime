/* 서울교통공사 교통약자 이용시설(승강기) 가동현황 — 서울 열린데이터광장 SeoulMetroFaciInfo (OA-15994).
   키는 /api/now와 같은 SEOUL_KEY를 써요. 역 이름으로 거르는 기능이 없어서 1,000건씩 끝까지 받아 서버에서 골라요(2026-11 기준 약 2,800건).
   역 이름은 '올림픽공원(5)', '종합운동장(2)', '몽촌토성'처럼 섞여 있어요. 괄호 안 숫자는 호선이라 따로 떼어 둬요.
   엘리베이터(EV)와 휠체어리프트(WL)만 돌려줘요. 에스컬레이터(ES)는 휠체어로 탈 수 없어서 뺐어요. */

export const stnKey = (s) => String(s || '').replace(/\(.*?\)/g, '').replace(/역$/, '').trim();
export const stnLine = (s) => { const m = /\((\d)\)/.exec(String(s || '')); return m ? m[1] + '호선' : ''; };

/* 한 줄을 화면에서 쓰는 모양으로: 출입구에 있는 것(밖↔대합실)인지, 몇 번 출입구인지, 승강장 몇 번 문 앞인지 */
export const pickElv = (r) => {
  const pos = String(r.INSTL_PSTN || '').trim();
  const exit = (/^(\d+)번\s*출입구/.exec(pos) || /(\d+)번\s*출입구/.exec(pos) || [])[1] || '';
  const door = (/(\S+?)\s*방면\s*(\d+-\d+)/.exec(pos) || []);
  return {
    stn: stnKey(r.STN_NM),
    line: stnLine(r.STN_NM),
    kind: String(r.ELVTR_SE || ''),
    sec: String(r.OPR_SEC || ''),
    pos,
    exit,
    out: /1F/.test(String(r.OPR_SEC || '')) && !!exit,
    toward: door[1] || '',
    door: door[2] || '',
    ok: String(r.USE_YN || '') === '사용가능',
    state: String(r.USE_YN || ''),
  };
};

export async function page(key, a, b) {
  const url = `http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/SeoulMetroFaciInfo/${a}/${b}/`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(await r.text());
  const body = j.SeoulMetroFaciInfo;
  if (!body) throw new Error(`서울시 응답 ${(j.RESULT && j.RESULT.CODE) || '?'}`);
  return { total: +body.list_total_count || 0, rows: body.row || [] };
}

export async function elevators(key, names) {
  const want = new Set(names.map(stnKey).filter(Boolean));
  const first = await page(key, 1, 1000);
  const rest = [];
  for (let a = 1001; a <= first.total; a += 1000) rest.push(page(key, a, Math.min(a + 999, first.total)));
  const more = await Promise.all(rest);
  const all = first.rows.concat(...more.map((m) => m.rows));
  return all.filter((r) => want.has(stnKey(r.STN_NM)) && /^(EV|WL)$/.test(String(r.ELVTR_SE || ''))).map(pickElv);
}

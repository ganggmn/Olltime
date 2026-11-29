/* 올림픽공원 주차장이 찼을 때 갈 수 있는 근처 공영주차장.
   출처: 서울 열린데이터광장 「서울시 시영주차장 실시간 주차대수 정보」(GetParkingInfo), 서울시 키(SEOUL_KEY)로 불러요.
   공원 주차장(동2·남2·북2문) 대수는 한국체육산업개발 실시간 주차현황(공공데이터포털 15168686, 누리집 공개 키)에서 와요.
   근처로 치는 곳은 아래 목록에 적은 곳만이에요. 목록 밖의 주차장은 거리를 모르므로 안내하지 않아요. */
export const KSPO_PARKING_URL = 'https://www.ksponco.or.kr/online/main/parkingorsApi.do?apiKey=PARKING21803504';
export const GU = ['송파', '강동'];

/* 이름에 들어가는 말 → 화면 이름, 공원까지 가는 길 */
export const LOTS = [
  { key: '천호역', name: '천호역 공영주차장', way: '8호선 천호역 → 몽촌토성역 2정거장' },
  { key: '잠실역', name: '잠실역 공영주차장', way: '8호선 잠실역 → 몽촌토성역 1정거장' },
  { key: '잠실나루역', name: '잠실나루역 공영주차장', way: '2호선 잠실나루역 옆, 잠실역에서 8호선' },
  { key: '신천유수지', name: '신천유수지 공영주차장', way: '잠실역 방면, 8호선 잠실역 → 몽촌토성역' }
];

const int = v => { const n = Number.parseInt(String(v ?? '').replace(/,/g, ''), 10); return Number.isFinite(n) ? n : null; };

/* GetParkingInfo 응답 여러 개 → 근처 주차장 목록(빈자리 많은 순).
   실시간 값이 있는 곳(PRK_STTS_YN = 1)만 써요. 같은 주차장이 여러 줄이면 첫 줄만 써요. */
export function parseNearby(responses) {
  const seen = new Set(), lots = [];
  let rows = 0;
  for (const d of responses) {
    const body = d && d.GetParkingInfo;
    for (const r of (body && Array.isArray(body.row) ? body.row : [])) {
      rows++;
      const nm = String(r.PKLT_NM || ''), hit = LOTS.find(l => nm.includes(l.key));
      if (!hit || seen.has(hit.key) || String(r.PRK_STTS_YN) !== '1') continue;
      const cap = int(r.TPKCT), now = int(r.NOW_PRK_VHCL_CNT);
      if (!cap || cap <= 0 || now == null) continue;
      seen.add(hit.key);
      lots.push({ name: hit.name, way: hit.way, addr: String(r.ADDR || '').trim(), cap, now, free: Math.max(cap - now, 0), at: String(r.NOW_PRK_VHCL_UPDT_TM || '').slice(0, 16) || null });
    }
  }
  lots.sort((a, b) => b.free - a.free);
  return { lots, rows };
}

export async function kspoParking(ms = 8000) {
  const r = await fetch(KSPO_PARKING_URL, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`서버 응답 ${r.status}`);
  let body = await r.json();
  if (Array.isArray(body)) body = body[0] || {};
  const sum = Number.parseInt(body.parking_sum, 10);
  if (String(body.code || body.resultCode || '0000') !== '0000' || !Number.isFinite(sum)) throw new Error('값이 비어 있음');
  return sum;
}

export async function seoulLots(key, ms = 9000, n = 300) {
  return Promise.all(GU.map(async gu => {
    const url = `http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/GetParkingInfo/1/${n}/${encodeURIComponent(gu)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
    const text = (await r.text()).trim();
    if (!r.ok) throw new Error(`서버 응답 ${r.status}`);
    if (text.startsWith('<')) throw new Error('형식이 다른 응답');
    return JSON.parse(text);
  }));
}

export const why = e => (e && (e.name === 'TimeoutError' || e.name === 'AbortError') ? '응답 시간 초과' : e && /^(서버 응답 \d+|형식이 다른 응답|값이 비어 있음)$/.test(e.message) ? e.message : e instanceof SyntaxError ? '형식이 다른 응답' : '연결 실패');

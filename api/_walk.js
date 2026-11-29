/* 근처 주차장 ↔ KSPO DOME 도보 경로: 카카오맵 API 「도보 경로 조회」(GET https://dapi.kakao.com/v2/routing/walk).
   카카오 키(KAKAO_REST_KEY)는 서버 환경변수에만 있어요. 응답과 오류 문구 어디에도 넣지 않아요.
   카카오 정책상 결과는 그때그때 불러서만 쓰고 저장하지 않아요(CDN 저장도 하지 않음).
   하루 무료 사용량을 아끼려고 아래 목록의 주차장만 받아요. */
export const DOME = { name: 'KSPO DOME', lat: 37.51916, lon: 127.127514 };
export const WALK_LOTS = {
  '3188875': ['호원아트홀 주차장', 37.526209, 127.130551],
  '3242835': ['한성백제박물관 주차장', 37.515347, 127.120798],
  '995468': ['씨네월드', 37.528533, 127.12517],
  '3075613': ['강동구의회 주차장', 37.528648, 127.126403],
  '2941582': ['파크프라자 주차장', 37.526848, 127.13471],
  '3246205': ['서울송파 올림픽공원 회관 외 주차장', 37.518439, 127.116171],
  '3243206': ['올림픽공원 남3문 주차장', 37.516121, 127.118498],
  '173874': ['안말 주차장', 37.531248, 127.129855],
  '3243546': ['올림픽파크 센트레빌 주차장', 37.510148, 127.127663],
  '3240180': ['송파구 방이동 44-3 주차장', 37.516785, 127.112979],
  '3084711': ['삼원빌딩 주차장', 37.529346, 127.136281],
  '173749': ['방이동 공영주차장', 37.513759, 127.113785],
  '3222236': ['사보이시티 민영주차장', 37.516016, 127.112312],
  '3235826': ['도원빌딩 주차장', 37.528939, 127.116032],
  '3228568': ['웅산빌딩 주차장', 37.512019, 127.112709],
  '3214558': ['잠실대명밸리온 주차장', 37.515711, 127.111169]
};
/* 방문 계획 지도: 역 출구 → 공연장 관람객 출입구 쪽. 이 목록 안에서만 받아요(하루 무료 사용량 아끼기).
   출구 좌표: OpenStreetMap railway=subway_entrance(ref = 출구 번호). 올림픽공원역 3번·몽촌토성역 4번은 엘리베이터 출구(서울교통공사·KRIC 교통약자 이동경로).
   공연장 도착점: src/data/stepfree.json(교통약자 모드 계단 없는 길)의 도착점과 같은 곳. */
export const WALK_PTS = {
  opk3: ['올림픽공원역 3번 출구', 37.516172, 127.130716],
  mct1: ['몽촌토성역 1번 출구', 37.517706, 127.113286],
  mct4: ['몽촌토성역 4번 출구', 37.517585, 127.112233],
  hsb1: ['한성백제역 1번 출구', 37.516363, 127.115082],
  hsb2: ['한성백제역 2번 출구', 37.516675, 127.116446]
};
export const WALK_VENUES = {
  dome: ['KSPO DOME', 37.51845, 127.12740],
  hand: ['핸드볼경기장', 37.51766, 127.12710],
  hall: ['올림픽홀', 37.514818, 127.12716]
};
export const MODES = { broad: 'BROAD_FIRST', shortest: 'SHORTEST', accessible: 'ACCESSIBLE' };
const STATUS = { SAME_POINT: '출발지와 도착지가 같음', START_LINK_NOT_FOUND: '출발지 근처에 길이 없음', END_LINK_NOT_FOUND: '도착지 근처에 길이 없음',
  TOO_MANY_SEARCH_LINK: '탐색 범위 초과', TOO_FAR_AWAY: '너무 멂', ROUTE_RESULT_NOT_FOUND: '경로 없음' };

/* 카카오맵에서 바로 여는 도보 길찾기 주소(키 필요 없음) */
export const kakaoLink = (from, to) =>
  `https://map.kakao.com/link/by/walk/${encodeURIComponent(from.name)},${from.lat},${from.lon}/${encodeURIComponent(to.name)},${to.lat},${to.lon}`;

export function walkUrl(from, to, mode) {
  const q = new URLSearchParams({ start_x: String(from.lon), start_y: String(from.lat), end_x: String(to.lon), end_y: String(to.lat),
    s_name: from.name, e_name: to.name, route_mode: MODES[mode] || MODES.broad });
  return 'https://dapi.kakao.com/v2/routing/walk?' + q.toString();
}

/* 응답 → 화면에 필요한 것만: 거리·시간·단계 안내·경로 좌표([경도, 위도], 그려 주기만 하고 저장하지 않음)·카카오맵 주소 */
export function parseWalk(body) {
  const status = body && body.status;
  if (status !== 'OK' || !body.route) return { ok: false, status: status || null, note: STATUS[status] || '경로 없음' };
  const p = body.route.properties || {};
  const steps = [], path = [];
  for (const leg of body.route.legs || []) for (const s of leg.steps || []) {
    const q = s.properties || {};
    if (q.guidance) {
      /* 안내 문구 말고 카카오가 붙여 주는 짧은 값(시설·길 종류 등)도 그대로 넘겨요: 계단·엘리베이터 확인에 써요 */
      const kind = {};
      for (const [k, v] of Object.entries(q)) if (!['guidance', 'distance', 'time'].includes(k) && v !== null && typeof v !== 'object' && String(v).length <= 40) kind[k] = v;
      steps.push({ text: String(q.guidance), m: Number(q.distance) || 0, s: Number(q.time) || 0, ...(Object.keys(kind).length ? { kind } : {}) });
    }
    for (const pt of (s.path && s.path.points) || []) {
      const x = Math.round(Number(pt[0]) * 1e6) / 1e6, y = Math.round(Number(pt[1]) * 1e6) / 1e6;
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const last = path[path.length - 1];
      if (!last || last[0] !== x || last[1] !== y) path.push([x, y]);
    }
  }
  const m = Number(p.totalDistance), sec = Number(p.totalTime);
  if (!Number.isFinite(m) || !Number.isFinite(sec)) return { ok: false, status, note: '값이 비어 있음' };
  return { ok: true, m: Math.round(m), min: Math.ceil(sec / 60), steps, path, landing: p.landingUrl || null };
}

export async function kakaoWalk(key, from, to, mode, ms = 7000) {
  const r = await fetch(walkUrl(from, to, mode), { headers: { Authorization: `KakaoAK ${key}` }, signal: AbortSignal.timeout(ms) });
  const text = await r.text();
  let body = null;
  try { body = JSON.parse(text); } catch { throw new Error('형식이 다른 응답'); }
  if (!r.ok) {
    if (body && (body.code === -10 || /limit/i.test(String(body.msg || '')))) throw new Error('오늘 사용량을 다 씀');
    throw new Error(`서버 응답 ${r.status}`);
  }
  return parseWalk(body);
}

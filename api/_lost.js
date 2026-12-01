/* 분실물: 올림픽공원 누리집 '유실물센터' 게시판을 읽어 습득물 목록을 만들어요.
   공공데이터포털 「한국체육산업개발주식회사_올림픽공원 및 미사경정공원 유실물 정보」(15038496, 오픈API·LINK형)가 가리키는 원본이에요.
   - '○월 ○일까지 습득물 현황' 글: 안내센터(평화의광장·만남의광장)별 표(접수일자, 품명, 수량, 습득장소, 설명, 비고)
   - '○월 ○일 ~ ○월 ○일 까지 습득물 이관 안내' 글: 그 기간 물건은 송파경찰서로 이관
   상태: 비고에 '반환'·'연락 완료' → 반환 완료, 이관 안내 기간 안 → 경찰서 이관, 이관 안내가 없어도 습득 1개월이 지나면 경찰서 이관(게시판 안내문 기준), 그 밖 → 보관 중 */
export const LOST_BASE = 'https://www.ksponco.or.kr/olympicpark/board.es?mid=a20708000000&bid=0051';
export const LOST_SOURCE = '올림픽공원 누리집 유실물센터(공공데이터포털 15038496 「올림픽공원 및 미사경정공원 유실물 정보」 LINK형 원본)';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ', middot: '·' };
const text = h => String(h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (m, k) => ENT[k] ?? (k[0] === '#' ? String.fromCharCode(+k.slice(1)) : m)).replace(/\s+/g, ' ').trim();
/* 게시판 표기를 사이트 안 이름에 맞춰요: '평화의 광장' → '평화의광장', '공원 내' → '공원 안', '곰말다리부근' → '곰말다리 부근', '나홀로 나무' → '나홀로나무' */
export const place = s => s.replace(/(평화|만남)의\s+광장/g, '$1의광장').replace(/나홀로\s+나무/g, '나홀로나무').replace(/([가-힣])(부근|근처|주변)$/, '$1 $2').replace(/\s내$/, ' 안').replace(/\s+/g, ' ').trim();
/* 물건 이름: '차key'·'차키' → '차 키', '카드 지갑' → '카드지갑', '여행용가방' → '여행용 가방' */
export const thing = s => s.replace(/^차\s*(key|키)$/i, '차 키').replace(/카드\s+지갑/g, '카드지갑').replace(/^여행용가방$/, '여행용 가방').replace(/\s+/g, ' ').trim();
const ymd = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/* 목록 쪽: [{ no, title, d(작성일) }] */
export function parseList(html) {
  const out = [];
  for (const m of String(html).matchAll(/<li class="list_li">([\s\S]*?)<\/li>/g)) {
    const li = m[1], no = (li.match(/list_no=(\d+)/) || [])[1], title = text((li.match(/<strong class="title">([\s\S]*?)<\/strong>/) || [])[1]);
    const d = (text(li).match(/작성일\s*(\d{4}-\d{2}-\d{2})/) || [])[1] || null;
    if (no && title) out.push({ no: +no, title, d });
  }
  return out;
}

/* 습득물 글 본문: 안내센터 제목(h1 등) 뒤 표마다 줄을 읽어요. 접수일자 칸이 비면 바로 위 줄 날짜 */
export function parseView(html, year) {
  const s = String(html), items = [];
  const parts = s.split(/<table/i);
  for (let k = 1; k < parts.length; k++) {
    const hs = [...text(parts[k - 1]).matchAll(/\((평화|만남)의\s*광장\s*안내센터\)/g)], center = hs.length ? hs[hs.length - 1][1] : '평화';
    const tbl = parts[k].split(/<\/table>/i)[0];
    let last = null;
    for (const tr of tbl.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const td = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(x => text(x[1]));
      if (td.length < 4) continue;
      const dm = td[0].match(/(?:(\d{4})\s*[/.-]\s*)?(\d{1,2})\s*[/.-]\s*(\d{1,2})/);
      if (dm) last = ymd(dm[1] || year, +dm[2], +dm[3]);
      const item = thing(td[1] || ''), pl = place(td[3] || ''), note = td[5] || '';
      if (!last || !item) continue;
      items.push({ d: last, item, place: pl, center, back: /반환|연락\s*완료/.test(note) }); /* '연락 완료'도 주인을 찾은 것으로 봐요 */
    }
  }
  return items;
}

/* 이관 안내 제목: '2026년 10월 29일 ~11월 16일 까지 습득물 이관 안내' → { from, to } */
export function parseMove(title) {
  const m = String(title).match(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일\s*[~∼-]\s*(?:(\d{4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일.*이관/);
  if (!m) return null;
  const y1 = +m[1], y2 = m[4] ? +m[4] : (+m[5] < +m[2] ? y1 + 1 : y1);
  return { from: ymd(y1, +m[2], +m[3]), to: ymd(y2, +m[5], +m[6]) };
}

const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/* 글들 → [[날짜, 품명, 습득장소, 안내센터('평화'|'만남'), 상태]] (새 날짜 먼저) */
export function buildLost(posts, today) {
  const moves = posts.map(p => p.move).filter(Boolean), out = [];
  for (const p of posts) for (const it of p.items || []) {
    const st = it.back ? '반환 완료' : moves.some(v => it.d >= v.from && it.d <= v.to) || it.d < addDays(today, -31) ? '경찰서 이관' : '보관 중';
    out.push([it.d, it.item, it.place, it.center, st]);
  }
  return out.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
}

/* 게시판 읽기: 목록을 앞쪽부터(최근 4개월, 최대 8쪽) 보고, 습득물 현황 글은 본문까지 받아요 */
export async function fetchLost(today, ms = 7000) {
  const since = addDays(today, -120), list = [];
  for (let n = 1; n <= 8; n++) {
    const r = await fetch(`${LOST_BASE}&nPage=${n}`, { signal: AbortSignal.timeout(ms) });
    if (!r.ok) throw new Error(`서버 응답 ${r.status}`);
    const rows = parseList(await r.text());
    if (!rows.length) break;
    list.push(...rows);
    if (rows[rows.length - 1].d && rows[rows.length - 1].d < since) break;
  }
  if (!list.length) throw new Error('값이 비어 있음');
  const recent = list.filter(p => !p.d || p.d >= since), posts = [];
  const views = recent.filter(p => /습득물\s*현황|습득물\s*공고/.test(p.title));
  for (let i = 0; i < views.length; i += 8) {
    const got = await Promise.all(views.slice(i, i + 8).map(async p => {
      try { const r = await fetch(`${LOST_BASE}&act=view&list_no=${p.no}`, { signal: AbortSignal.timeout(ms) }); return r.ok ? { ...p, items: parseView(await r.text(), (p.d || today).slice(0, 4)) } : { ...p, items: [], failed: true }; }
      catch { return { ...p, items: [], failed: true }; }
    }));
    posts.push(...got);
  }
  for (const p of list) { const mv = /이관/.test(p.title) ? parseMove(p.title) : null; if (mv) posts.push({ ...p, move: mv }); }
  return { posts, list: buildLost(posts, today), failed: posts.filter(p => p.failed).map(p => p.no), pages: list.length };
}

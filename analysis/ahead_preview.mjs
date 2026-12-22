/* 공연 날 미리 보기(첫 화면)의 하루 전 예상을 배우고 시험해요. 계산은 사이트와 같은 src/ahead.js를 그대로 불러 써요.
   시험은 공연 단위로 빼요: 채점하는 공연의 모든 날을 뺀 나머지 공연으로만 평균 모양을 배우고, 끝난 같은 공연 날의 기록과 판매 매수만 더해요.

   node analysis/ahead_preview.mjs --days <파일> --sales <파일> --shows <파일>            시험만
   node analysis/ahead_preview.mjs --days <파일> --sales <파일> --shows <파일> --write    src/data/ahead.json까지 새로 만들어요
   --days: {날짜: /api/trend의 list}, --sales: {날짜: KSPO DOME 판매 매수(KOPIS 시설별 통계)}. 원자료 파일은 저장소에 올리지 않아요
   --shows: /api/shows?all=1 응답 파일. 저장소 일정(src/data/data.js)에 없는 공연을 사이트처럼 더해요
   작은 공연(올림픽홀·티켓링크 라이브 아레나) 몫은 2025년에 배운 analysis/small_shows_2025.json을 그대로 써요(2026년 기록으로는 배우지 않음) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DAYS = JSON.parse(fs.readFileSync(arg('--days'), 'utf8')), SALES = JSON.parse(fs.readFileSync(arg('--sales'), 'utf8')), FROM = '2026-11-23', TO = arg('--to', '2026-12-21');
const AHD = new Function(rd('src/ahead.js') + '\nreturn AHD')(), data = rd('src/data/data.js');
await import(path.join(ROOT, 'gp.js')); await import(path.join(ROOT, 'model.js'));
const OLL = globalThis.OLL, SHOWS = new Function('return ' + data.match(/const SHOWS=(\[[\s\S]*?\]);\n/)[1])(), REF = new Function('return ' + data.match(/const REF=([\s\S]*?);\n/)[1])();
{ const f = arg('--shows'); if (f) for (const x of JSON.parse(fs.readFileSync(f, 'utf8')).list) if (!x.small && !SHOWS.some(s => s.d === x.d && s.venue === x.venue)) SHOWS.push(x); }
const HOL = new Set(JSON.parse(rd('src/data/walkplaces.json')).hol.list), min = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), yd = (d, n) => new Date(Date.parse(d) - n * 864e5).toISOString().slice(0, 10);
const cls = d => { const w = new Date(d + 'T12:00:00+09:00').getUTCDay(); return HOL.has(d) || w === 0 || w === 6 ? 'hol' : w === 5 ? 'fri' : 'wk'; };

/* 공연 없는 날의 모양: model.js가 쓰는 2025년 표(주차 세 문, 사람 수 생활인구). 저장된 실측에서 배운 LIVE는 빼요(늘어난 몫과 섞이지 않게) */
OLL.useLive(OLL.learnLive({}));
const bg = {}; for (const [k, d] of [['wk', '2026-12-14'], ['fri', '2026-12-11'], ['hol', '2027-01-10']]) { const B = OLL.run(DAYS['2026-12-14'], { day: d }), g = Array.from({ length: 72 }, (_, i) => i * 20); bg[k] = { car: g.map(t => Math.round(B.pAt(t) - B.fl)), ppl: g.map(t => Math.round(B.base(t) - B.pn)) }; }

const SH = SHOWS.filter(s => s.venue === 'KSPO DOME' && s.d >= FROM && s.d <= TO && DAYS[s.d] && SALES[s.d]).map(s => ({ d: s.d, st: min(s.t), nm: s.short || s.name, k: cls(s.d) }));
const SM = JSON.parse(rd('analysis/small_shows_2025.json')), small = { size: SM.size, car: SM.car, ppl: SM.ppl }, none = { ...small, size: {} }, smallOf = d => SHOWS.filter(s => s.d === d && small.size[s.venue]).map(s => ({ v: s.venue, st: min(s.t) }));
const T0 = { bg, small }, r1 = v => Math.round(v * 10) / 10, all = Object.keys(DAYS).filter(d => d >= FROM && d <= TO).sort();
const exOf = sm => { const T1 = { bg, small: sm }, E = {}; for (const s of SH) { const f = AHD.floor(DAYS[s.d], s.k, T1); E[s.d] = Object.fromEntries(['car', 'ppl'].map(q => [q, AHD.excess(DAYS[s.d], s.k, s.st, T1, q, f[q], smallOf(s.d))])); } return E; };
const EXS = new Map([[small, exOf(small)], [none, exOf(none)]]);
/* 평균 모양 m과 판매 매수 1,000장마다의 차이 b(날이 적어서 0 쪽으로 당겨요) */
function learn(tr, sm = small) { const EX = EXS.get(sm);
  const k = tr.map(s => SALES[s.d]), kb = k.reduce((a, b) => a + b, 0) / k.length, T = { bg, small: sm, sales: [Math.min(...k), Math.round(kb), Math.max(...k)] };
  for (const q of ['car', 'ppl']) { T[q] = { m: [], b: [] }; for (let j = 0; j < 73; j++) { const v = tr.map((s, i) => [(k[i] - kb) / 1000, EX[s.d][q] ? EX[s.d][q][j] : null]).filter(x => x[1] != null), mu = v.length ? v.reduce((a, x) => a + x[1], 0) / v.length : 0; T[q].m.push(Math.round(mu)); T[q].b.push(r1(v.reduce((a, x) => a + x[0] * (x[1] - mu), 0) / (v.reduce((a, x) => a + x[0] ** 2, 0) + tr.length * .5))); } }
  const F = all.slice(-7).map(d => AHD.floor(DAYS[d], cls(d), T0)); T.floor = { car: Math.round(AHD.med(F.map(f => f.car).filter(v => v != null))), ppl: Math.round(AHD.med(F.map(f => f.ppl).filter(v => v != null))) };
  return T;
}
const now25 = (st, t) => { const r = REF[st >= 1170 ? 'fri' : 'sat'], x = Math.max(300, Math.min(1560, t - (st - r.start))); return r.rows[Math.max(0, Math.min(r.rows.length - 1, Math.round((x - 300) / 10)))][1]; };
const wil = (a, b) => { const d = a.map((v, i) => v - b[i]).filter(v => v); const n = d.length, o = d.map(Math.abs), rk = o.map(v => { const s = [...o].sort((x, y) => x - y); return (s.indexOf(v) + s.lastIndexOf(v)) / 2 + 1; }), W = rk.reduce((s, r, i) => s + (d[i] > 0 ? r : 0), 0), lo = Math.min(W, n * (n + 1) / 2 - W); let c = 0; for (let m = 0; m < 2 ** n; m++) { let s = 0; for (let i = 0; i < n; i++) if (m >> i & 1) s += rk[i]; if (s <= lo) c++; } return Math.min(1, 2 * c / 2 ** n); };

const out = []; const say = s => { out.push(s); console.log(s); };
say(`공연 날 미리 보기(하루 전 예상) 시험. KSPO DOME 공연 날 ${SH.length}일(${SH[0].d}~${SH.at(-1).d}), 공연 단위로 빼고 배움, 07:00~23:50, 20분 간격`);
const real = (d, q) => { const L = q === 'car' ? DAYS[d].filter(r => r[1] != null).map(r => [r[0], r[1]]) : DAYS[d].filter(r => r[2] != null).map(r => [r[5] ?? r[0] - 30, (r[2] + r[3]) / 2]); return Array.from({ length: 51 }, (_, i) => { const t = 420 + i * 20, v = L.filter(r => Math.abs(r[0] - t) <= 10).map(r => r[1]); return v.length ? [t, AHD.med(v)] : null; }).filter(Boolean); };
const sameShow = (s, n) => SH.find(x => x.d === yd(s.d, n) && x.nm === s.nm);
for (const [q, qn, u] of [['car', '주차', '대'], ['ppl', '사람 수', '명']]) {
  const M = { '고치기 전(2025년 공연 하루)': s => q === 'car' ? t => now25(s.st, t) : null };
  for (const [nm, n, useP, useS, sm = small] of [['최근 공연 평균만', 1, 0, 0], ['전날 공연이 끝난 뒤, 작은 공연 없이', 1, 1, 1, none], ['전날 공연이 끝난 뒤', 1, 1, 1], ['전날 공연이 끝난 뒤, 판매 매수 없이', 1, 1, 0], ['전날 낮(그제 공연까지)', 2, 1, 1]]) M[nm] = s => {
    const T = learn(SH.filter(x => x.nm !== s.nm), sm), p = useP ? sameShow(s, n) : null, fd = yd(s.d, n), f = DAYS[fd] ? AHD.floor(DAYS[fd], cls(fd), T0) : null, R = AHD.run({ k: s.k, st: s.st, floor: f, small: smallOf(s.d), prev: p ? { list: DAYS[p.d], k: p.k, st: p.st, small: smallOf(p.d) } : null, sales: p && useS ? SALES[p.d] : null }, T)[q];
    return t => { const x = (t - 300) / 10, i = Math.floor(x); return R[i]; }; };
  say(`\n[${qn}]`); let base = null;
  for (const [nm, f] of Object.entries(M)) for (const [gn, g] of [['전체', SH], ['둘째 날부터', SH.filter(s => sameShow(s, 1))]]) {
    if (!f(SH[0])) continue; const e = g.map(s => { const h = f(s), a = real(s.d, q), z = a.map(([t, v]) => Math.abs(h(t) - v)); return [z.reduce((x, y) => x + y, 0) / z.length, z.reduce((x, y, i) => x + y / a[i][1], 0) / z.length]; });
    const mae = e.map(x => x[0]), av = i => e.reduce((x, y) => x + y[i], 0) / e.length; (M.base ??= {}); if (q === 'car' && nm.startsWith('고치기')) (base ??= {})[gn] = mae; if (q === 'ppl' && nm === '최근 공연 평균만') (base ??= {})[gn] = mae;
    const b = base[gn]; say(`  ${nm} · ${gn} ${g.length}일: 평균 오차 ${Math.round(av(0)).toLocaleString('en')}${u} (${(av(1) * 100).toFixed(1)}%)` + (b === mae ? '' : `, 나아진 날 ${mae.filter((v, i) => v < b[i]).length}/${g.length}, p=${wil(b, mae).toPrecision(2)}`)); }
  delete M.base;
}
{ let c = 0, n = 0; for (const l of Object.values(DAYS)) for (const r of l) if (r[2] != null && r[4]) { n++; c += AHD.lv((r[2] + r[3]) / 2) === { '여유': 0, '보통': 1, '약간 붐빔': 2, '붐빔': 3 }[r[4]]; } say(`\n사람 수 → 단계 경계(12,000 · 13,000 · 14,000명)가 서울시 단계와 같은 비율: ${(c / n * 100).toFixed(1)}% (${n.toLocaleString('en')}건)`); }
/* '오늘' 탭: 08·10·12·14·16·18·20시에 본 남은 하루 주차. 전 = 지금 대수 + 2025년 공연 하루의 입차 − 출차, 후 = 하루 예상 곡선 + 지금과의 차이(돔 공연 날 4시간, 그 밖의 날 8시간에 걸쳐 줄임) */
{ const avg = a => a.reduce((x, y) => x + y, 0) / a.length, days = Object.keys(DAYS).filter(d => d > FROM && d <= TO && DAYS[d].length > 250).sort(), dome = d => SH.find(s => s.d === d), G = [['돔 공연 날', days.filter(dome)], ['작은 공연만 있는 날', days.filter(d => !dome(d) && smallOf(d).length)], ['공연 없는 날', days.filter(d => !dome(d) && !smallOf(d).length)]];
  const before = d => { const s = SHOWS.filter(x => x.d === d).sort((a, b) => a.t < b.t ? -1 : 1)[0], r = s ? REF[min(s.t) >= 1170 ? 'fri' : 'sat'] : REF.base, sh = s ? min(s.t) - r.start : 0; return (now, v0) => { const m = {}; let o = v0; for (let t = now; t < 1560; t += 10) { m[t] = o; const q = r.rows[Math.max(0, Math.min(r.rows.length - 1, Math.round((Math.max(300, Math.min(1560, t - sh)) - 300) / 10)))]; o += q[2] - (q[3] + q[4] + q[5] + q[6] + q[7]); } return t => m[t]; }; };
  const after = d => { const s = dome(d), T = learn(SH.filter(x => !s || x.nm !== s.nm)), p = s && sameShow(s, 1), R = AHD.run({ k: cls(d), st: s ? s.st : null, floor: AHD.floor(DAYS[d], cls(d), T0), prev: p ? { list: DAYS[p.d], k: p.k, st: p.st, small: smallOf(p.d) } : null, sales: p ? SALES[p.d] : null, small: smallOf(d) }, T).car, at = t => R[(t - 300) / 10]; return (now, v0) => { const o = v0 - at(now); return t => Math.max(0, at(t) + o * Math.exp(-(t - now) / (s ? 240 : 480))); }; };
  const err = (d, f) => { const L = DAYS[d].filter(r => r[1] != null), g = f(d), e = []; for (const now of [480, 600, 720, 840, 960, 1080, 1200]) { const c = L.filter(r => r[0] <= now).at(-1); if (!c) continue; const v = g(now, c[1]); for (let t = now + 20; t < 1440; t += 20) { const a = L.find(r => Math.abs(r[0] - t) <= 3); if (a) e.push([Math.abs(v(t) - a[1]), a[1]]); } } return [avg(e.map(x => x[0])), avg(e.map(x => x[0] / x[1]))]; };
  say("\n['오늘' 탭: 남은 시간 주차]"); for (const [n, ds] of G) { if (!ds.length) continue; const a = ds.map(d => err(d, before)), b = ds.map(d => err(d, after)), f = x => `${Math.round(avg(x.map(v => v[0])))}대 (${(avg(x.map(v => v[1])) * 100).toFixed(1)}%)`; say(`  ${n} ${ds.length}일: ${f(a)} → ${f(b)}, 나아진 날 ${b.filter((v, i) => v[0] < a[i][0]).length}/${ds.length}` + (ds.length > 5 ? `, p=${wil(a.map(v => v[0]), b.map(v => v[0])).toPrecision(2)}` : '')); } }
const T = learn(SH);
if (process.argv.includes('--write')) { fs.writeFileSync(path.join(ROOT, 'src/data/ahead.json'), JSON.stringify({ v: `${SH[0].d}~${SH.at(-1).d}`, days: SH.length, sales: T.sales, floor: T.floor, car: T.car, ppl: T.ppl, small, bg }) + '\n'); say(`\nsrc/data/ahead.json 저장: 공연 날 ${SH.length}일`); }

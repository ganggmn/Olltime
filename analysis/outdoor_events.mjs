/* 야외 행사(88잔디마당) 날의 하루 전 예상 시험과 표 만들기. 계산은 사이트와 같은 src/ahead.js를 그대로 불러 써요.
   규칙: 가장 최근에 열린 같은 축제의 같은 요일에 늘어난 사람 수, 없으면 이름이 다른 축제들의 평균. 둘째 날부터는 전날 실제로 늘어난 몫과 반반.
   시험은 앞 해 기록으로만 배워 다음 해를 맞혀요(2024년 → 2025년, 2025년 → 2026년). 주차는 2025년뿐이라 채점하는 축제를 뺀 같은 해 축제 평균으로 시험해요.
   2026년 6월 위버스콘(6~7일)과 서울파크뮤직(20~21일)은 핸드볼경기장 앞 봉쇄 시위(6월 5일부터) 인원이 섞여 있어 배우지도 채점하지도 않아요.

   node analysis/outdoor_events.mjs --data <파일>            시험만 (파일은 outdoor_events_prep.py가 만들어요. 생활인구 원자료라 저장소에 올리지 않아요)
   node analysis/outdoor_events.mjs --data <파일> --write    src/data/fest.json까지 새로 만들어요 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const I = JSON.parse(fs.readFileSync(arg('--data'), 'utf8')), A = new Function(rd('src/ahead.js') + '\nreturn AHD')(), T0 = { ...JSON.parse(rd('src/data/ahead.json')) }; delete T0.fest;
const av = a => a.reduce((s, x) => s + x, 0) / a.length, mean = a => a[0].map((_, i) => av(a.map(x => x[i]))), hol = new Set(I.hol), wd = d => new Date(d + 'T12:00:00Z').getUTCDay(), K = d => hol.has(d) || [0, 6].includes(wd(d)) ? 'hol' : wd(d) === 5 ? 'fri' : 'wk', yd = d => new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10);
/* 축제 이름표: k 열쇠, re 이름 맞추기, t 시작 시각(KOPIS 공연상세) */
const NAME = { SJF: ['서울재즈페스티벌', '서울\\s*재즈', '11:00'], GMF: ['그랜드 민트 페스티벌', '그랜드\\s*민트', '12:00'], JOY: ['조이올팍 페스티벌', '조이올팍', '12:30'], SSK: ['성시경 with friends', '성시경\\s*with', '18:00'], BML: ['뷰티풀 민트 라이프', '뷰티풀\\s*민트', '12:00'], PARK: ['서울파크뮤직페스티벌', '서울\\s*파크\\s*뮤직', '14:00'], SOME: ['Someday Festival', 'someday|썸데이', '12:00'] };
const F = {
  2024: { LOVE: ['04-27', '04-28'], BML: ['05-11', '05-12'], SJF: ['05-31', '06-01', '06-02'], MEM: ['06-08', '06-09'], TONE: ['06-15', '06-16'], PARK: ['06-29', '06-30'], ART: ['10-05'], SLOW: ['10-11', '10-12', '10-13'], GMF: ['10-26', '10-27', '11-02', '11-03'] },
  2025: { SJF: ['05-30', '05-31', '06-01'], BML: ['06-13', '06-14', '06-15'], PARK: ['06-28', '06-29'], SOME: ['09-06', '09-07'], JOY: ['09-20', '09-21'], GMF: ['10-18', '10-19'] },
  2026: { SJF: ['05-22', '05-23', '05-24'], SSK: ['09-05', '09-06'], JOY: ['09-19', '09-20'], GMF: ['10-17', '10-18'] },
};
for (const y in F) for (const f in F[y]) F[y][f] = F[y][f].map(d => `${y}-${d}`);
const L = d => { const o = []; if (I.P[d]) I.P[d].forEach((x, h) => o.push([h * 60 + 30, null, x, x, '', h * 60 + 30])); if (I.C[d]) I.C[d].forEach((x, i) => o.push([i * 20, x, null, null, ''])); return o; };
const jazz = s => /재즈/.test(s[1]), dome = d => (I.D[d] || []).filter(s => !jazz(s))[0], sm = d => I.S[d] || [], day = d => ({ list: L(d), k: K(d), st: dome(d) ? dome(d)[0] : null, small: sm(d) });
const E = (d, q) => A.festEx(day(d), T0, q), r10 = a => a.map(v => Math.round(v / 10) * 10);
const byWd = ds => { const o = {}; for (const w of new Set(ds.map(wd))) o[w] = mean(ds.filter(d => wd(d) === w).map(d => E(d, 'ppl'))); return o; };
const pool = (ys, no) => mean(ys.flatMap(y => Object.entries(F[y]).filter(([f]) => f !== no).map(([, ds]) => mean(ds.map(d => E(d, 'ppl'))))));
const hasC = d => I.C[d] && I.C[d].length === 72, carPool = no => mean(Object.entries(F[2025]).filter(([f, ds]) => f !== no && ds.some(hasC)).map(([, ds]) => mean(ds.filter(hasC).map(d => E(d, 'car')))));
const fl = d => { const a = A.floor(L(yd(d)), K(yd(d)), T0), b = A.floor(L(d), K(d), T0); return { car: a.car ?? b.car, ppl: a.ppl }; };
const before = d => { const s = (I.D[d] || []).filter(x => d < '2026' || !jazz(x))[0], p = s && (I.D[yd(d)] || []).find(x => x[1] === s[1]); return A.run({ k: K(d), st: s ? s[0] : null, floor: fl(d), prev: p ? { list: L(yd(d)), k: K(yd(d)), st: p[0], small: sm(yd(d)) } : null, sales: p && I.KS[yd(d)] || null, small: sm(d) }, T0); };
const after = (y, f, d) => { const p = F[y - 1][f], T = { ...T0, fest: { ev: p ? [{ re: '^x$', ppl: byWd(p) }] : [], ppl: pool(Object.keys(F).filter(x => +x < y), f), car: carPool(f) } }, i = F[y][f].indexOf(d), pv = i > 0 && F[y][f][i - 1] === yd(d) ? day(yd(d)) : null; return A.run({ k: K(d), st: dome(d) ? dome(d)[0] : null, floor: fl(d), prev: null, sales: null, small: sm(d), fest: { name: 'x', wd: wd(d), prev: pv } }, T); };
const lv = A.lv, wil = (x, y) => { const d = x.map((v, i) => v - y[i]).filter(v => v), n = d.length, o = d.map(Math.abs), s = [...o].sort((a, b) => a - b), rk = o.map(v => (s.indexOf(v) + s.lastIndexOf(v)) / 2 + 1), W = rk.reduce((q, r, i) => q + (d[i] > 0 ? r : 0), 0), lo = Math.min(W, n * (n + 1) / 2 - W); let c = new Map([[0, 1]]); for (const r of rk) { const m = new Map(c); for (const [k, v] of c) m.set(k + r, (m.get(k + r) || 0) + v); c = m; } let t = 0; for (const [k, v] of c) if (k <= lo) t += v; return Math.min(1, 2 * t / 2 ** n); };
const real = (d, q) => q === 'ppl' ? I.P[d].slice(7).map((v, i) => [(i + 7) * 60 + 30, v]) : I.C[d].map((v, i) => [i * 20, v]).slice(21, 71);
const sc = (r, d, q) => { const e = real(d, q).map(([t, v]) => [r[q][Math.round((t - 300) / 10)], v]); return { m: av(e.map(([p, a]) => Math.abs(p - a))), r: 100 * av(e.map(([p, a]) => Math.abs(p - a) / a)), l: 100 * av(e.map(([p, a]) => +(lv(p) === lv(a)))), hi: Math.max(...e.map(x => x[0])), top: Math.max(...e.map(x => x[1])) }; };
const out = [], say = s => { out.push(s); console.log(s); }, n0 = x => Math.round(x).toLocaleString('en');
say('야외 행사(88잔디마당) 날 하루 전 예상 시험. 07~23시, 앞 해 기록으로만 배움. 시위 인원이 섞인 2026년 6월 4일은 뺌');
const R = []; for (const y of [2025, 2026]) for (const [f, ds] of Object.entries(F[y])) for (const d of ds) R.push({ y, f, d, pair: !!(F[y - 1][f] || []).some(x => wd(x) === wd(d)), b: before(d), a: after(y, f, d) });
say('\n[사람 수]'); for (const r of R) { const b = sc(r.b, r.d, 'ppl'), a = sc(r.a, r.d, 'ppl'); say(`  ${r.d} ${(NAME[r.f] || [r.f])[0]}: 가장 많을 때 ${n0(b.top)}명, 전 ${n0(b.hi)}명(평균 오차 ${n0(b.m)}) → 후 ${n0(a.hi)}명(${n0(a.m)})`); }
for (const [n, g] of [['전체', () => 1], ['2025년', r => r.y === 2025], ['2026년', r => r.y === 2026], ['같은 축제·같은 요일 기록이 있는 날', r => r.pair], ['없는 날(축제 평균)', r => !r.pair]]) { const q = R.filter(g), b = q.map(r => sc(r.b, r.d, 'ppl')), a = q.map(r => sc(r.a, r.d, 'ppl')); say(`  ${n} ${q.length}일: 평균 오차 ${n0(av(b.map(x => x.m)))}명 (${av(b.map(x => x.r)).toFixed(1)}%) → ${n0(av(a.map(x => x.m)))}명 (${av(a.map(x => x.r)).toFixed(1)}%), 단계 맞음 ${av(b.map(x => x.l)).toFixed(0)}% → ${av(a.map(x => x.l)).toFixed(0)}%, 나아진 날 ${a.filter((x, i) => x.m < b[i].m).length}/${q.length}, p=${wil(b.map(x => x.m), a.map(x => x.m)).toPrecision(2)}`); }
say('\n[주차] 2025년 입출차 기록이 있는 축제 날'); { const q = R.filter(r => r.y === 2025 && hasC(r.d)), b = q.map(r => sc(r.b, r.d, 'car')), a = q.map(r => sc(r.a, r.d, 'car')); q.forEach((r, i) => say(`  ${r.d} ${NAME[r.f][0]}: 가장 많을 때 ${n0(b[i].top)}대, 전 ${n0(b[i].hi)}대(${n0(b[i].m)}) → 후 ${n0(a[i].hi)}대(${n0(a[i].m)})`)); say(`  전체 ${q.length}일: 평균 오차 ${n0(av(b.map(x => x.m)))}대 (${av(b.map(x => x.r)).toFixed(1)}%) → ${n0(av(a.map(x => x.m)))}대 (${av(a.map(x => x.r)).toFixed(1)}%), 나아진 날 ${a.filter((x, i) => x.m < b[i].m).length}/${q.length}, p=${wil(b.map(x => x.m), a.map(x => x.m)).toPrecision(2)}`); }
if (process.argv.includes('--write')) {
  const ev = Object.entries(NAME).map(([f, [k, re, t]]) => { const y = [2026, 2025].find(y => F[y][f]); return { k, re, y, t, ppl: Object.fromEntries(Object.entries(byWd(F[y][f])).map(([w, a]) => [w, r10(a)])) }; });
  const o = { v: '2024~2026년 88잔디마당 축제', days: Object.values(F).flatMap(Object.values).flat().length, ev, ppl: r10(pool(Object.keys(F), null)), car: carPool(null).map(Math.round) };
  fs.writeFileSync(path.join(ROOT, 'src/data/fest.json'), JSON.stringify(o) + '\n'); say(`\nsrc/data/fest.json 저장: 축제 ${ev.length}개, 평균은 ${o.days}일`);
}

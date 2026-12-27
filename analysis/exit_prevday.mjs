/* 공연 끝 시각을 전날 실제 퇴장 시각으로 바꾸면 끝날 무렵 사람 수 예상이 나아지는지 확인해요.
   같은 공연 둘째 날부터, 안내된 공연 시간 + 45분 대신 전날 사람이 빠져나간 시각(model.js exitLen)을 써요. 주차 예상은 바꾸지 않아요.
   지금 model.js를 두 번 돌려요. '전'은 exitLen을 끈 것(EXITP.need를 크게), '후'는 그대로. 2시간 앞 예상, 시작 150분 뒤부터 자정까지의 평균 오차예요.
   규칙의 값(off 50, gate 75)은 2026-11-27~12-26을 보고 골랐고, 12/27은 공연 전(01시)에 규칙을 고정한 뒤 채점했어요.

   node analysis/exit_prevday.mjs --days <파일> --shows <파일>   {날짜: /api/trend의 list}, /api/shows 응답(원자료 파일은 저장소에 올리지 않아요)
   node analysis/exit_prevday.mjs --base https://olltime.vercel.app */
import fs from 'node:fs';
await import('../gp.js'); await import('../model.js');
const O = globalThis.OLL, arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const base = arg('--base', 'https://olltime.vercel.app').replace(/\/$/, ''), get = async p => (await fetch(base + p)).json();
const FROM = '2026-11-27', TO = arg('--to', '2026-12-27'), all = arg('--days') ? JSON.parse(fs.readFileSync(arg('--days'), 'utf8')) : null;
O.addShows((arg('--shows') ? JSON.parse(fs.readFileSync(arg('--shows'), 'utf8')) : await get('/api/shows')).list);
const dates = [], by = {}; for (let t = Date.parse(FROM); t <= Date.parse(TO); t += 864e5) dates.push(new Date(t).toISOString().slice(0, 10));
for (const d of dates) { const l = all ? all[d] : (await get('/api/trend?day=' + d)).list; if (l && l.length > 200) by[d] = l; }
const av = a => a.reduce((s, x) => s + x, 0) / a.length, ev = d => (O.EVT[d] || []).find(e => e[0] === 'KSPO DOME');
const wil = (a, b) => { const d = a.map((x, i) => x - b[i]).filter(x => Math.abs(x) > 1e-6), n = d.length, A = d.map(Math.abs), r = A.map(v => Math.round(2 * (A.filter(u => u < v).length + (A.filter(u => u === v).length + 1) / 2))), T = r.reduce((s, x) => s + x, 0), W = r.reduce((s, x, i) => s + (d[i] > 0 ? x : 0), 0); let D = new Map([[0, 1]]); for (const x of r) { const q = new Map(D); for (const [k, c] of D) q.set(k + x, (q.get(k + x) || 0) + c); D = q; } let c = 0; for (const [k, v] of D) if (k <= Math.min(W, T - W)) c += v; return Math.min(1, 2 * c / 2 ** n); };
const need = O.EXITP.need, one = (d, on) => { O.EXITP.need = on ? need : 1e9; const R = O.run(by[d], { day: d, prev: by[O.carryPrev(d)] }), E = O.errors(R), st = ev(d)[1], f = (q, lo) => av(E[q].filter(x => x.m >= lo).map(x => x.e)); O.EXITP.need = need; return { len: R.exitLen, late: f('ppl', st + 150), all: f('ppl', 420), car: f('car', 420) }; };
const DS = Object.keys(by).filter(d => ev(d) && O.carryPrev(d) && by[O.carryPrev(d)]), A = DS.map(d => one(d, false)), B = DS.map(d => one(d, true));
console.log('날짜 | 공연 | 전날 퇴장(시작 뒤 분) | 끝날 무렵 사람 수 오차 전 → 후 | 하루 전 → 후');
DS.forEach((d, i) => console.log([d, ev(d)[3], B[i].len, Math.round(A[i].late) + ' → ' + Math.round(B[i].late), Math.round(A[i].all) + ' → ' + Math.round(B[i].all)].join(' | ')));
for (const [k, n] of [['late', '끝날 무렵 사람 수'], ['all', '하루 사람 수'], ['car', '하루 주차']]) { const a = A.map(x => x[k]), b = B.map(x => x[k]); console.log(`${n}: ${Math.round(av(a))} → ${Math.round(av(b))}, ${DS.length}일 중 나아짐 ${a.filter((v, i) => b[i] < v - 1).length} · 나빠짐 ${a.filter((v, i) => b[i] > v + 1).length}` + (k === 'car' ? '' : `, p=${wil(a, b).toFixed(3)}`)); }

/* 검증 기록 22번: 저장된 실측으로 예상의 바탕을 고친 것을 하루씩 빼고 시험해요.
   채점하는 날을 뺀 나머지 날로만 LIVE 표를 배우고(model.js learnLive), 그날을 사이트 식(run → errors) 그대로 다시 계산해
   2시간 전 예측과 실제(주차) 또는 추정(사람 수)을 비교해요. '전'은 고치기 전 model.js(git 커밋)를 그대로 불러 같은 날을 채점해요.

   node analysis/live_lodo.mjs --days <파일>             {날짜: /api/trend의 list} 파일(원자료 파일은 저장소에 올리지 않아요)
   node analysis/live_lodo.mjs --base https://olltime.vercel.app
   --to 2026-12-21 (마지막 날), --old 2b906c8 (고치기 전 커밋) */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const FROM = '2026-11-23', TO = arg('--to', '2026-12-21'), OLD = arg('--old', '2b906c8');
const repo = fs.readFileSync(path.join(ROOT, 'src/data/data.js'), 'utf8').match(/const SHOWS=(\[[\s\S]*?\]);\n/);
const SHOWS = new Function('return ' + repo[1])().map(x => ({ d: x.d, t: x.t, venue: x.venue, run: x.run, short: x.short || x.name || '' }));
const load = src => { const ctx = vm.createContext({ console, Date, Math, JSON, Number, String, Array, Object, Map, Set, isFinite, parseInt, parseFloat }); ctx.globalThis = ctx; vm.runInContext(fs.readFileSync(path.join(ROOT, 'gp.js'), 'utf8'), ctx); vm.runInContext(src, ctx); ctx.OLL.addShows(SHOWS); return ctx.OLL; };
const N = load(fs.readFileSync(path.join(ROOT, 'model.js'), 'utf8')), O = load(execSync(`git show ${OLD}:model.js`, { cwd: ROOT, encoding: 'utf8' }));

const dates = []; for (let t = Date.parse(FROM); t <= Date.parse(TO); t += 864e5) dates.push(new Date(t).toISOString().slice(0, 10));
const by = {};
if (arg('--days')) { const all = JSON.parse(fs.readFileSync(arg('--days'), 'utf8')); for (const d of dates) if (all[d]) by[d] = all[d]; }
else { const base = arg('--base', 'https://olltime.vercel.app').replace(/\/$/, ''); for (const d of dates) { const j = await (await fetch(`${base}/api/trend?day=${d}`)).json(); if (j.ok && j.list.length) by[d] = j.list; } }
const DS = Object.keys(by).sort();
const pv = d => { const p = O.carryPrev(d); return p && by[p] ? by[p] : null; };
const st = xs => xs.length ? { n: xs.length, mae: Math.round(xs.reduce((s, x) => s + x.e, 0) / xs.length), pct: +(xs.reduce((s, x) => s + x.e / x.a, 0) / xs.length * 100).toFixed(1) } : null;
const R = { old: {}, new: {} };
for (const d of DS) {
  const train = Object.fromEntries(DS.filter(x => x !== d).map(x => [x, by[x]]));
  if (O.learnLive) O.useLive(O.learnLive(train)); // 고치기 전 식에도 배운 표가 있으면 같은 방식(그날 빼고)으로 배워요
  R.old[d] = O.errors(O.run(by[d], { day: d, prev: pv(d) }));
  N.useLive(N.learnLive(train));
  R.new[d] = N.errors(N.run(by[d], { day: d, prev: pv(d) }));
}
/* 윌콕슨 부호 순위 검정(양쪽, 정확한 분포; 같은 값은 뺌) */
function wilcoxon(a, b) {
  const d = a.map((x, i) => x - b[i]).filter(x => x !== 0), n = d.length; if (!n) return null;
  const ab = d.map(Math.abs), rank = ab.map(v => { const lt = ab.filter(u => u < v).length, eq = ab.filter(u => u === v).length; return lt + (eq + 1) / 2; });
  const W = d.reduce((s, x, i) => s + (x > 0 ? rank[i] : 0), 0), r2 = rank.map(r => Math.round(r * 2)), tot = r2.reduce((s, x) => s + x, 0);
  let dist = new Map([[0, 1]]); for (const r of r2) { const nd = new Map(dist); for (const [k, c] of dist) nd.set(k + r, (nd.get(k + r) || 0) + c); dist = nd; }
  const all = 2 ** n, w2 = Math.round(W * 2), lo = Math.min(w2, tot - w2); let c = 0; for (const [k, v] of dist) if (k <= lo) c += v;
  return Math.min(1, 2 * c / all);
}
const G = [['전체', () => true], ['큰 공연 날', d => O.bigShow(d)], ['공연 없는 월~목', d => !O.bigShow(d) && O.clsOf(d) === 'wk'], ['공연 없는 금·토·일', d => !O.bigShow(d) && O.clsOf(d) !== 'wk']];
const out = [`하루씩 빼고 시험 (${DS[0]} ~ ${DS[DS.length - 1]}, ${DS.length}일, 고치기 전 = ${OLD})`];
for (const [kind, nm, u] of [['car', '주차 2시간 전 예측', '대'], ['ppl', '사람 수 2시간 전 예측', '명']]) {
  out.push('', nm);
  for (const [g, f] of G) {
    const ds = DS.filter(f).filter(d => R.old[d][kind].length && R.new[d][kind].length); if (!ds.length) continue;
    const a = st(ds.flatMap(d => R.old[d][kind])), b = st(ds.flatMap(d => R.new[d][kind]));
    const da = ds.map(d => st(R.old[d][kind]).mae), db = ds.map(d => st(R.new[d][kind]).mae), p = wilcoxon(da, db);
    out.push(`  ${g} ${ds.length}일: ${a.mae}${u} (${a.pct}%) → ${b.mae}${u} (${b.pct}%) · 나아진 날 ${da.filter((x, i) => db[i] < x).length}, 나빠진 날 ${da.filter((x, i) => db[i] > x).length}` + (p == null ? ' · 바뀐 날 없음' : ` · 부호 순위 검정 p=${p < 0.001 ? p.toExponential(1) : p.toFixed(3)}`));
  }
  out.push('  날별: ' + DS.map(d => { const a = st(R.old[d][kind]), b = st(R.new[d][kind]); return a && b ? `${d.slice(5)} ${a.mae}→${b.mae}` : null; }).filter(Boolean).join(', '));
}
for (const v of ['old', 'new']) { let fa = 0; for (const d of DS) for (const x of R[v][d].car) if (x.f >= 1980 && x.a < 1980) fa++; out.push(`'만차 예상'(1,980대 이상)인데 실제는 그 밑이었던 칸 (${v === 'old' ? '전' : '후'}): ${fa}`); }
console.log(out.join('\n'));

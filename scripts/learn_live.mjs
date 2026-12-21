/* 저장된 실측으로 model.js의 LIVE 줄(주차 새벽 바닥, 날 종류별로 남는 차이, 공연 없는 월~목 사람 수 차이)을 다시 만들어요.
   배우는 식은 model.js의 learnLive 하나뿐이고, 이 스크립트는 기록을 모아 넘기고 그 줄만 고쳐 써요.

   node scripts/learn_live.mjs                      올타임 /api/trend에서 2026-11-23부터 어제(한국 시간)까지 읽어서 고침
   node scripts/learn_live.mjs --base <주소>          다른 주소의 /api/trend에서 읽음
   node scripts/learn_live.mjs --days <파일>          {날짜: /api/trend의 list} 파일에서 읽음(원자료 파일은 저장소에 올리지 않아요)
   node scripts/learn_live.mjs --to 2026-12-21       이 날짜까지만 씀
   node scripts/learn_live.mjs --check              고치지 않고 지금 줄과 같은지만 봄(다르면 종료 코드 1) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const has = k => process.argv.includes(k);
await import(path.join(ROOT, 'gp.js')); await import(path.join(ROOT, 'model.js'));
const OLL = globalThis.OLL;

const FROM = '2026-11-23';
const kstToday = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const TO = arg('--to', new Date(Date.parse(kstToday) - 864e5).toISOString().slice(0, 10));
const dates = []; for (let t = Date.parse(FROM); t <= Date.parse(TO); t += 864e5) dates.push(new Date(t).toISOString().slice(0, 10));

/* 큰 공연 날 판정: model.js에 적어 둔 일정 + 저장소의 공연 일정(src/data/data.js). 주소에서 읽을 때는 /api/shows(누리집 일정)도 더해요 */
const repo = fs.readFileSync(path.join(ROOT, 'src/data/data.js'), 'utf8').match(/const SHOWS=(\[[\s\S]*?\]);\n/);
if (repo) OLL.addShows(new Function('return ' + repo[1])().map(x => ({ d: x.d, t: x.t, venue: x.venue, run: x.run, short: x.short || x.name || '' })));
let D = {};
if (arg('--days')) {
  const all = JSON.parse(fs.readFileSync(arg('--days'), 'utf8'));
  for (const d of dates) if (all[d]) D[d] = all[d];
} else {
  const base = (arg('--base', 'https://olltime.vercel.app')).replace(/\/$/, '');
  try { const sh = await (await fetch(`${base}/api/shows?from=${FROM.slice(0, 7)}-01&months=${(+TO.slice(0, 4) - +FROM.slice(0, 4)) * 12 + (+TO.slice(5, 7) - +FROM.slice(5, 7)) + 1}`, { signal: AbortSignal.timeout(15000) })).json(); if (sh.ok) OLL.addShows(sh.list); } catch (e) { console.log('(누리집 공연 일정을 받지 못해 저장소 일정만 써요)'); }
  for (const d of dates) {
    const r = await fetch(`${base}/api/trend?day=${d}`, { signal: AbortSignal.timeout(15000) });
    const j = r.ok ? await r.json() : null;
    if (j && j.ok && j.list && j.list.length) D[d] = j.list; else console.log(`${d}: 읽지 못함 (${r.status})`);
  }
}

const L = OLL.learnLive(D);
const line = 'const LIVE=' + JSON.stringify(L) + ';';
const file = path.join(ROOT, 'model.js'), src = fs.readFileSync(file, 'utf8'), cur = src.match(/^const LIVE=.*;$/m);
if (!cur) { console.error('model.js에서 LIVE 줄을 찾지 못했어요'); process.exit(2); }
const nz = a => a.filter(v => v != null).length;
console.log(`읽은 날 ${Object.keys(D).length}일, 배운 날 ${L.days}일 (${L.v}), 새벽 바닥 ${L.fl}대`);
console.log(`주차 칸 수: 월~목 ${nz(L.car.wk.a)}, 금·토·일 ${nz(L.car.etc.a)}, 공연 날 ${nz(L.car.show.a)} · 사람 수(월~목) ${nz(L.ppl.wk.a)}`);
if (has('--check')) { const same = cur[0] === line; console.log(same ? 'model.js의 LIVE 줄과 같아요' : 'model.js의 LIVE 줄과 달라요'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, src.replace(cur[0], () => line));
console.log('model.js의 LIVE 줄을 고쳤어요');

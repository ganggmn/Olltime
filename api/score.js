/* GET /api/score: 쌓인 실제 값으로 '2시간 앞서 낸 예상'을 날마다 다시 채점해요.
   ?days=7(1~14) &end=YYYY-MM-DD(기본 오늘) &win=분 &dn=명 &dp=% &k=배 &stale=분 &gap=분  ← 기준(운영자가 정함, 비우면 안 씀)
   계산은 model.js의 scoreDays 하나로 해요. 같은 기록(/api/trend)과 같은 파일로 누구나 같은 숫자를 낼 수 있어요(analysis/live_score.mjs). */
/* GET /api/score?view=alerts&day=YYYY-MM-DD: 그날 운영판 '지금 알림' 기록.
   recorded = 수집 함수가 5분마다 예측 기록(forecast_log, 고치기·지우기 막힘)에 남긴 그때의 알림(2026-11-30부터).
   replay   = 저장된 5분 원자료(samples)로 그 시각까지의 값만 써서 운영판 식(model.js opsAlerts)을 다시 돌린 알림. 기록이 생기기 전 날짜의 복구용이에요.
              운영자가 화면에서 바꾼 시간표·관객 수와 그때의 코드 차이는 반영되지 않아요.
   errors   = 수집 기록(collect_log)에 남은 '값을 못 받음'(운영판 '오류'와 같은 식).
   rec      = &raw=1일 때만: 5분 칸마다 기록된 알림 그대로 [[분, [알림…]], …]. 시뮬레이션이 '그때 기록'을 옆에 놓을 때 씀.
   log      = 그 수집 기록 원본([분, 서울시, 주차] 받은 결과·못 받은 이유). 시뮬레이션이 저장 기록으로 돌릴 때 운영판 '오류'를 똑같이 내려고 씀.
   runs     = 화면에 보일 하루 목록: 첫 기록 전 시각은 replay, 그 뒤는 recorded. 묶음마다 rec(기록에서 온 5분 칸 수)와 n(전체 칸 수). */
import '../gp.js';
import '../model.js';
import { fetchShows, monthsFrom } from './_shows.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(200).json({ ok: false, note: '저장소가 아직 연결되지 않았어요' });
  }
  const q = req.query || {};
  const OLL = globalThis.OLL;
  if (q.view === 'alerts') return alertsView(req, res, SUPABASE_URL.replace(/\/$/, ''), SUPABASE_SERVICE_KEY, OLL);
  const kst = new Date(Date.now() + 9 * 3600e3);
  const end = /^\d{4}-\d{2}-\d{2}$/.test(String(q.end || '')) ? q.end : kst.toISOString().slice(0, 10);
  const days = Math.min(14, Math.max(1, Math.round(Number(q.days) || 7)));
  const rules = OLL.cleanRules(q);
  const list = [];
  for (let i = days - 1; i >= 0; i--) list.push(new Date(Date.parse(end + 'T00:00:00Z') - i * 864e5).toISOString().slice(0, 10));
  const base = SUPABASE_URL.replace(/\/$/, '');
  const one = async day => {
    const from = new Date(`${day}T00:00:00+09:00`).toISOString(), to = new Date(Date.parse(from) + 864e5).toISOString();
    const r = await fetch(`${base}/rest/v1/samples?select=ts,parking,ppl_lo,ppl_hi,lvl&ts=gte.${encodeURIComponent(from)}&ts=lt.${encodeURIComponent(to)}&order=ts.asc&limit=400`, {
      headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` }, signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()).map(x => [Math.round((Date.parse(x.ts) - Date.parse(from)) / 60000), x.parking, x.ppl_lo, x.ppl_hi, x.lvl]);
  };
  /* 수집 기록(실패한 이유). 표가 없거나 읽지 못하면 빈 목록으로 두고 채점은 계속해요 */
  const logOf = async day => {
    const from = new Date(`${day}T00:00:00+09:00`).toISOString(), to = new Date(Date.parse(from) + 864e5).toISOString();
    try {
      const r = await fetch(`${base}/rest/v1/collect_log?select=ts,city,parking&ts=gte.${encodeURIComponent(from)}&ts=lt.${encodeURIComponent(to)}&order=ts.asc&limit=400`, { headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) return [];
      return (await r.json()).map(x => ({ m: Math.round((Date.parse(x.ts) - Date.parse(from)) / 60000), city: x.city, parking: x.parking }));
    } catch (e) { return []; }
  };
  try {
    /* 공연 일정(큰 공연 날 판정에 씀): 올림픽공원 누리집에서 읽어 와 더함. 못 받으면 model.js에 적어 둔 일정만으로 채점 */
    const ym = [...new Set(list.map(d => d.slice(0, 7)))].sort(), sh = await fetchShows(monthsFrom(ym[0] + '-01', Math.min(2, ym.length)), 5000).catch(() => ({ list: [], months: [], failed: [] }));
    OLL.addShows(sh.list);
    const [rows, lg] = await Promise.all([Promise.all(list.map(one)), Promise.all(list.map(logOf))]);
    const byDay = {}, logs = {}, untils = {};
    const today = kst.toISOString().slice(0, 10), nowMin = Math.floor((kst.getUTCHours() * 60 + kst.getUTCMinutes()) / 5) * 5 - 5;
    list.forEach((d, i) => { if (rows[i].length) { byDay[d] = rows[i]; logs[d] = lg[i]; if (d === today) untils[d] = Math.max(0, nowMin); } });
    const out = OLL.scoreDays(byDay, rules, logs, untils);
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ ok: true, end, asked: days, shows: { months: sh.months, failed: sh.failed }, ...out });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ ok: false, note: '저장소를 읽지 못했어요' });
  }
}

async function alertsView(req, res, base, key, OLL) {
  const q = req.query || {}, H = { apikey: key, Authorization: `Bearer ${key}` }, kst = new Date(Date.now() + 9 * 3600e3);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(q.day || '')) ? q.day : kst.toISOString().slice(0, 10);
  const from = new Date(`${day}T00:00:00+09:00`).toISOString(), to = new Date(Date.parse(from) + 864e5).toISOString(), rng = `ts=gte.${encodeURIComponent(from)}&ts=lt.${encodeURIComponent(to)}`;
  const mOf = t => Math.round((Date.parse(t) - Date.parse(from)) / 60000);
  try {
    const sh = await fetchShows(monthsFrom(day.slice(0, 7) + '-01', 1), 5000).catch(() => ({ list: [] }));
    OLL.addShows(sh.list);
    const get = async (path, ms) => { const r = await fetch(`${base}/rest/v1/${path}`, { headers: H, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
    const [smp, fl, lg] = await Promise.all([
      get(`samples?select=ts,parking,ppl_lo,ppl_hi,lvl&${rng}&order=ts.asc&limit=400`, 8000),
      get(`forecast_log?select=slot_ts,payload->alerts&day=eq.${day}&order=slot_ts.asc&limit=400`, 8000).catch(() => []),
      get(`collect_log?select=ts,city,parking&${rng}&order=ts.asc&limit=400`, 6000).catch(() => [])
    ]);
    const list = smp.map(x => [mOf(x.ts), x.parking, x.ppl_lo, x.ppl_hi, x.lvl]), shows = OLL.opsShows(day);
    const rec = fl.filter(x => Array.isArray(x.alerts)).map(x => [mOf(x.slot_ts), x.alerts]);
    const rep = list.map((r, i) => [r[0], OLL.opsAlerts(list.slice(0, i + 1), { day, shows })]);
    const log = lg.map(x => ({ m: mOf(x.ts), city: x.city, parking: x.parking }));
    const errors = list.length ? OLL.board(OLL.run(list, { day }), [], log, {}, 1435).error : [];
    const first = rec.length ? rec[0][0] : Infinity;
    const merged = rep.filter(x => x[0] < first).map(([m, a]) => [m, a.map(x => ({ ...x, text: OLL.opsText(x), src: 'r' }))]).concat(rec.map(([m, a]) => [m, a.map(x => ({ ...x, src: 'f' }))]));
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      ok: true, day, shows: shows.map(x => ({ v: x.v, nm: x.nm, s: OLL.hm(x.s), e: OLL.hm(x.e) })),
      recorded: { slots: rec.length, runs: OLL.alertRuns(rec) },
      replay: { slots: rep.length, runs: OLL.alertRuns(rep) },
      errors,
      log,
      ...(q.raw === '1' ? { rec } : {}),
      runs: OLL.alertRuns(merged)
    });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ ok: false, note: '저장소를 읽지 못했어요' });
  }
}

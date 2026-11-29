/* 공연 일정: 올림픽공원 누리집 '일정안내'를 한 시간에 한 번 읽어 날짜별 시작 시각으로 풀어 줘요.
   이 일정안내는 공공데이터포털에 한국체육산업개발이 개방한 「한국체육산업개발주식회사_올림픽공원 대관정보」(15015212, 오픈API·LINK형)가
   가리키는 원본이에요.
   GET /api/shows            오늘이 든 달부터 석 달(큰 공연장 세 곳)
   GET /api/shows?from=2026-11-01&months=2
   GET /api/shows?all=1      작은 공연장까지 모두 + 날짜별로 겹치는 행사(overlap)
   GET /api/shows?view=perf  문화공공데이터광장 공연정보(API_CCA_144)와 대조: 같은 번호 수, 공연 시간 채울 회차(fill), 누리집에 없는 공연(onlyPerf)
   못 읽은 공연은 skipped에, 못 받은 달은 failed에 이유와 함께 남겨요. 한 달도 못 받으면 502. */
import { fetchShows, monthsFrom, overlapByDay } from './_shows.js';
import { SOURCE } from './_showsSource.js';
import { fetchPerf, crossCheck, PERF_SOURCE } from './_perf.js';
const lastDay = ym => { const y = +ym.slice(0, 4), m = +ym.slice(4, 6); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
async function perfView(req, res, today) {
  const key = process.env.KCISA_KEY_PERF;
  if (!key) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(503).json({ ok: false, note: '공연정보 키가 아직 연결되지 않았어요' }); }
  const hide = t => String(t).split(key).join('***').split(encodeURIComponent(key)).join('***');
  const [p, s] = await Promise.allSettled([fetchPerf(key), fetchShows(monthsFrom(today, 3), 7000)]);
  if (p.status !== 'fulfilled') { res.setHeader('Cache-Control', 's-maxage=120'); const e = p.reason; return res.status(502).json({ ok: false, note: '공연정보를 받아 오지 못했어요', why: e && e.name === 'TimeoutError' ? '응답 시간 초과' : hide(e && e.message || '연결 실패').slice(0, 60) }); }
  if (s.status !== 'fulfilled' || !s.value.months.length) { res.setHeader('Cache-Control', 's-maxage=120'); return res.status(502).json({ ok: false, note: '누리집 일정을 받아 오지 못했어요' }); }
  const until = lastDay(s.value.months[s.value.months.length - 1]);
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  return res.status(200).json({ ok: true, source: PERF_SOURCE, site_source: SOURCE, read_at: new Date().toISOString(), until, ...crossCheck(s.value.list, p.value, today, until) });
}
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const q = req.query || {}, today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  if (q.view === 'perf') return perfView(req, res, today);
  const from = /^\d{4}-\d{2}-\d{2}$/.test(q.from || '') ? q.from : today, n = Math.max(1, Math.min(4, parseInt(q.months, 10) || 3));
  const all = q.all === '1';
  const out = await fetchShows(monthsFrom(from, n), 7000, { all });
  if (!out.months.length) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ ok: false, error: '공연 일정을 받아 오지 못했어요', failed: out.failed }); }
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  const body = { ok: true, source: SOURCE, read_at: new Date().toISOString(), months: out.months, failed: out.failed, list: out.list, skipped: out.skipped };
  if (all) body.overlap = overlapByDay(out.list);
  return res.status(200).json(body);
}

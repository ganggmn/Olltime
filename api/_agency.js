/* GET /api/agency (= /api/parking?view=agency): 한국체육산업개발 개방 데이터만으로 지금 상황을 알려 줘요(대체 모드).
   서울시 실시간 인구(/api/now)나 생활인구 자료를 못 받을 때 화면이 이 값으로 넘어가요. 서울시·KT 키가 없어도 돌아요.
   사람 수는 내지 않아요: 주차 대수에 계수를 곱해 사람 수를 세지 않는다는 원칙 그대로, 차는 차로, 공연은 공연으로만 알려요.
     park   : 올림픽공원 동2·남2·북2문 주차장에 지금 있는 차 대수(실시간 주차현황, 공공데이터포털 15168686)
     shows  : 오늘 공원 안 행사(누리집 일정안내 = 공공데이터포털 15015212 대관정보 원본), 큰 공연장 여부 표시
     stage  : 위 두 값으로 낸 지금 상태(model.js의 fbStage) = 주차 단계 + 지금 걸린 공연 시간대(입장·공연 중·퇴장)
   응답은 5분 동안 CDN에 저장해요. */
import '../gp.js';
import '../model.js';
import { kspoParking, why } from './_nearby.js';
import { fetchShows, monthsFrom, overlapByDay, venueOf } from './_shows.js';
import { SOURCE as SHOWS_SOURCE } from './_showsSource.js';

export default async function handler(req, res) {
  const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  const [p, s] = await Promise.allSettled([kspoParking(), fetchShows(monthsFrom(today, 1), 7000, { all: true })]);
  const showsOk = s.status === 'fulfilled' && s.value.months.length > 0;
  if (p.status !== 'fulfilled' && !showsOk) {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ ok: false, mode: 'agency', park: { err: why(p.reason) }, shows: { err: '공연 일정을 받아 오지 못했어요' } });
  }
  const todays = showsOk ? s.value.list.filter(x => x.d === today) : [];
  const ov = overlapByDay(todays)[0] || { venues: 0, big: 0, list: [] };
  const k = new Date(Date.now() + 9 * 36e5), m = k.getUTCHours() * 60 + k.getUTCMinutes();
  const stage = globalThis.OLL.fbStage({ sum: p.status === 'fulfilled' ? p.value : null, m, shows: todays.filter(x => !x.small).map(x => ({ venue: x.venue, t: x.t, run: x.run, name: x.short || x.name })) });
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  return res.status(200).json({
    ok: true, mode: 'agency', day: today, at: new Date().toISOString(), stage,
    people: null, people_note: '서울시 실시간 인구를 쓰지 않는 모드예요. 사람 수는 내지 않아요.',
    park: p.status === 'fulfilled' ? { sum: p.value, source: '한국체육산업개발 올림픽공원 실시간 주차현황(공공데이터포털 15168686)' } : { sum: null, err: why(p.reason) },
    shows: showsOk
      ? { venues: ov.venues, big: ov.big, list: todays.map(x => ({ t: x.t, venue: x.venue, name: x.short || x.name, big: !!venueOf(x.venue) })), source: SHOWS_SOURCE }
      : { venues: null, list: [], err: '공연 일정을 받아 오지 못했어요' }
  });
}

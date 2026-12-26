/* 사전으로 못 옮긴 글을 위한 규칙 — 방향 안내, 역·방면, 장소 이름, 단위.
   RULES는 글 전체가 맞을 때만, PHR(문구)와 WORDS(낱말)는 마지막에 글 안에서 바꿔요. */
(() => {
  const W = window;
  const DIR = { 북: ['north', '北', '北'], 남: ['south', '南', '南'], 동: ['east', '东', '東'], 서: ['west', '西', '西'], 북동: ['northeast', '东北', '北東'], 북서: ['northwest', '西北', '北西'], 남동: ['southeast', '东南', '南東'], 남서: ['southwest', '西南', '南西'] };
  const k = L => ({ en: 0, zh: 1, ja: 2 })[L];
  const place = (x, L, tr, h) => (h.isStn(x.replace(/역$/, '')) && /역$/.test(x)) ? h.stn(x.replace(/역$/, '')) : h.isStn(x) ? h.stnName(x) : tr(x);
  W.OLLI18N_RULES = [
    /* 걷는 길 안내: (오른/왼쪽으로 꺾어) 북동쪽으로 약 150m */
    [/^(?:(오른|왼)쪽으로 꺾어 )?(북동|북서|남동|남서|북|남|동|서)쪽으로 약 ([\d,]+)m$/, (m, L) => {
      const d = DIR[m[2]][k(L)], n = m[3];
      if (L === 'en') return (m[1] ? `Turn ${m[1] === '오른' ? 'right' : 'left'}, then ` : 'Go ') + `${d} about ${n} m`;
      if (L === 'zh') return (m[1] ? (m[1] === '오른' ? '右转后' : '左转后') : '') + `向${d}约${n}米`;
      return (m[1] ? (m[1] === '오른' ? '右に曲がり' : '左に曲がり') : '') + `${d}へ約${n}m`;
    }],
    /* 열차 행선지: 개화행 */
    [/^([가-힣0-9]+)행( 급행)?$/, (m, L, tr, h) => h.isStn(m[1]) ? [`To ${h.stnName(m[1])}${m[2] ? ' (Express)' : ''}`, `开往${h.stnName(m[1])}${m[2] ? '（急行）' : ''}`, `${h.stnName(m[1])}行き${m[2] ? '（急行）' : ''}`][k(L)] : null],
    /* 방면: 둔촌동 방면 */
    [/^(.+) 방면$/, (m, L, tr, h) => { const x = place(m[1], L, tr, h); return [`Toward ${x}`, `${x}方向`, `${x}方面`][k(L)]; }],
    /* 환승역 목록: 환승 구로, 영등포, 노량진 */
    [/^환승 ([가-힣0-9]+(?:, [가-힣0-9]+)*)$/, (m, L, tr, h) => { const n = m[1].split(', ').map(x => h.stnName(x)); return [`Transfer at ${n.join(', ')}`, `换乘：${n.join('、')}`, `乗り換え：${n.join('、')}`][k(L)]; }],
    /* 앞에 붙은 쉼표 */
    [/^, (.+)$/, (m, L, tr) => { const x = tr(m[1]); return x === m[1] ? null : (L === 'en' ? ', ' : '，') + x; }],
    /* 찾는 역이 없을 때: '...' 없음 */
    [/^'(.+)' 없음$/, (m, L) => [`No match for '${m[1]}'`, `未找到“${m[1]}”`, `「${m[1]}」は見つかりません`][k(L)]],
    /* 공원 안 장소: ○○ 근처·부근·주변 */
    [/^(.+) (근처|부근|주변)$/, (m, L, tr) => { const x = tr(m[1]); return x === m[1] ? null : [`Near ${x}`, `${x}附近`, `${x}付近`][k(L)]; }],
    /* ○○ 도착 · ○○ 출발 · ○○ 화장실 */
    [/^(.+) 도착$/, (m, L, tr, h) => { const x = place(m[1], L, tr, h); return x === m[1] ? null : [`Arrive at ${x}`, `到达${x}`, `${x}到着`][k(L)]; }],
    [/^(.+) 출발$/, (m, L, tr, h) => { const x = place(m[1], L, tr, h); return x === m[1] ? null : [`Depart from ${x}`, `从${x}出发`, `${x}出発`][k(L)]; }],
    [/^(.+) 화장실$/, (m, L, tr) => { const x = tr(m[1]); return x === m[1] ? null : [`${x} restroom`, `${x}卫生间`, `${x}トイレ`][k(L)]; }],
    /* 시간 막대 칸 설명: 05:00–06:00 주차 여유 (예상) */
    [/^(다음 날 )?(\d\d:\d\d–\d\d:\d\d) (주차 )?(여유|보통|약간 혼잡|혼잡|만차|자료 없음)( \(예상\))?$/, (m, L, tr) => {
      const lv = tr(m[4]);
      if (L === 'en') return `${m[1] ? 'Next day ' : ''}${m[2]} ${m[3] ? 'parking ' : 'people '}${lv.toLowerCase()}${m[5] ? ' (forecast)' : ''}`;
      if (L === 'zh') return `${m[1] ? '次日 ' : ''}${m[2]} ${m[3] ? '停车' : '人数'}${lv}${m[5] ? '（预计）' : ''}`;
      return `${m[1] ? '翌日 ' : ''}${m[2]} ${m[3] ? '駐車' : '人数'}${lv}${m[5] ? '（予測）' : ''}`;
    }],
    /* 공연장 시간대: KSPO DOME 공연 중 */
    [/^(KSPO DOME|올림픽홀|티켓링크 라이브 아레나|우리금융아트홀|뮤즈라이브|88잔디마당|핸드볼경기장) (공연 중|입장|퇴장)$/, (m, L, tr) => { const v = tr(m[1]), p = tr(m[2]); return L === 'en' ? `${v}: ${p.toLowerCase()}` : `${v} ${p}`; }],
    /* ○○에서 ○○ 시작 */
    [/^(.+)에서 (.+) 시작$/, (m, L, tr) => { const a = tr(m[1]), b = tr(m[2]); return a === m[1] && b === m[2] ? null : [`Start ${b} at ${a}`, `从${a}开始${b}`, `${a}から${b}を開始`][k(L)]; }],
    /* 공연 목록 단추: 12월 4일 (금) 19:00 공연 이름 방문 계획 짜기 */
    [/^(.+) 방문 계획 짜기$/, (m, L, tr) => [`Plan a visit: ${tr(m[1])}`, `制定访问计划：${tr(m[1])}`, `訪問プランを作る：${tr(m[1])}`][k(L)]],
    /* 공연 시각과 이름: 18:00 조용필 공연 시작 */
    [/^(\d\d:\d\d) (.+) 공연 시작$/, (m, L) => [`${m[1]} ${m[2]} show starts`, `${m[1]} ${m[2]} 演出开始`, `${m[1]} ${m[2]} 公演開始`][k(L)]],
    /* 역 이름만 */
    [/^([가-힣][가-힣0-9.·]*)$/, (m, L, tr, h) => h.isStn(m[1]) ? h.stnName(m[1]) : null],
  ];
  /* 지도 그림 안의 짧은 이름(English만, 나머지는 보통 이름) */
  W.OLLI18N_SVG = [
    ['몽촌토성', 'Mongchontoseong', '梦村土城', '夢村土城'],
    ['우리금융아트홀', 'Woori Art Hall', '友利艺术厅', 'ウリアートホール'],
    ['티켓링크 라이브 아레나', 'Ticketlink Arena', 'Ticketlink Arena', 'チケットリンクアリーナ'],
    ['세계평화의문', 'Peace Gate', '世界和平之门', '世界平和の門'],
    ['한성백제박물관', 'Baekje Museum', '首尔百济博物馆', 'ソウル百済博物館'],
    ['{G} #대', '{G} · # cars', '{G} #辆', '{G} #台'],
    ['몽촌해자', 'Moat', '梦村护城河', '夢村堀'],
    ['{S}', '{S}', '{S}', '{S}'],
  ];
  /* 자리가 좁은 곳(data-i18n="tab": 머리글 메뉴)의 짧은 이름 */
  W.OLLI18N_CTX = { tab: [
    ['방문 계획', 'Plan', '访问计划', '訪問プラン'],
    ['분실물', 'Lost & found', '失物招领', '落とし物'],
  ] };
  /* 글 안에서 바꾸는 문구 — 정규식 원문, English, 中文, 日本語 */
  W.OLLI18N_PHR = [
    ['(\\d+)시간 (\\d+)분', '$1 h $2 min', '$1小时$2分钟', '$1時間$2分'],
    ['(\\d+)시간', '$1 h', '$1小时', '$1時間'],
    ['(\\d+)분', '$1 min', '$1分钟', '$1分'],
    ['약 ', 'about ', '约', '約'],
    ['([\\d,]+)대', '$1 cars', '$1辆', '$1台'],
    ['([\\d,]+)명', '$1 people', '$1人', '$1人'],
    ['([\\d,]+)면', '$1 spaces', '$1个车位', '$1台分'],
    ['([\\d,]+)원', '₩$1', '$1韩元', '$1ウォン'],
    ['\\(민영\\)', ' (private)', '（民营）', '（民営）'],
    ['\\(구\\)', ' (district-run)', '（区营）', '（区営）'],
    [' ?주차장', ' parking', '停车场', '駐車場'],
    ['유료', ' paid', '收费', '有料'],
    [' ?화장실', ' restroom', '卫生间', 'トイレ'],
    [' ?안내센터', ' Information Center', '服务中心', '案内センター'],
    [' ?벤치', ' bench', '长椅', 'ベンチ'],
    [' ?산책로', ' walking trail', '散步路', '散策路'],
    ['\\(([^)]*) 내\\)', '(in $1)', '（$1内）', '（$1内）'],
  ];
  /* 이름 — 한국어, English, 中文, 日本語 (긴 것부터 바꿔요) */
  W.OLLI18N_WORDS = [
    ['올림픽공원', 'Olympic Park', '奥林匹克公园', 'オリンピック公園'],
    ['몽촌토성', 'Mongchontoseong Fortress', '梦村土城', '夢村土城'],
    ['몽촌해자', 'Mongchon Moat', '梦村护城河', '夢村堀'],
    ['몽촌둘레길', 'Mongchon Dulle-gil Trail', '梦村环路', '夢村トゥルレギル'],
    ['몽촌정 팔각정', 'Mongchonjeong Pavilion', '梦村亭八角亭', '夢村亭（八角亭）'],
    ['역사문화길', 'History & Culture Trail', '历史文化路', '歴史文化の道'],
    ['토성언덕길', 'Fortress Hill Trail', '土城山坡路', '土城の丘の道'],
    ['나홀로나무', 'Lone Tree', '孤独树', '一本木'],
    ['잔디마당', ' Lawn', '草坪', '芝生広場'],
    ['88호수', '88 Lake', '88湖', '88湖'],
    ['평화의광장', 'Peace Plaza', '和平广场', '平和の広場'],
    ['만남의광장', 'Mannam Plaza', '相会广场', '出会いの広場'],
    ['세계평화의문', 'World Peace Gate', '世界和平之门', '世界平和の門'],
    ['서울백제어린이박물관', "Seoul Baekje Children's Museum", '首尔百济儿童博物馆', 'ソウル百済子ども博物館'],
    ['한성백제박물관', 'Seoul Baekje Museum', '首尔百济博物馆', 'ソウル百済博物館'],
    ['소마미술관', 'SOMA Museum of Art', 'SOMA美术馆', 'SOMA美術館'],
    ['우리금융아트홀', 'Woori Financial Art Hall', '友利金融艺术厅', 'ウリ金融アートホール'],
    ['티켓링크 라이브 아레나', 'Ticketlink Live Arena', 'Ticketlink Live Arena', 'チケットリンク・ライブアリーナ'],
    ['올림픽홀', 'Olympic Hall', '奥林匹克大厅', 'オリンピックホール'],
    ['뮤즈라이브', 'MUSE LIVE', 'MUSE LIVE', 'MUSE LIVE'],
    ['올림픽회관', 'Olympic Center', '奥林匹克会馆', 'オリンピック会館'],
    ['파크텔', 'Parktel', 'Parktel酒店', 'パークテル'],
    ['피크닉장', 'Picnic Area', '野餐区', 'ピクニック場'],
    ['곰말다리', 'Gommal Bridge', 'Gommal桥', 'コムマル橋'],
    ['한얼교', 'Haneol Bridge', 'Haneol桥', 'ハンオル橋'],
    ['국기광장', 'Flag Plaza', '国旗广场', '国旗広場'],
    ['야생화 단지', 'Wildflower Garden', '野花园', '野草園'],
    ['테니스장', 'Tennis Courts', '网球场', 'テニスコート'],
    ['지구촌 공원', 'Global Village Park', '地球村公园', '地球村公園'],
    ['지구촌공원', 'Global Village Park', '地球村公园', '地球村公園'],
    ['호숫길', 'Lakeside Path', '湖边小路', '湖畔の道'],
    ['세븐일레븐', '7-Eleven', '7-Eleven', 'セブン-イレブン'],
    ['잔디광장', 'Lawn Plaza', '草坪广场', '芝生広場'],
  ];
})();
/* 사전 1: 머리글·지금·방문 계획·분실물 — [한국어 틀, English, 中文, 日本語] */
(window.OLLI18N_DICT = window.OLLI18N_DICT || []).push(
  /* 낱개 표시 */
  ['{D}', '{D}', '{D}', '{D}'], ['{G}', '{G}', '{G}', '{G}'], ['{S}', '{S}', '{S}', '{S}'], ['{L}', '{L}', '{L}', '{L}'], ['{D} #', '{D} #', '{D} #', '{D} #'],
  /* 머리글·바닥글 */
  ['본문 바로가기', 'Skip to content', '跳到正文', '本文へ移動'],
  ['주요 메뉴', 'Main menu', '主菜单', 'メインメニュー'],
  ['올타임', 'Olltime', 'Olltime', 'Olltime'],
  ['올타임 올림픽공원', 'Olltime · Olympic Park', 'Olltime · 奥林匹克公园', 'Olltime · オリンピック公園'],
  ['지금', 'Now', '现在', 'いま'],
  ['방문 계획', 'Plan a visit', '访问计划', '訪問プラン'],
  ['분실물', 'Lost & found', '失物招领', '落とし物'],
  ['운영·검증', 'Ops & validation', '运营·验证', '運営・検証'],
  ['동기화 중', 'Syncing', '同步中', '同期中'],
  ['최신 동기화 #', 'Updated #', '更新于 #', '#更新'],
  ['· 최신 동기화 #', '· Updated #', '· 更新于 #', '· #更新'],
  ['대체 모드', 'Backup mode', '备用模式', '代替モード'],
  ['방문객', 'Visitors', '访客', '来園者'],
  ['약관', 'Policies', '条款', '規約'],
  ['개인정보 처리방침', 'Privacy policy', '隐私政策', 'プライバシーポリシー'],
  ['이용약관', 'Terms of use', '使用条款', '利用規約'],
  ['공연 날 시간표', 'Show-day timetable', '演出日时间表', '公演日タイムテーブル'],
  ['예측 정확도', 'Forecast accuracy', '预测准确度', '予測精度'],
  ['검증 기록', 'Validation log', '验证记录', '検証記録'],
  ['사용한 데이터', 'Data used', '使用的数据', '使用データ'],
  ['전체 목록', 'Full list', '完整列表', '一覧'],
  ['자바스크립트 필요', 'JavaScript required', '需要JavaScript', 'JavaScriptが必要です'],
  ['한국체육산업개발(주) 공공데이터 활용 경진대회 출품작 · 올림픽공원 공식 서비스 아님', 'Entry to the KSPO & Co. Public Data Contest · Not an official Olympic Park service', '韩国体育产业开发（株）公共数据活用大赛参赛作品 · 非奥林匹克公园官方服务', '韓国体育産業開発（株）公共データ活用コンテスト応募作品 · オリンピック公園の公式サービスではありません'],
  ['서울시 # 측정 · #분 늦게 공개돼요', 'Seoul measured at # · published # min later', '首尔市 # 测量 · 延迟#分钟公布', 'ソウル市 #測定 · #分遅れて公開'],
  ['출처: 한국체육산업개발(주) · 서울특별시 공공데이터 · 서울교통공사 · 공공데이터포털 · 공연예술통합전산망(KOPIS) · 카카오맵 · © OpenStreetMap 기여자 ·', 'Sources: KSPO & Co. · Seoul Open Data · Seoul Metro · Public Data Portal · KOPIS · Kakao Map · © OpenStreetMap contributors ·', '来源：韩国体育产业开发（株）· 首尔市公共数据 · 首尔交通公社 · 公共数据门户 · 演出艺术综合信息网（KOPIS）· Kakao地图 · © OpenStreetMap贡献者 ·', '出典：韓国体育産業開発（株）· ソウル特別市公共データ · ソウル交通公社 · 公共データポータル · 公演芸術統合電算網（KOPIS）· カカオマップ · © OpenStreetMap貢献者 ·'],
  ['언어', 'Language', '语言', '言語'],
  /* 지금: 첫 줄 */
  ['오늘은 여유롭게', 'A relaxed day', '今天很宽松', '今日はゆったり'],
  ['산책하기 좋은 날이에요', 'Good for a walk', '适合散步', '散歩日和です'],
  ['주차장은 만차가 예상돼요', 'Parking is expected to be full', '停车场预计会满', '駐車場は満車が予想されます'],
  ['오늘은 공연 일정으로', 'Shows on today', '今天有演出', '今日は公演があり'],
  ['혼잡해요', 'so it gets crowded', '会比较拥挤', '混雑します'],
  ['오늘은 공휴일이에요', "It's a public holiday", '今天是公休日', '今日は祝日です'],
  ['피크닉 어때요?', 'How about a picnic?', '去野餐怎么样？', 'ピクニックはいかが？'],
  ['오늘은 눈이 내려요', "It's snowing today", '今天下雪', '今日は雪です'],
  ['커피 한 잔 어때요?', 'How about a coffee?', '来杯咖啡怎么样？', 'コーヒーはいかが？'],
  ['오늘은 많이 추워요', "It's very cold today", '今天很冷', '今日はとても寒いです'],
  ['실내 구경 어때요?', 'How about something indoors?', '去室内参观怎么样？', '屋内の見学はいかが？'],
  ['오늘은 맘껏', 'Enjoy a good', '今天尽情', '今日は思いきり'],
  ['휴식을 즐겨봐요', 'rest today', '享受休息吧', '休息を楽しみましょう'],
  ['오늘은 미세먼지가 나빠요', 'Fine dust is bad today', '今天细颗粒物较差', '今日はPMが悪いです'],
  ['산책은 짧게 다녀오세요', 'Keep walks short', '散步请短一些', '散歩は短めに'],
  ['오늘은 실내 구경하기', 'A good day', '今天适合', '今日は屋内見学に'],
  ['좋은 날이에요', 'for indoor visits', '室内参观', 'ぴったりの日です'],
  ['오늘은 잠깐', 'How about', '今天出去', '今日は少し'],
  ['걷는 거 어때요?', 'a short walk?', '走走怎么样？', '歩いてみませんか？'],
  ['오늘은 혼잡하니', "It's crowded today,", '今天拥挤，', '今日は混雑するので'],
  ['안전에 유의하세요', 'please take care', '请注意安全', '安全にご注意ください'],
  /* 지금: 상태 */
  ['혼잡도', 'Crowding', '拥挤度', '混雑度'],
  ['사람', 'People', '人数', '人数'],
  ['주차', 'Parking', '停车', '駐車'],
  ['주차장', 'Parking', '停车场', '駐車場'],
  ['날씨', 'Weather', '天气', '天気'],
  ['여유', 'Relaxed', '宽松', '余裕'],
  ['보통', 'Moderate', '一般', '普通'],
  ['약간 혼잡', 'Slightly crowded', '稍拥挤', 'やや混雑'],
  ['혼잡', 'Crowded', '拥挤', '混雑'],
  ['만차', 'Full', '已满', '満車'],
  ['매우 혼잡', 'Very crowded', '非常拥挤', '非常に混雑'],
  ['혼잡·만차', 'Crowded · full', '拥挤·已满', '混雑・満車'],
  ['자료 없음', 'No data', '无数据', 'データなし'],
  ['예상', 'Forecast', '预计', '予測'],
  ['#~#명', '#–# people', '#~#人', '#~#人'],
  ['#–#명', '#–# people', '#–#人', '#–#人'],
  ['# / #대', '# / # cars', '# / #辆', '# / #台'],
  ['장기 제외 #대', 'excl. # long-stay', '不含长期停放#辆', '長期駐車#台を除く'],
  ['오래 세워 둔 차가 들어 있어요. 새벽 기준으로 {D}까지는 약 #대, {D}부터는 약 #대예요. 전체 #면과 #·#·#% 단계는 한국체육산업개발 누리집 기준이에요.', 'Includes long-stay cars: in the early morning about # until {D}, and about # from {D}. The # spaces and the #·#·#% levels follow the KSPO & Co. website.', '含长期停放车辆：按凌晨计算，{D}前约#辆，{D}起约#辆。总计#个车位及#·#·#%等级以韩国体育产业开发官网为准。', '長期駐車の車が含まれます。未明の台数は{D}までは約#台、{D}からは約#台です。全#台分と#・#・#%の段階は韓国体育産業開発のサイト基準です。'],
  ['#도', '#°C', '#°C', '#°C'],
  ['미세먼지 좋음', 'Fine dust: good', '细颗粒物：良好', 'PM：良い'],
  ['미세먼지 보통', 'Fine dust: moderate', '细颗粒物：一般', 'PM：普通'],
  ['미세먼지 나쁨', 'Fine dust: bad', '细颗粒物：差', 'PM：悪い'],
  ['미세먼지 매우 나쁨', 'Fine dust: very bad', '细颗粒物：很差', 'PM：非常に悪い'],
  ['비', 'Rain', '雨', '雨'], ['눈', 'Snow', '雪', '雪'], ['비/눈', 'Rain/snow', '雨夹雪', 'みぞれ'], ['빗방울', 'Drizzle', '小雨', '小雨'], ['빗방울/눈날림', 'Drizzle/flurries', '小雨/小雪', '小雨/小雪'], ['눈날림', 'Flurries', '小雪', '小雪'], ['소나기', 'Showers', '阵雨', 'にわか雨'],
  ['비 없음', 'No rain', '无雨', '雨なし'],
  ['#시 예보', '#:00 forecast', '#时预报', '#時の予報'],
  ['연결 안 됨', 'Not connected', '未连接', '未接続'],
  ['서울시 연결 안 됨', 'Seoul data unavailable', '首尔市数据未连接', 'ソウル市データ未接続'],
  ['서울시 자료를 받아오지 못했어요', 'Could not get Seoul data', '未能获取首尔市数据', 'ソウル市のデータを取得できませんでした'],
  ['과거 데이터로 예상해요', 'Estimating from past data', '根据过去的数据预计', '過去のデータで予測します'],
  ['불러오는 중', 'Loading', '加载中', '読み込み中'],
  ['계획 짜기', 'Plan a visit', '制定计划', 'プランを作る'],
  ['다시 불러오기', 'Reload', '重新加载', '再読み込み'],
  ['이번 주 공연', 'Shows this week', '本周演出', '今週の公演'],
  ['출처: 올림픽공원 공연 일정', 'Source: Olympic Park show schedule', '来源：奥林匹克公园演出日程', '出典：オリンピック公園の公演日程'],
  ['{D} (오늘)', '{D} (today)', '{D}（今天）', '{D}（今日）'],
  ['오늘', 'Today', '今天', '今日'],
  ['공연 #', '# show(s)', '#场演出', '公演#件'],
  ['공연 없음', 'No shows', '无演出', '公演なし'],
  ['큰 공연 없음', 'No major shows', '无大型演出', '大型公演なし'],
  ['다른 날', 'Another day', '其他日期', '別の日'],
  ['언제든', 'Any time', '随时', 'いつでも'],
  ['공연 중', 'Show in progress', '演出中', '公演中'],
  ['입장', 'Entry', '入场', '入場'],
  ['퇴장', 'Exit', '退场', '退場'],
  ['지금 한산', 'Quiet now', '现在人少', 'いま空いています'],
  ['#부터 한산', 'Quiet from #', '#起人少', '#から空いています'],
  ['~ 다음 날 #', '~ next day #', '~ 次日 #', '~ 翌日 #'],
  ['없음', 'None', '无', 'なし'],
  ['올림픽수영장', 'Olympic Swimming Pool', '奥林匹克游泳馆', 'オリンピック水泳場'],
  ['벨로드롬', 'Velodrome', '自行车馆', 'ベロドローム'],
  ['테니스경기장', 'Tennis Stadium', '网球场', 'テニス競技場'],
  ['올림픽기념관', 'Olympic Memorial Hall', '奥林匹克纪念馆', 'オリンピック記念館'],
  ['몽촌역사관', 'Mongchon History Museum', '梦村历史馆', '夢村歴史館'],
  ['장미광장', 'Rose Plaza', '玫瑰广场', 'バラ広場'],
  ['성내천', 'Seongnaecheon Stream', '城内川', '城内川'],
  ['몽촌토성', 'Mongchontoseong Fortress', '梦村土城', '夢村土城'],
  ['몽촌해자', 'Mongchon Moat', '梦村护城河', '夢村堀'],
  ['평화의광장', 'Peace Plaza', '和平广场', '平和の広場'],
  ['만남의광장', 'Mannam Plaza', '相会广场', '出会いの広場'],
  ['세계평화의문', 'World Peace Gate', '世界和平之门', '世界平和の門'],
  ['한성백제박물관', 'Seoul Baekje Museum', '首尔百济博物馆', 'ソウル百済博物館'],
  ['소마미술관', 'SOMA Museum of Art', 'SOMA美术馆', 'SOMA美術館'],
  ['우리금융아트홀', 'Woori Financial Art Hall', '友利金融艺术厅', 'ウリ金融アートホール'],
  ['티켓링크 라이브 아레나', 'Ticketlink Live Arena', 'Ticketlink Live Arena', 'チケットリンク・ライブアリーナ'],
  ['올림픽홀', 'Olympic Hall', '奥林匹克大厅', 'オリンピックホール'],
  ['뮤즈라이브', 'MUSE LIVE', 'MUSE LIVE', 'MUSE LIVE'],
  ['K-아트홀', 'K-Art Hall', 'K-艺术厅', 'K-アートホール'],
  ['수변무대', 'Waterside Stage', '水边舞台', '水辺舞台'],
  ['올림픽공원', 'Olympic Park', '奥林匹克公园', 'オリンピック公園'],
  ['몽촌해자 주변', 'Around Mongchon Moat', '梦村护城河周边', '夢村堀周辺'],
  ['나홀로나무', 'Lone Tree', '孤独树', '一本木'],
  ['피크닉장', 'Picnic Area', '野餐区', 'ピクニック場'],
  ['야생화 단지', 'Wildflower Garden', '野花园', '野草園'],
  ['국기광장', 'Flag Plaza', '国旗广场', '国旗広場'],
  ['88호수', '88 Lake', '88湖', '88湖'],
  /* 지도 */
  ['지도 영역에 보여줄 내용', 'What the map shows', '地图显示内容', '地図に表示する内容'],
  ['주차·출입문', 'Parking & gates', '停车·出入口', '駐車・出入口'],
  ['걷는 길 혼잡', 'Walkway crowding', '步道拥挤', '歩道の混雑'],
  ['오늘 추이', "Today's trend", '今日趋势', '今日の推移'],
  ['지도 확대', 'Zoom in', '放大地图', '地図を拡大'],
  ['지도 축소', 'Zoom out', '缩小地图', '地図を縮小'],
  ['지도 처음 크기로', 'Reset map', '地图恢复原始大小', '地図を元の大きさに'],
  ['확대', 'Zoom in', '放大', '拡大'], ['축소', 'Zoom out', '缩小', '縮小'], ['처음 크기', 'Reset', '原始大小', '元の大きさ'],
  ['지도', 'Map', '地图', '地図'],
  ['지도 © OpenStreetMap 기여자', 'Map © OpenStreetMap contributors', '地图 © OpenStreetMap贡献者', '地図 © OpenStreetMap貢献者'],
  ['올림픽공원 지도 (지도 자료: OpenStreetMap)', 'Olympic Park map (map data: OpenStreetMap)', '奥林匹克公园地图（地图数据：OpenStreetMap）', 'オリンピック公園の地図（地図データ：OpenStreetMap）'],
  ['올림픽공원 지도. 공연장, 출입문, 주차장, 지하철역 위치 (지도 자료: OpenStreetMap)', 'Olympic Park map: venues, gates, parking and subway stations (map data: OpenStreetMap)', '奥林匹克公园地图：演出场馆、出入口、停车场、地铁站位置（地图数据：OpenStreetMap）', 'オリンピック公園の地図：公演会場、出入口、駐車場、地下鉄駅の位置（地図データ：OpenStreetMap）'],
  ['올림픽공원과 주변 지도. KSPO DOME 둘레 주차장 위치 (지도 자료: OpenStreetMap)', 'Olympic Park and surroundings: parking around KSPO DOME (map data: OpenStreetMap)', '奥林匹克公园及周边地图：KSPO DOME周边停车场位置（地图数据：OpenStreetMap）', 'オリンピック公園と周辺の地図：KSPO DOME周辺の駐車場（地図データ：OpenStreetMap）'],
  ['{G} #대', '{G}: # cars', '{G} #辆', '{G} #台'],
  ['{G}', '{G}', '{G}', '{G}'],
  ['지도에 보여줄 날', 'Day shown on the map', '地图显示日期', '地図に表示する日'],
  ['{D} 공연 날 미리 보기', 'Show-day preview, {D}', '演出日预览：{D}', '公演日のプレビュー：{D}'],
  ['하루 재생', 'Play the day', '播放全天', '1日を再生'],
  ['멈춤', 'Pause', '暂停', '一時停止'],
  ['인원', 'People', '人数', '人数'],
  ['지금 #', 'Now #', '现在 #', 'いま #'],
  ['# (지금 #)', '# (now #)', '#（现在 #）', '#（いま #）'],
  ['#시', '#:00', '#时', '#時'],
  ['인원 및 주차', 'People & parking', '人数与停车', '人数と駐車'],
  ['사람 수: 지금까지 서울시 실측 · 이후는 서울시 예보', 'People: Seoul measurements so far · Seoul forecast after', '人数：此前为首尔市实测 · 此后为首尔市预报', '人数：これまではソウル市の実測 · この先はソウル市の予報'],
  ['사람 수: 서울시 예보는 오늘 것만 있어요 · 주차: # 같은 종류 공연 날 기록', 'People: Seoul only forecasts today · Parking: # records of similar show days', '人数：首尔市仅提供今天的预报 · 停车：#年同类演出日记录', '人数：ソウル市の予報は今日の分のみ · 駐車：#年の同種の公演日の記録'],
  ['사람 수: 지금까지 서울시 실측 · 이후는 서울시 예보 · 그 뒤는 최근 공연 날 기록으로 예상', 'People: Seoul measurements so far · Seoul forecast after · then forecast from recent show days', '人数：此前为首尔市实测 · 此后为首尔市预报 · 再往后根据近期演出日记录预计', '人数：これまではソウル市の実測 · この先はソウル市の予報 · その後は最近の公演日の記録から予測'],
  ['사람 수: 지금까지 서울시 실측 · 이후는 서울시 예보 · 그 뒤는 지난 기록으로 예상', 'People: Seoul measurements so far · Seoul forecast after · then forecast from past records', '人数：此前为首尔市实测 · 此后为首尔市预报 · 再往后根据以往记录预计', '人数：これまではソウル市の実測 · この先はソウル市の予報 · その後は過去の記録から予測'],
  ['사람 수·주차: 최근 공연 날 기록으로 예상', 'People & parking: forecast from recent show days', '人数·停车：根据近期演出日记录预计', '人数・駐車：最近の公演日の記録から予測'],
  ['사람 수·주차: 지난 기록으로 예상', 'People & parking: forecast from past records', '人数·停车：根据以往记录预计', '人数・駐車：過去の記録から予測'],
  ['사람 수: 서울시 자료를 받지 못해 비어 있어요', 'People: blank because Seoul data is unavailable', '人数：未获取首尔市数据，暂为空白', '人数：ソウル市のデータを取得できず空欄です'],
  ['출구별 출차 (대/#분, 예상)', 'Cars leaving by gate (per # min, forecast)', '各出口出车（辆/#分钟，预计）', '出口別の出庫（台/#分、予測）'],
  ['출구별 출차', 'Cars leaving by gate', '各出口出车', '出口別の出庫'],
  ['입차 몰림', 'Arrival rush', '入场车辆集中', '入庫集中'],
  ['입차 최대', 'Peak arrivals', '入场高峰', '入庫ピーク'],
  ['출차 증가', 'Departures rising', '出车增加', '出庫増加'],
  ['출차 마감', 'Departures easing', '出车结束', '出庫終盤'],
  ['만차 예상 #–#', 'Full (forecast) #–#', '预计满车 #–#', '満車予測 #–#'],
  ['#. 공원 안 #에서 #명, 여유. 주차장 안 차량 약 #대 예상.', '#. # to # people in the park, relaxed. About # cars expected in the lots.', '#。公园内#至#人，宽松。预计停车场内约#辆车。', '#。公園内#〜#人、余裕。駐車場内は約#台の予測。'],
  ['{D} #. KSPO DOME 입차 몰림. 주차장 안 차량 약 #대 예상.', '{D} #. Arrival rush at KSPO DOME. About # cars expected in the lots.', '{D} #。KSPO DOME入场车辆集中。预计停车场内约#辆车。', '{D} #。KSPO DOMEへの入庫集中。駐車場内は約#台の予測。'],
  ['{D} 지도와 지표의 시각', 'Map and figures time, {D}', '{D} 地图与指标时间', '{D} 地図と指標の時刻'],
  ['오늘 지도와 지표의 시각', 'Map and figures time, today', '今天的地图与指标时间', '今日の地図と指標の時刻'],
  ['지도와 지표의 시각', 'Map and figures time', '地图与指标时间', '地図と指標の時刻'],
  ['KSPO DOME 위치 (지도 자료: OpenStreetMap)', 'KSPO DOME location (map data: OpenStreetMap)', 'KSPO DOME位置（地图数据：OpenStreetMap）', 'KSPO DOMEの位置（地図データ：OpenStreetMap）'],
  ['KSPO DOME 위치, 올림픽공원역에서 걸어서 약 #분 (지도 자료: OpenStreetMap)', 'KSPO DOME, about # min walk from Olympic Park Stn. (map data: OpenStreetMap)', 'KSPO DOME位置，从奥林匹克公园站步行约#分钟（地图数据：OpenStreetMap）', 'KSPO DOMEの位置、オリンピック公園駅から徒歩約#分（地図データ：OpenStreetMap）'],
  ['올림픽홀 위치 (지도 자료: OpenStreetMap)', 'Olympic Hall location (map data: OpenStreetMap)', '奥林匹克大厅位置（地图数据：OpenStreetMap）', 'オリンピックホールの位置（地図データ：OpenStreetMap）'],
  ['우리금융아트홀 위치 (지도 자료: OpenStreetMap)', 'Woori Financial Art Hall location (map data: OpenStreetMap)', '友利金融艺术厅位置（地图数据：OpenStreetMap）', 'ウリ金融アートホールの位置（地図データ：OpenStreetMap）'],
  ['뮤즈라이브 위치 (지도 자료: OpenStreetMap)', 'MUSE LIVE location (map data: OpenStreetMap)', 'MUSE LIVE位置（地图数据：OpenStreetMap）', 'MUSE LIVEの位置（地図データ：OpenStreetMap）'],
  ['#잔디마당 위치 (지도 자료: OpenStreetMap)', '# Lawn location (map data: OpenStreetMap)', '#草坪位置（地图数据：OpenStreetMap）', '#芝生広場の位置（地図データ：OpenStreetMap）'],
  ['올림픽홀 위치, 올림픽공원역에서 걸어서 약 #분 (지도 자료: OpenStreetMap)', 'Olympic Hall, about # min walk from Olympic Park Stn. (map data: OpenStreetMap)', '奥林匹克大厅位置，从奥林匹克公园站步行约#分钟（地图数据：OpenStreetMap）', 'オリンピックホールの位置、オリンピック公園駅から徒歩約#分（地図データ：OpenStreetMap）'],
  ['{S} 다음 열차', 'Next trains at {S}', '{S} 下一班列车', '{S}の次の列車'],
  ['곧 도착', 'Arriving', '即将到达', 'まもなく到着'],
  ['미운행', 'Not running', '未运行', '運休'],
  ['출처: 서울시', 'Source: Seoul', '来源：首尔市', '出典：ソウル市'],
  ['출처: 서울시 · #', 'Source: Seoul · #', '来源：首尔市 · #', '出典：ソウル市 · #'],
  ['출처: 서울시 교통카드 승하차', 'Source: Seoul transit card taps', '来源：首尔市交通卡上下车记录', '出典：ソウル市交通カード乗降記録'],
  ['급행', 'Express', '急行', '急行'],
  ['호선', '', '号线', '号線'],
  ['#번 출구', 'Exit #', '#号出口', '#番出口'],
  ['#번 출구 엘리베이터', 'Exit # elevator', '#号出口电梯', '#番出口エレベーター'],
  ['{S} #번 출구', '{S} Exit #', '{S} #号出口', '{S} #番出口'],
  ['엘리베이터', 'Elevator', '电梯', 'エレベーター'],
  ['계단 없는 길', 'Step-free route', '无台阶路线', '段差のない道'],
  ['빠른 길에는 계단이 있어서 계단 없는 길로 안내해요', 'The fastest way has stairs, so this is the step-free route', '最快路线有台阶，已改为无台阶路线', '最短の道には階段があるため、段差のない道をご案内します'],
  ['가는 길에 계단이 있어요', 'There are stairs on the way', '途中有台阶', '途中に階段があります'],
  ['계단 없는 길 #분', 'Step-free route # min', '无台阶路线 #分钟', '段差のない道 #分'],
  ['보수 중', 'Under repair', '维修中', '補修中'],
  ['운행 중', 'Running', '运行中', '運転中'],
  ['교통약자 모드', 'Accessible mode', '无障碍模式', 'バリアフリーモード'],
  ['엘리베이터 길로 안내해요', 'Guiding you via elevators', '按电梯路线引导', 'エレベーターの経路で案内します'],
  ['P# 구역', 'Zone P#', 'P#区', 'P#区域'],
  ['장애인', 'Accessible', '残障人士', '障がい者'],
  ['장애인 구역', 'Accessible parking', '残障人士车位区', '障がい者用区域'],
  ['장애인 차량 주차', 'Accessible parking', '残障人士车辆停车', '障がい者用駐車'],
  ['장애인콜택시', 'Disability call taxi', '残障人士叫车服务', '障がい者用呼び出しタクシー'],
  ['휠체어 무료 대여', 'Free wheelchair rental', '免费租借轮椅', '車いす無料貸出'],
  ['신분증', 'ID', '身份证', '身分証'],
  ['엘리베이터 #번 출구', 'Elevator · Exit #', '电梯 · #号出口', 'エレベーター · #番出口'],
  ['엘리베이터 #·#번 출구', 'Elevator · Exits #, #', '电梯 · #、#号出口', 'エレベーター · #・#番出口'],
  ['엘리베이터 가까운 문 #-#', 'Door nearest the elevator: #-#', '靠近电梯的车门 #-#', 'エレベーターに近いドア #-#'],
  ['엘리베이터 가까운 문 #-#, #-#', 'Doors nearest the elevator: #-#, #-#', '靠近电梯的车门 #-#、#-#', 'エレベーターに近いドア #-#、#-#'],
  ['계단 없는 길 약 #m', 'Step-free route about # m', '无台阶路线约#米', '段差のない道 約#m'],
  ['만남의광장 지나 계단 없는 길 약 #m', 'Step-free route via Mannam Plaza, about # m', '经相会广场的无台阶路线约#米', '出会いの広場を通る段差のない道 約#m'],
  ['{S} 쪽 경사로', 'Ramp on the {S} side', '{S}一侧坡道', '{S}側のスロープ'],
  ['#km ÷ #km/h + #분(대여·반납)', '# km ÷ # km/h + # min (rent & return)', '#公里 ÷ #公里/小时 + #分钟（租借·归还）', '#km ÷ 時速#km + #分（貸出・返却）'],
  ['출발역을 넣으면 언제 나서야 하는지 알려 드려요', 'Enter your station to see when to leave', '输入出发站即可知道何时出发', '出発駅を入れると、いつ出ればよいかお知らせします'],
  ['# 출발역을 넣으면 언제 나서야 하는지 알려 드려요', '# · Enter your station to see when to leave', '# · 输入出发站即可知道何时出发', '# · 出発駅を入れると、いつ出ればよいかお知らせします'],
  ['# 공연 날 기록', '# show-day records', '#年演出日记录', '#年の公演日の記録'],
  ['한산', 'Quiet', '人少', '空いています'],
  ['#전후 한산', 'Quiet around #', '#前后人少', '#前後は空いています'],
  ['산책 추천', 'Good for a walk', '推荐散步', '散歩におすすめ'],
  ['= 관객 입차 − #시간', '= audience arrivals − # h', '= 观众入场车辆 − #小时', '= 観客の入庫 − #時間'],
  ['관객 입차 증가', 'Audience arrivals rising', '观众入场车辆增加', '観客の入庫が増加'],
  ['= 출차 몰림 끝', '= end of the departure rush', '= 出车高峰结束', '= 出庫ラッシュの終わり'],
  ['위례성대로', 'Wiryeseong-daero', '慰礼城大路', '慰礼城大路'],
  ['출차 최대', 'Peak departures', '出车高峰', '出庫ピーク'],
  ['앞으로 #분', 'Next # min', '未来#分钟', 'この先#分'],
  ['평소보다 늘어난 걷는 사람 (#분, 예상)', 'Extra people walking vs. usual (# min, forecast)', '比平时增加的步行人数（#分钟，预计）', '普段より増えた歩行者（#分、予測）'],
  ['방향', 'Direction', '方向', '方向'],
  ['동쪽', 'East', '东', '東'], ['서쪽', 'West', '西', '西'], ['남쪽', 'South', '南', '南'], ['북쪽', 'North', '北', '北'],
  ['{G}·방이동', '{G} · Bangi-dong', '{G}·芳荑洞', '{G}・芳荑洞'],
  ['{G}·성내동', '{G} · Seongnae-dong', '{G}·城内洞', '{G}・城内洞'],
  ['관객 도착 시작', 'Audience arrivals begin', '观众开始到达', '観客の到着開始'],
  ['넣지 않은 것', 'Not included', '未计入', '含まないもの'],
  ['만차 #–#', 'Full #–#', '满车 #–#', '満車 #–#'],
  ['포스터', 'Poster', '海报', 'ポスター'],
  ['공연예술통합전산망(KOPIS)', 'KOPIS', '演出艺术综合信息网（KOPIS）', '公演芸術統合電算網（KOPIS）'],
  ['포스터: 공연예술통합전산망(KOPIS)', 'Poster: KOPIS', '海报：演出艺术综合信息网（KOPIS）', 'ポスター：公演芸術統合電算網（KOPIS）'],
  /* 방문 계획 */
  ['날짜', 'Date', '日期', '日付'],
  ['할 일', 'Activity', '活动', '目的'],
  ['출발역', 'From', '出发站', '出発駅'],
  ['선택', 'Select', '选择', '選択'],
  ['공연 관람', 'See a show', '观看演出', '公演を観る'],
  ['산책·운동', 'Walk & exercise', '散步·运动', '散歩・運動'],
  ['공연 정보', 'Show info', '演出信息', '公演情報'],
  ['도착 정보', 'Arrival', '到达信息', '到着情報'],
  ['출발지를 정해 주세요', 'Choose where you start', '请选择出发地', '出発地を選んでください'],
  ['역 이름 (예: 개봉)', 'Station (e.g. Gaebong)', '站名（例：开峰）', '駅名（例：ケボン）'],
  ['예: {S}', 'e.g. {S}', '例：{S}', '例：{S}'],
  ['출발역 찾기', 'Find your station', '查找出发站', '出発駅を探す'],
  ['출발역 후보', 'Station suggestions', '出发站候选', '出発駅の候補'],
  ['출발: {S}', 'From: {S}', '出发：{S}', '出発：{S}'],
  ['공연 날짜', 'Date', '演出日期', '公演日'],
  ['공연 시각', 'Time', '演出时间', '公演時刻'],
  ['장소', 'Venue', '场地', '会場'],
  ['예매하기', 'Tickets', '购票', 'チケット'],
  ['에 나서면', 'Leave at this time:', '此时出发', 'この時刻に出発すれば'],
  ['혼잡하지 않아요', 'not crowded', '不拥挤', '混雑しません'],
  ['#에 나서면 혼잡하지 않아요', 'Leave at # to avoid crowds', '#出发不拥挤', '#に出発すれば混雑しません'],
  ['지하철', 'Subway', '地铁', '地下鉄'], ['자동차', 'Car', '汽车', '車'], ['따릉이', 'Bike', '共享单车', '自転車'], ['도보', 'Walk', '步行', '徒歩'], ['버스', 'Bus', '公交', 'バス'], ['택시', 'Taxi', '出租车', 'タクシー'], ['콜택시', 'Call taxi', '叫车', '配車タクシー'],
  ['교통수단', 'Transport', '交通方式', '交通手段'],
  ['#분', '# min', '#分钟', '#分'], ['#시간', '# h', '#小时', '#時間'], ['#시간 #분', '# h # min', '#小时#分钟', '#時間#分'],
  ['약 #분', 'about # min', '约#分钟', '約#分'],
  ['지하철 #분', 'Subway # min', '地铁 #分钟', '地下鉄 #分'], ['지하철 #시간 #분', 'Subway # h # min', '地铁 #小时#分钟', '地下鉄 #時間#分'],
  ['자동차 #분', 'Car # min', '汽车 #分钟', '車 #分'], ['자동차 #시간 #분', 'Car # h # min', '汽车 #小时#分钟', '車 #時間#分'],
  ['따릉이 #분', 'Bike # min', '共享单车 #分钟', '自転車 #分'], ['따릉이 #시간 #분', 'Bike # h # min', '共享单车 #小时#分钟', '自転車 #時間#分'],
  ['도보 #분', 'Walk # min', '步行 #分钟', '徒歩 #分'], ['도보 #시간 #분', 'Walk # h # min', '步行 #小时#分钟', '徒歩 #時間#分'],
  ['도보 약 #분', 'About # min walk', '步行约#分钟', '徒歩約#分'],
  ['걸어서', 'On foot', '步行', '徒歩で'],
  ['걸어서 약 #분 (#m)', 'About # min on foot (# m)', '步行约#分钟（#米）', '徒歩約#分（#m）'],
  ['{S} 출발', 'Depart {S}', '{S} 出发', '{S} 出発'],
  ['{S} 환승', 'Transfer at {S}', '{S} 换乘', '{S} 乗り換え'],
  ['{S} 도착', 'Arrive at {S}', '到达{S}', '{S} 到着'],
  ['# {S} 출발', 'Leave {S} at #', '# 从{S}出发', '# {S}出発'],
  ['{S} + 걷기 #분', '{S} + # min walk', '{S} + 步行#分钟', '{S} + 徒歩#分'],
  ['KSPO DOME 도착', 'Arrive at KSPO DOME', '到达KSPO DOME', 'KSPO DOME 到着'],
  ['올림픽홀 도착', 'Arrive at Olympic Hall', '到达奥林匹克大厅', 'オリンピックホール 到着'],
  ['우리금융아트홀 도착', 'Arrive at Woori Financial Art Hall', '到达友利金融艺术厅', 'ウリ金融アートホール 到着'],
  ['뮤즈라이브 도착', 'Arrive at MUSE LIVE', '到达MUSE LIVE', 'MUSE LIVE 到着'],
  ['#잔디마당 도착', 'Arrive at # Lawn', '到达#草坪', '#芝生広場 到着'],
  ['티켓링크 라이브 아레나 도착', 'Arrive at Ticketlink Live Arena', '到达Ticketlink Live Arena', 'チケットリンク・ライブアリーナ 到着'],
  ['올림픽공원 도착', 'Arrive at Olympic Park', '到达奥林匹克公园', 'オリンピック公園 到着'],
  ['{G} 쪽 주차장', '{G} parking', '{G}一侧停车场', '{G}側の駐車場'],
  ['{G} 쪽 주차장 도착', 'Arrive at {G} parking', '到达{G}一侧停车场', '{G}側の駐車場に到着'],
  ['{G} 앞에서 내리기', 'Get off at {G}', '在{G}前下车', '{G}前で降りる'],
  ['주차장 도착', 'Arrive at parking', '到达停车场', '駐車場に到着'],
  ['동2문으로 들어와 그래피티의 벽 주차장에서 내리기', 'Enter via East Gate 2 and get off at the Graffiti Wall lot', '从东2门进入，在涂鸦墙停车场下车', '東2門から入り、グラフィティの壁駐車場で降りる'],
  ['#km ÷ #km/h + #분(주차·걷기)', '# km ÷ # km/h + # min (park & walk)', '#公里 ÷ #公里/小时 + #分钟（停车·步行）', '#km ÷ 時速#km + #分（駐車・徒歩）'],
  ['#시 속도 적용', 'speed at #:00', '按#时车速', '#時の速度を適用'],
  ['요금 약 #원', 'fare about ₩#', '车费约#韩元', '料金約#ウォン'],
  ['#km · #분 초과', '# km · over # min', '#公里 · 超过#分钟', '#km · #分超'],
  ['#km', '# km', '#公里', '#km'],
  ['#km · 약 #분', '# km · about # min', '#公里 · 约#分钟', '#km · 約#分'],
  ['카카오맵 길찾기', 'Directions in Kakao Map', 'Kakao地图导航', 'カカオマップで経路検索'],
  ['지도에서 보기', 'View on map', '在地图上查看', '地図で見る'],
  [', 새 창', ', new window', '，新窗口', '、新しいウィンドウ'],
  ['새 창', 'new window', '新窗口', '新しいウィンドウ'],
  ['세부 경로', 'Route details', '详细路线', '詳しい経路'],
  ['약 #m 걷기 ·', 'Walk about # m ·', '步行约#米 ·', '約#m歩く ·'],
  ['더 짧은 코스나 다른 이동수단, 다른 날짜를 골라 주세요', 'Try a shorter course, another way to travel or another date', '请选择更短的路线、其他交通方式或其他日期', 'もっと短いコースや別の交通手段、別の日を選んでください'],
  ['다른 날짜나 다른 곳을 골라 주세요', 'Choose another date or place', '请选择其他日期或地点', '別の日付か場所を選んでください'],
  ['공연장까지 도보 약 #분', 'About # min walk to the venue', '步行到演出场馆约#分钟', '会場まで徒歩約#分'],
  ['가까운 문 {G} · {S} #m', 'Nearest gate {G} · {S} # m', '最近出入口 {G} · {S} #米', '最寄りの門 {G} · {S} #m'],
  ['출발하는 공연장', 'Venue you leave from', '出发的演出场馆', '出発する会場'],
  /* 산책·운동 */
  ['산책 코스', 'Walking courses', '散步路线', '散歩コース'],
  ['코스 종류', 'Course type', '路线类型', 'コースの種類'],
  ['전체', 'All', '全部', 'すべて'],
  ['짧은 길', 'Short', '短途', '短い道'],
  ['호숫길', 'Lakeside', '湖边路', '湖畔の道'],
  ['실내 구경', 'Indoors', '室内参观', '屋内見学'],
  ['피크닉', 'Picnic', '野餐', 'ピクニック'],
  ['#개', '#', '#个', '#件'],
  ['정렬', 'Sort', '排序', '並べ替え'],
  ['추천순', 'Recommended', '推荐顺序', 'おすすめ順'],
  ['짧은 순', 'Shortest', '最短', '短い順'],
  ['긴 순', 'Longest', '最长', '長い順'],
  ['추천', 'Pick', '推荐', 'おすすめ'],
  ['한 바퀴 #km', '# km loop', '一圈#公里', '1周#km'],
  ['몽촌둘레길', 'Mongchon Dulle-gil Trail', '梦村环路', '夢村トゥルレギル'],
  ['역사문화길', 'History & Culture Trail', '历史文化路', '歴史文化の道'],
  ['토성언덕길', 'Fortress Hill Trail', '土城山坡路', '土城の丘の道'],
  ['몽촌토성 · 나홀로나무', 'Mongchontoseong Fortress · Lone Tree', '梦村土城 · 孤独树', '夢村土城 · 一本木'],
  ['몽촌해자 한 바퀴', 'Around Mongchon Moat', '梦村护城河一圈', '夢村堀を一周'],
  ['#잔디마당 둘레', 'Around the # Lawn', '#草坪一圈', '#芝生広場の周り'],
  ['#잔디마당', '# Lawn', '#草坪', '#芝生広場'],
  ['#호수 둘레', 'Around # Lake', '#湖一圈', '#湖の周り'],
  ['#호수', '# Lake', '#湖', '#湖'],
  ['#마당 근처', 'Near # Madang', '#广场附近', '#広場付近'],
  ['#마당 화장실', '# Madang restroom', '#广场卫生间', '#広場トイレ'],
  ['몽촌해자에서 몽촌둘레길 시작', 'Start Mongchon Dulle-gil Trail at Mongchon Moat', '从梦村护城河开始梦村环路', '夢村堀から夢村トゥルレギルを開始'],
  ['#잔디마당 북쪽에서 #잔디마당 둘레 시작', 'Start around the # Lawn from its north side', '从#草坪北侧开始#草坪一圈', '#芝生広場の北側から周回を開始'],
  ['#잔디마당 북쪽 도착', 'Arrive at the north side of the # Lawn', '到达#草坪北侧', '#芝生広場の北側に到着'],
  ['#잔디마당 둘레 출발', 'Set off around the # Lawn', '开始绕#草坪', '#芝生広場の周回を出発'],
  ['몽촌둘레길 출발', 'Set off on Mongchon Dulle-gil Trail', '开始梦村环路', '夢村トゥルレギル出発'],
  ['오늘은 문을 닫았어요', 'Closed today', '今天闭馆', '本日休館'],
  ['문 여는 #시에 도착해요', 'Arrive at #:00 when it opens', '#点开门时到达', '開館の#時に到着します'],
  ['공원 안쪽은 #시까지 들어갈 수 있어요', 'The inner park is open until #:00', '公园内部#点前可进入', '公園の内側は#時まで入れます'],
  ['시간 제한 없이 이용할 수 있어요', 'Open at any time', '无时间限制', '時間制限なく利用できます'],
  ['#~#시', '#:00–#:00', '#~#点', '#~#時'],
  ['무료', 'Free', '免费', '無料'],
  ['월요일 휴관', 'Closed Mondays', '周一闭馆', '月曜休館'],
  ['요금은 전시마다 달라요', 'Fees vary by exhibition', '费用因展览而异', '料金は展示により異なります'],
  ['# 첫 회차', 'First session #', '首场 #', '初回 #'],
  ['다음 회차 #', 'Next session #', '下一场 #', '次の回 #'],
  ['#부터 하루 #회', 'From #, # sessions a day', '#起每天#场', '#から1日#回'],
  ['#개월 미만', 'Under # months', '未满#个月', '#か月未満'],
  ['서울형 키즈카페', 'Seoul Kids Café', '首尔型儿童咖啡厅', 'ソウル型キッズカフェ'],
  ['예약', 'Reservation', '预约', '予約'],
  ['오늘 끝남', 'Done for today', '今日已结束', '本日終了'],
  ['마감', 'Closed', '已结束', '終了'],
  ['#시에 열어요', 'Opens at #:00', '#点开放', '#時に開きます'],
  ['#시까지', 'Until #:00', '至#点', '#時まで'],
  ['잔디광장 · 무료', 'Lawn plaza · Free', '草坪广场 · 免费', '芝生広場 · 無料'],
  ['한성백제박물관 앞 잔디', 'Lawn in front of Seoul Baekje Museum', '首尔百济博物馆前草坪', 'ソウル百済博物館前の芝生'],
  ['산책·운동. #부터 한산.', 'Walk & exercise. Quiet from #.', '散步·运动。#起人少。', '散歩・運動。#から空いています。'],
  ['산책·운동. # 지금 한산.', 'Walk & exercise. # Quiet now.', '散步·运动。# 现在人少。', '散歩・運動。# いま空いています。'],
  ['산책·운동. 언제든 공연 없음. 도보 #시간 #분.', 'Walk & exercise. Any time, no shows. Walk # h # min.', '散步·运动。随时，无演出。步行#小时#分钟。', '散歩・運動。いつでも、公演なし。徒歩#時間#分。'],
  ['오늘의 추천', "Today's pick", '今日推荐', '今日のおすすめ'],
  /* 분실물 */
  ['잃어버린 물건 찾기', 'Find a lost item', '查找遗失物品', '落とし物を探す'],
  ['예: 곰말다리 근처 카드지갑', 'e.g. card wallet near Gommal Bridge', '例：Gommal桥附近的卡包', '例：コムマル橋付近のカードケース'],
  ['상태', 'Status', '状态', '状態'],
  ['상태별로 보기', 'Filter by status', '按状态查看', '状態で絞り込む'],
  ['보관 중', 'In storage', '保管中', '保管中'],
  ['경찰서 이관', 'Sent to police', '已移交警察', '警察署へ移管'],
  ['반환 완료', 'Returned', '已归还', '返却済み'],
  ['습득물', 'Found items', '拾得物', '拾得物'],
  ['습득물 목록', 'List of found items', '拾得物列表', '拾得物の一覧'],
  ['공고 #건', '# notices', '公告#件', '公告#件'],
  ['보관 중 #', 'In storage #', '保管中 #', '保管中 #'],
  ['#건', '#', '#件', '#件'],
  ['에어팟 = 이어폰', 'AirPods = earphones', 'AirPods = 耳机', 'AirPods = イヤホン'],
  ['#개월 경과', 'After # month', '满#个月', '#か月経過'],
  ['#개월 경과 →', 'After # month →', '满#个月 →', '#か月経過 →'],
  ['경찰서 이관, lost#에서 찾기, 새 창', 'Sent to police — search on lost112 (new window)', '已移交警察，在lost112查找（新窗口）', '警察署へ移管、lost112で探す（新しいウィンドウ）'],
  ['문의', 'Contact', '咨询', 'お問い合わせ'],
  ['평화의광장 안내센터', 'Peace Plaza Information Center', '和平广场服务中心', '平和の広場 案内センター'],
  ['만남의광장 안내센터', 'Mannam Plaza Information Center', '相会广场服务中心', '出会いの広場 案内センター'],
  ['운영 시간', 'Hours', '营业时间', '営業時間'],
  ['운영시간', 'Hours', '营业时间', '営業時間'],
  ['점심 #~#', 'Lunch break #–#', '午休 #~#', '昼休み #~#'],
  ['경찰청', 'Korean National Police Agency', '韩国警察厅', '警察庁'],
  ['출처: 올림픽공원 안내센터 습득물 공고 · 습득 + #개월 → 송파경찰서 이관', 'Source: Olympic Park found-item notices · found + # month → Songpa Police Station', '来源：奥林匹克公园服务中心拾得物公告 · 拾得后#个月 → 移交松坡警察署', '出典：オリンピック公園案内センターの拾得物公告 · 拾得から#か月 → 松坡警察署へ移管'],
  ['출처: 올림픽공원 및 미사경정공원 유실물 정보 · 습득 + #개월 → 송파경찰서 이관', 'Source: Olympic Park & Misa Boat Racing Park lost & found · found + # month → Songpa Police Station', '来源：奥林匹克公园及渼沙赛艇公园失物信息 · 拾得后#个月 → 移交松坡警察署', '出典：オリンピック公園・渼沙競艇公園の遺失物情報 · 拾得から#か月 → 松坡警察署へ移管'],
  ['일치하는 습득물이 없어요', 'No matching items', '没有匹配的拾得物', '一致する拾得物はありません'],
  ['지갑', 'Wallet', '钱包', '財布'], ['카드지갑', 'Card wallet', '卡包', 'カードケース'], ['가방', 'Bag', '包', 'かばん'], ['휴대폰', 'Phone', '手机', '携帯電話'], ['선글라스', 'Sunglasses', '太阳镜', 'サングラス'], ['모자', 'Hat', '帽子', '帽子'], ['외투', 'Coat', '外套', 'コート'], ['인형', 'Doll', '玩偶', 'ぬいぐるみ'], ['쇼핑백', 'Shopping bag', '购物袋', 'ショッピングバッグ'], ['수첩', 'Notebook', '记事本', '手帳'], ['스마트워치', 'Smartwatch', '智能手表', 'スマートウォッチ'], ['블루투스 이어폰', 'Bluetooth earphones', '蓝牙耳机', 'Bluetoothイヤホン'], ['무선이어폰 케이스', 'Earbuds case', '无线耳机盒', 'ワイヤレスイヤホンケース'], ['여행용 가방', 'Suitcase', '行李箱', 'スーツケース'], ['차 키', 'Car key', '车钥匙', '車の鍵'], ['카메라', 'Camera', '相机', 'カメラ'], ['파우치', 'Pouch', '小包', 'ポーチ'], ['킥보드', 'Kick scooter', '滑板车', 'キックボード'], ['이어폰', 'Earphones', '耳机', 'イヤホン'], ['우산', 'Umbrella', '雨伞', '傘'], ['안경', 'Glasses', '眼镜', 'メガネ'], ['열쇠', 'Key', '钥匙', '鍵'], ['신분증', 'ID card', '身份证', '身分証'], ['장갑', 'Gloves', '手套', '手袋'], ['목도리', 'Scarf', '围巾', 'マフラー'], ['시계', 'Watch', '手表', '時計'], ['책', 'Book', '书', '本'], ['옷', 'Clothes', '衣服', '服'], ['신발', 'Shoes', '鞋', '靴'], ['보조배터리', 'Power bank', '充电宝', 'モバイルバッテリー'], ['텀블러', 'Tumbler', '保温杯', 'タンブラー'], ['기타', 'Other', '其他', 'その他'],
  ['곰말다리 부근', 'Near Gommal Bridge', 'Gommal桥附近', 'コムマル橋付近'],
  ['평화의광장 안', 'Inside Peace Plaza', '和平广场内', '平和の広場内'],
  ['평화의광장 안 세븐일레븐', '7-Eleven in Peace Plaza', '和平广场内7-Eleven', '平和の広場内のセブン-イレブン'],
  ['세븐일레븐 앞 벤치', 'Bench outside 7-Eleven', '7-Eleven前长椅', 'セブン-イレブン前のベンチ'],
  ['SKL전시체험관 뒤편 놀이터', 'Playground behind the SKL exhibition hall', 'SKL展示体验馆后方游乐场', 'SKL展示体験館裏の遊び場'],
  ['공원 안', 'In the park', '公园内', '公園内'],
);
/* 사전 2: 근처 주차장·걷는 길 혼잡(구간 혼잡도)·오늘 추이 — [한국어 틀, English, 中文, 日本語] */
(window.OLLI18N_DICT = window.OLLI18N_DICT || []).push(
  /* 근처 주차장 */
  ['근처 주차장', 'Nearby parking', '附近停车场', '近くの駐車場'],
  ['근처 주차장 지도와 목록', 'Nearby parking map and list', '附近停车场地图与列表', '近くの駐車場の地図と一覧'],
  ['올공 만차 때 근처 주차장 · 시안', 'Nearby parking when Olympic Park is full', '奥林匹克公园满车时的附近停车场', 'オリンピック公園が満車のときの近くの駐車場'],
  ['올공 만차 때 근처 주차장 · 시안 | 올타임', 'Nearby parking | Olltime', '附近停车场 | Olltime', '近くの駐車場 | Olltime'],
  ['머무는 시간', 'Length of stay', '停留时间', '滞在時間'],
  ['#시간 요금', '#-hour fee', '#小时费用', '#時間の料金'],
  ['#시간 예상', 'Est. # h', '预计#小时', '#時間の予定'],
  ['주차장', 'Parking', '停车场', '駐車場'],
  ['걷는 길', 'Walking route', '步行路线', '徒歩ルート'],
  ['걷는 시간', 'Walking time', '步行时间', '徒歩時間'],
  ['운영', 'Hours', '营业', '営業'],
  ['요금', 'Fee', '费用', '料金'],
  ['실시간', 'Live', '实时', 'リアルタイム'],
  ['더 보기', 'Show more', '查看更多', 'もっと見る'],
  ['접기', 'Show less', '收起', '閉じる'],
  ['#곳 더 보기', 'Show # more', '再显示#处', 'あと#か所を表示'],
  ['#곳', '# places', '#处', '#か所'],
  ['무엇', 'What', '说明', '内容'],
  ['위치', 'Location', '位置', '位置'],
  ['한계', 'Limits', '局限', '限界'],
  ['보기', 'Show', '显示', '表示'],
  ['결제 방법', 'Payment', '支付方式', '支払い方法'],
  ['면 수', 'Spaces', '车位数', '台数'],
  ['높이·기계식', 'Height · mechanical', '限高·机械式', '高さ・機械式'],
  ['#면 · 부설', '# spaces · building lot', '#个车位 · 附属', '#台分 · 付設'],
  ['정보 없음', 'No info', '无信息', '情報なし'],
  ['서버에 닿지 못함', 'Server unreachable', '无法连接服务器', 'サーバーに接続できません'],
  ['누구나 쓸 수 있는 곳', 'Open to everyone', '所有人可用', '誰でも使える駐車場'],
  ['누구나 쓸 수 있는 곳 #곳', 'Open to everyone: #', '所有人可用：#处', '誰でも使える駐車場 #か所'],
  ['누구나 쓸 수 있는 곳(번호 = KSPO DOME에서 직선으로 가까운 순, 크기 = 면 수)', 'Open to everyone (number = closest to KSPO DOME in a straight line, size = spaces)', '所有人可用（编号 = 距KSPO DOME直线距离由近到远，大小 = 车位数）', '誰でも使える駐車場（番号＝KSPO DOMEから直線で近い順、大きさ＝台数）'],
  ['조건부', 'Conditional', '有条件', '条件付き'],
  ['조건부까지 모두', 'Include conditional', '包括有条件的', '条件付きも含めて表示'],
  ['가게 손님 우선일 수 있음', 'May favor shop customers', '可能优先店铺顾客', '店舗の客優先の可能性'],
  ['예식 손님 우선일 수 있음', 'May favor wedding guests', '可能优先婚礼宾客', '挙式の客優先の可能性'],
  ['방문객 우선', 'Visitors first', '访客优先', '来訪者優先'],
  ['거주자 우선', 'Residents first', '居民优先', '居住者優先'],
  ['고객 전용', 'Customers only', '仅限顾客', '利用客専用'],
  ['환자 우선', 'Patients first', '患者优先', '患者優先'],
  ['작음(#면 미만)', 'Small (under # spaces)', '较小（不足#个车位）', '小規模（#台未満）'],
  ['구간형(요금·시간 정보 없음)', 'Street section (no fee or hours info)', '路段型（无费用·时间信息）', '区間型（料金・時間情報なし）'],
  ['요금·운영 정보 없음(누구나 쓸 수 있는지 모름)', 'No fee or hours info (may not be public)', '无费用·营业信息（不确定是否公众可用）', '料金・営業情報なし（誰でも使えるか不明）'],
  ['평일', 'Weekdays', '工作日', '平日'],
  ['토', 'Sat', '周六', '土'],
  ['일·공휴일', 'Sun & holidays', '周日及公休日', '日・祝日'],
  ['토·일요일', 'Sat–Sun', '周六日', '土日'],
  ['요일', 'Day of week', '星期', '曜日'],
  ['평일 #에 닫음', 'Weekdays: closes #', '工作日 #关闭', '平日 #閉場'],
  ['토 #에 닫음', 'Sat: closes #', '周六 #关闭', '土 #閉場'],
  ['일·공휴일 #에 닫음', 'Sun & holidays: closes #', '周日及公休日 #关闭', '日・祝 #閉場'],
  ['평일 운영시간 정보 없음', 'Weekdays: no hours info', '工作日：无营业时间信息', '平日：営業時間の情報なし'],
  ['토 운영시간 정보 없음', 'Sat: no hours info', '周六：无营业时间信息', '土：営業時間の情報なし'],
  ['일·공휴일 운영시간 정보 없음', 'Sun & holidays: no hours info', '周日及公休日：无营业时间信息', '日・祝：営業時間の情報なし'],
  ['평일 #부터', 'Weekdays: from #', '工作日 #起', '平日 #から'],
  ['평일 #~#', 'Weekdays #–#', '工作日 #~#', '平日 #~#'],
  ['토 #~#', 'Sat #–#', '周六 #~#', '土 #~#'],
  ['일·공휴일 #~#', 'Sun & holidays #–#', '周日及公休日 #~#', '日・祝 #~#'],
  ['토 #', 'Sat #', '周六 #', '土 #'],
  ['평일 #시', 'Weekdays #:00', '工作日 #点', '平日 #時'],
  ['#분 #원, 이후 #분당 #원', '₩{2} for {1} min, then ₩{4} per {3} min', '#分钟#韩元，之后每#分钟#韩元', '#分#ウォン、以降#分ごとに#ウォン'],
  ['#원', '₩#', '#韩元', '#ウォン'],
  ['직선 #m', '# m straight-line', '直线#米', '直線#m'],
  ['서쪽', 'West side', '西侧', '西側'],
  ['고른 시간만큼 세워 둘 때 기본·추가 요금으로 셈한 값이에요(하루 최대 요금이 있으면 그 안에서). 감면은 넣지 않았어요.', 'Calculated from the base and extra fees for the chosen length of stay (capped at the daily maximum if there is one). Discounts are not included.', '按所选停车时间的基本·追加费用计算（如有每日上限则不超过上限）。未计入减免。', '選んだ時間だけ停めた場合の基本・追加料金で計算した値です（1日の上限がある場合はその範囲内）。割引は含みません。'],
  ['공연 날 이 주차장들도 차는지는 자료가 없어요. 서울시 목록의 갱신일이 #~#년으로 섞여 있고, 현장 확인은 안 했어요.', 'There is no data on whether these lots also fill up on show days. The Seoul list was updated anywhere from # to #, and the lots were not checked on site.', '没有关于演出日这些停车场是否也会停满的数据。首尔市列表的更新日期在#~#年之间不等，也未进行现场确认。', '公演日にこれらの駐車場も満車になるかのデータはありません。ソウル市の一覧の更新日は#〜#年と混在しており、現地確認はしていません。'],
  ['공원 주차장({G})이 만차일 때 안내할 근처 주차장 후보예요. 공원 밖이거나 실시간 합계에 안 잡히는 공원 둘레 주차장이에요.', 'Nearby options for when the park lots ({G}) are full: lots outside the park, or around the park and not included in the live total.', '公园停车场（{G}）满车时可推荐的附近停车场：公园外或未计入实时合计的公园周边停车场。', '公園の駐車場（{G}）が満車のときに案内する近くの駐車場の候補です。公園の外、またはリアルタイム合計に含まれない公園周辺の駐車場です。'],
  ['빈자리를 실시간으로 주는 곳만 조회 시각과 지금 서 있는 차 대수를 적었어요. 면은 주차 칸 하나(차 #대 자리)예요. #% 넘게 차면 도착했을 때 자리가 없을 수 있다고 봐요. 값은 서울시 시영주차장 실시간 주차대수 정보에서 받고, 페이지를 열어 둔 동안 #분마다 다시 받아요.', 'Only lots that report live space counts show the time checked and the number of parked cars. One space fits # car. Above #% full, there may be no space by the time you arrive. Values come from Seoul\'s live data for city-run lots and refresh every # min while the page is open.', '仅对提供实时空位的停车场标注查询时间和当前停放车辆数。一个车位可停#辆车。超过#%时，到达时可能没有空位。数据来自首尔市市营停车场实时停车数信息，页面打开期间每#分钟更新一次。', 'リアルタイムの空き情報を提供する駐車場だけ、照会時刻と現在の駐車台数を記しています。1台分は車#台の区画です。#%を超えると到着時に空きがない可能性があります。値はソウル市の市営駐車場リアルタイム駐車台数情報から取得し、ページを開いている間#分ごとに更新します。'],
  ['서울시 주차정보안내시스템에 올라 있는 송파·강동 주차장 중 KSPO DOME #km 안 #곳에서 골랐어요 · 분석용 미리보기', 'Chosen from {2} Songpa and Gangdong lots within {1} km of KSPO DOME in the Seoul parking information system · analysis preview', '从首尔市停车信息系统中KSPO DOME #公里范围内的松坡·江东#个停车场中挑选 · 分析用预览', 'ソウル市駐車情報案内システムに載っている松坡・江東の駐車場のうちKSPO DOMEから#km以内の#か所から選びました · 分析用プレビュー'],
  ['요금이 공개돼 있고, 평일·토·일·공휴일 모두 #시 이후까지 열고, #면 이상인 곳이에요. 고객 전용·병원·거주자 우선·가게 손님 우선으로 보이는 곳, 요금이나 운영시간 정보가 없는 곳은 조건부로 뺐어요.', 'Fees are published, it is open past #:00 on weekdays, Saturdays, Sundays and holidays, and it has at least # spaces. Lots that look customer-only, hospital, resident-first or shop-first, or lack fee or hours info, are listed as conditional.', '费用公开、工作日·周六·周日及公休日均营业至#点以后、车位不少于#个的停车场。看似仅限顾客·医院·居民优先·店铺顾客优先的，或无费用·营业时间信息的，归入有条件。', '料金が公開され、平日・土・日・祝日いずれも#時以降まで開いていて、#台分以上の駐車場です。利用客専用・病院・居住者優先・店舗の客優先に見えるもの、料金や営業時間の情報がないものは条件付きに分けました。'],
  ['주차장을 누르면 그때 도보 길과 시간을 불러와 지도에 그려요. 누르기 전 회색 선과 시간은 미리 잰 길이에요(시속 #km). 공연 전후 사람이 많으면 더 걸려요. 조건부 주차장은 직선거리 × # 어림이에요.', 'Tap a lot to load and draw its walking route and time. Before that, the grey lines and times are pre-measured (# km/h). It takes longer when crowds are heavy before and after shows. Conditional lots use straight-line distance × # as an estimate.', '点击停车场时加载步行路线和时间并在地图上显示。点击前的灰色线和时间为预先测量值（时速#公里）。演出前后人多时会更久。有条件停车场按直线距离×#估算。', '駐車場を押すと、その時点で徒歩ルートと時間を読み込んで地図に描きます。押す前の灰色の線と時間は事前に測った値です（時速#km）。公演前後で人が多いと時間がかかります。条件付きの駐車場は直線距離×#の概算です。'],
  ['지도 점이나 오른쪽 줄을 누르면 그 주차장 정보와 도보 길·시간이 나와요.', 'Tap a dot on the map or a row on the right to see that lot and its walking route and time.', '点击地图上的点或右侧的行，可查看该停车场信息及步行路线·时间。', '地図の点か右の行を押すと、その駐車場の情報と徒歩ルート・時間が表示されます。'],
  ['출처: 서울시 주차정보안내시스템 · 공공데이터포털 · 도보 경로: 카카오맵 · 지도 © OpenStreetMap 기여자', 'Sources: Seoul parking information system · Public Data Portal · Walking routes: Kakao Map · Map © OpenStreetMap contributors', '来源：首尔市停车信息系统 · 公共数据门户 · 步行路线：Kakao地图 · 地图 © OpenStreetMap贡献者', '出典：ソウル市駐車情報案内システム · 公共データポータル · 徒歩ルート：カカオマップ · 地図 © OpenStreetMap貢献者'],
  ['주차장: 서울특별시 주차정보안내시스템(#-#-# 조회), 공공데이터포털 전국주차장정보표준데이터(공영, #-# 기준) · 실시간: 서울특별시 공공데이터(서울시 시영주차장 실시간 주차대수 정보) · 도보 경로: 카카오맵 · 지도 © OpenStreetMap 기여자', 'Parking: Seoul parking information system (checked #-#-#), Public Data Portal national parking standard data (public, as of #-#) · Live: Seoul Open Data (city-run lot live counts) · Walking routes: Kakao Map · Map © OpenStreetMap contributors', '停车场：首尔市停车信息系统（#-#-#查询）、公共数据门户全国停车场标准数据（公营，#-#为准）· 实时：首尔市公共数据（市营停车场实时停车数）· 步行路线：Kakao地图 · 地图 © OpenStreetMap贡献者', '駐車場：ソウル特別市駐車情報案内システム（#-#-#照会）、公共データポータル全国駐車場標準データ（公営、#-#時点）· リアルタイム：ソウル特別市公共データ（市営駐車場リアルタイム台数）· 徒歩ルート：カカオマップ · 地図 © OpenStreetMap貢献者'],
  ['올림픽공원 {G} 주차장', 'Olympic Park {G} parking', '奥林匹克公园{G}停车场', 'オリンピック公園{G}駐車場'],
  ['서울송파 올림픽공원 회관 외 주차장', 'Olympic Park hall area parking (Songpa)', '首尔松坡奥林匹克公园会馆外停车场', 'ソウル松坡オリンピック公園会館ほか駐車場'],
  ['올림픽파크 센트레빌 주차장', 'Olympic Park Centreville parking', 'Olympic Park Centreville停车场', 'オリンピックパーク・センターヴィル駐車場'],
  /* 걷는 길 혼잡(구간 혼잡도) */
  ['구간 혼잡도', 'Walkway crowding', '路段拥挤度', '区間の混雑度'],
  ['구간 혼잡도 | 올타임', 'Walkway crowding | Olltime', '路段拥挤度 | Olltime', '区間の混雑度 | Olltime'],
  ['구간 혼잡도 지도', 'Walkway crowding map', '路段拥挤度地图', '区間の混雑度の地図'],
  ['구간 혼잡도 지도와 방향별 목록', 'Walkway crowding map and list by direction', '路段拥挤度地图与分方向列表', '区間の混雑度の地図と方向別の一覧'],
  ['오늘 사람 수와 주차 대수 추이', "Today's people and parking trend", '今日人数与停车数趋势', '今日の人数と駐車台数の推移'],
  ['관객이 #명 넘는 공연 날, 공연장에서 역과 문까지 가는 길이 구간마다 얼마나 붐비는지 보여 줘요.', 'On days with shows of over # people, shows how crowded each stretch is from the venue to the stations and gates.', '展示观众超过#人的演出日，从演出场馆到车站和出入口的各路段拥挤程度。', '観客が#人を超える公演日に、会場から駅や門までの道が区間ごとにどれだけ混むかを示します。'],
  ['#년 큰 공연 날의 보통 모습이에요. 오늘 실제로 잰 값이 아니에요.', 'A typical # major show day, not measured today.', '这是#年大型演出日的一般情况，并非今天的实测值。', '#年の大型公演日の典型的な様子です。今日実際に測った値ではありません。'],
  ['#년 KSPO DOME 공연 날', '# KSPO DOME show days', '#年KSPO DOME演出日', '#年 KSPO DOME公演日'],
  ['시작 #시간 전', '# h before start', '开始前#小时', '開始#時間前'],
  ['시작 #~#시간 전', '#–# h before start', '开始前#~#小时', '開始#〜#時間前'],
  ['시작 전 #시간', 'Last # h before start', '开始前#小时内', '開始前の#時間'],
  ['끝나고 #시간', '# h after the end', '结束后#小时', '終了後#時間'],
  ['끝난 뒤 #시간', '# h after the end', '结束后#小时', '終了後#時間'],
  ['끝나고 #~#시간', '#–# h after the end', '结束后#~#小时', '終了後#〜#時間'],
  ['공연 기준 시각', 'Time relative to the show', '以演出为基准的时间', '公演基準の時刻'],
  ['(지도에서 문 네모의 색은 나가는 차, 길 선의 색은 걷는 사람이에요)', '(On the map, gate squares show cars leaving and path lines show people walking)', '（地图上出入口方块的颜色表示出车，路线的颜色表示步行人数）', '（地図の門の四角の色は出ていく車、道の線の色は歩く人を表します）'],
  ['사람 수는 교통카드와 생활인구로 확인된 만큼만 세서 실제보다 적을 수 있어요. 주차 대수는 쓰지 않았고, 혼잡 단계는 올타임이 정한 기준이에요. © OpenStreetMap 기여자', 'People counts include only what transit cards and mobile population data confirm, so they may be lower than reality. Parking counts are not used, and the crowding levels are Olltime\'s own thresholds. © OpenStreetMap contributors', '人数只计入交通卡和生活人口数据确认的部分，可能少于实际。未使用停车数，拥挤等级为Olltime自定标准。© OpenStreetMap贡献者', '人数は交通カードと生活人口で確認できた分だけ数えているため、実際より少ない場合があります。駐車台数は使っておらず、混雑段階はOlltimeが定めた基準です。© OpenStreetMap貢献者'],
  ['서울특별시 공공데이터 · 서울교통공사 · 한국체육산업개발 · © OpenStreetMap 기여자', 'Seoul Open Data · Seoul Metro · KSPO & Co. · © OpenStreetMap contributors', '首尔市公共数据 · 首尔交通公社 · 韩国体育产业开发 · © OpenStreetMap贡献者', 'ソウル特別市公共データ · ソウル交通公社 · 韓国体育産業開発 · © OpenStreetMap貢献者'],
  ['지도를 불러오지 못했어요. 아래 구간 목록은 그대로 볼 수 있어요.', "The map couldn't load. The list of sections below is still available.", '地图加载失败。仍可查看下方的路段列表。', '地図を読み込めませんでした。下の区間一覧はそのまま見られます。'],
  ['구간 인원', 'People per section', '路段人数', '区間の人数'],
  ['인원 근거', 'Basis for counts', '人数依据', '人数の根拠'],
  ['근거·방법', 'Basis & method', '依据·方法', '根拠・方法'],
  ['단계·한계', 'Levels & limits', '等级·局限', '段階・限界'],
  ['단계 (#시간)', 'Levels (# h)', '等级（#小时）', '段階（#時間）'],
  ['기준 자료', 'Reference data', '基准数据', '基準データ'],
  ['시간 단위', 'Time unit', '时间单位', '時間単位'],
  ['방향 옆 단계', 'Level beside each direction', '方向旁的等级', '方向の横の段階'],
  ['차로', 'Roadway', '车道', '車道'],
  ['차로 단계', 'Roadway level', '车道等级', '車道の段階'],
  ['역 앞 구역', 'Area in front of the station', '站前区域', '駅前エリア'],
  ['처음', 'First', '起点', '最初'],
  ['처음 #m', 'First # m', '起点#米', '最初の#m'],
  [', 그다음 #m', ', then # m', '，然后#米', '、続いて#m'],
  ['이어서 약 #m', 'Continue about # m', '继续约#米', 'そのまま約#m'],
  ['출처', 'Source', '来源', '出典'],
  ['운영자 화면', 'Operator view', '运营者画面', '運営者画面'],
  ['오늘의 추이', "Today's trend", '今日趋势', '今日の推移'],
  ['남·북', 'South · North', '南·北', '南・北'],
  ['동·서', 'East · West', '东·西', '東・西'],
  ['{S} 방향 (동쪽)', 'Toward {S} (east)', '往{S}方向（东）', '{S}方面（東）'],
  ['{S} 방향 (서쪽)', 'Toward {S} (west)', '往{S}方向（西）', '{S}方面（西）'],
  ['{S} 방향 (서쪽 끝)', 'Toward {S} (far west)', '往{S}方向（最西端）', '{S}方面（西端）'],
  ['{G}·성내동 방향 (북쪽)', 'Toward {G} · Seongnae-dong (north)', '往{G}·城内洞方向（北）', '{G}・城内洞方面（北）'],
  ['{G}·방이동 방향 (남쪽)', 'Toward {G} · Bangi-dong (south)', '往{G}·芳荑洞方向（南）', '{G}・芳荑洞方面（南）'],
  ['여유 #시간에 #명 미만', 'Relaxed: under {2} people per {1} h', '宽松：每#小时少于#人', '余裕：#時間に#人未満'],
  ['보통 #~#명', 'Moderate: #–# people', '一般：#~#人', '普通：#〜#人'],
  ['약간 혼잡 #~#명', 'Slightly crowded: #–# people', '稍拥挤：#~#人', 'やや混雑：#〜#人'],
  ['혼잡 #명 이상', 'Crowded: # or more', '拥挤：#人以上', '混雑：#人以上'],
  ['#시간에 #명, #명, #명을 경계로 나눠요. 올타임이 공원 안 구간끼리 견주려고 정한 기준이에요.', 'Split at {2}, {3} and {4} people per {1} h. These are Olltime\'s thresholds for comparing sections within the park.', '以每#小时#人、#人、#人为界划分。这是Olltime为比较公园内各路段而定的标准。', '#時間あたり#人、#人、#人を境に分けます。公園内の区間どうしを比べるためにOlltimeが定めた基準です。'],
  ['그 구간을 지나는 모든 방향의 사람 수를 더해요.', 'Adds up people passing through that section in every direction.', '把经过该路段所有方向的人数相加。', 'その区間を通るすべての方向の人数を足します。'],
  ['그 방향 길 전체를 구간 길이만큼 무게를 둬 평균 낸 단계예요.', 'The level averaged over the whole route in that direction, weighted by section length.', '按路段长度加权，对该方向整条路线求平均得到的等级。', 'その方向の道全体を区間の長さで重み付けして平均した段階です。'],
  ['#분에 #m를 걷는다고 보고 계산해요.', 'Assumes walking {2} m per {1} min.', '按每#分钟步行#米计算。', '#分に#m歩くとして計算します。'],
  ['#시간 단위로 봐요. 실제로는 {D} 공연이 끝나고 #분 만에 공원 인원이 #명 줄기도 했어요.', 'Measured per {1} h. In reality, after the show on {D} the park population fell by {3} people within {2} min.', '以#小时为单位。实际上{D}演出结束后#分钟内公园人数曾减少#人。', '#時間単位で見ます。実際には{D}の公演終了後#分で公園の人数が#人減ったこともあります。'],
  ['길 폭 #m를 #분에 지나는 사람 수로 A #명 이하, B #명 이하, C #명 이하, D #명 이하, E #명 이하예요. 길 폭을 몰라 이 등급으로 바꾸지는 않았어요.', 'People passing # m of path width per # min: A up to #, B up to #, C up to #, D up to #, E up to #. Path widths are unknown, so levels are not converted to these grades.', '以每#米路宽每#分钟通过人数计：A不超过#人，B不超过#人，C不超过#人，D不超过#人，E不超过#人。因路宽不明，未换算为这些等级。', '道幅#mを#分に通る人数で、Aは#人以下、Bは#人以下、Cは#人以下、Dは#人以下、Eは#人以下です。道幅が分からないため、この等級には換算していません。'],
  ['보행 서비스수준 (도로용량편람)', 'Pedestrian level of service (Korea Highway Capacity Manual)', '步行服务水平（道路通行能力手册）', '歩行者サービス水準（道路容量便覧）'],
  ['예 (폭 #m)', 'Example (# m wide)', '例（宽#米）', '例（幅#m）'],
  ['폭 #m 길을 #분에 #명이 지나면 #m에 #분 약 #명이라 B 등급이에요(가장 적게 잡은 값).', 'If {3} people pass a {1}-m-wide path in {2} min, that is about {6} per {4} m per {5} min, grade B (lowest estimate).', '若{2}分钟内有{3}人通过宽{1}米的路，则每{4}米每{5}分钟约{6}人，为B级（最低估计）。', '幅#mの道を#分に#人が通ると、#mあたり#分に約#人でB等級です（最も少なく見積もった値）。'],
  ['공원 둘레 #m 안 생활인구(#m 칸)가 같은 요일 공연 없는 날보다 늘어난 만큼이에요. #일을 봤어요. 머문 사람만 잡히고 지나가기만 한 사람은 거의 잡히지 않아요.', 'The increase in mobile population ({2}-m cells) within {1} m of the park versus the same weekday without a show, over {3} days. Only people who stayed are counted; people just passing through are barely captured.', '公园周边#米内的生活人口（#米网格）比同星期无演出日增加的部分，共观察#天。只统计停留的人，路过的人几乎统计不到。', '公園周辺#m以内の生活人口（#mメッシュ）が、同じ曜日の公演のない日より増えた分です。#日分を見ました。滞在した人だけが捉えられ、通り過ぎただけの人はほとんど捉えられません。'],
  ['교통카드로 본 역 승하차가 같은 요일 평소보다 늘어난 만큼이에요. #일을 봤고, 끝난 뒤는 차가 나가기 시작한 시각에 맞춰 #일을 봤어요.', 'The increase in station taps (transit cards) over a normal same weekday. # days observed; after the show, # days aligned to when cars began leaving.', '按交通卡统计的车站上下车人数比同星期平日增加的部分。观察了#天，结束后的部分按车辆开始驶出的时间对齐观察了#天。', '交通カードで見た駅の乗降が、同じ曜日の普段より増えた分です。#日分を見て、終了後は車が出始めた時刻に合わせて#日分を見ました。'],
  ['역을 드나드는 사람 중 #~#분 분량만 잡혀요.', 'Only about #–# min worth of people entering and leaving the station are captured.', '进出车站的人只能统计到约#~#分钟的量。', '駅を出入りする人のうち#〜#分ぶんだけが捉えられます。'],
  ['끝난 뒤 늘어난 승차는 관객의 약 #%예요. 그래서 실제 인원은 화면 값보다 많아요.', 'Extra boardings after the show are about #% of the audience, so the real numbers are higher than shown.', '结束后增加的乘车人数约为观众的#%，因此实际人数多于画面数值。', '終了後に増えた乗車は観客の約#%です。そのため実際の人数は画面の値より多くなります。'],
  ['지하철로 확인된 사람', 'People confirmed by subway data', '通过地铁确认的人数', '地下鉄で確認できた人'],
  ['택시, 멀리까지 걸어가는 사람', 'Taxis, people walking further', '出租车、步行较远的人', 'タクシー、遠くまで歩く人'],
  ['자동차, 택시, 걸어온 사람', 'Cars, taxis, people on foot', '汽车、出租车、步行来的人', '車、タクシー、歩いて来た人'],
  ['이 방향으로 확인된 사람: #시간에 약 #명. 근거: #·{L} {S} 승하차가 늘어난 만큼이에요. {G}에서 역 출구까지 #m 구간에서 걷는 사람과 나가는 차가 만나요.', 'Confirmed in this direction: about {2} people per {1} h. Basis: the increase in Line {3}/{L} taps at {S}. Walkers and departing cars meet on the {4} m stretch from {G} to the station exit.', '此方向确认的人数：每#小时约#人。依据：{S} #·{L}上下车增加的部分。从{G}到车站出口的#米路段，步行者与驶出的车辆交汇。', 'この方向で確認できた人：#時間に約#人。根拠：{S}の#・{L}の乗降が増えた分です。{G}から駅の出口までの#mの区間で、歩く人と出ていく車が交わります。'],
  ['이 역 쪽으로 가는 사람은 거의 없어요. 첫 구간만 다른 방향과 같이 써요. 공연 날 {S} 승하차는 평소와 같아요.', 'Few people head toward this station. Only the first section is shared with other directions. On show days, {S} taps are the same as usual.', '去往这个车站的人很少。只有第一段与其他方向共用。演出日{S}的上下车人数与平时相同。', 'この駅の方へ行く人はほとんどいません。最初の区間だけ他の方向と共有します。公演日の{S}の乗降は普段と同じです。'],
  ['이 역 쪽으로 가는 사람은 거의 없어요. 첫 구간만 다른 방향과 같이 써요. 공연 날 {S} 승하차는 평소와 #명 넘게 차이 나지 않아요.', 'Few people head toward this station. Only the first section is shared with other directions. On show days, {S} taps differ from usual by no more than #.', '去往这个车站的人很少。只有第一段与其他方向共用。演出日{S}的上下车人数与平时相差不超过#人。', 'この駅の方へ行く人はほとんどいません。最初の区間だけ他の方向と共有します。公演日の{S}の乗降は普段と#人以上の差はありません。'],
  ['공원 바깥 구역에 머문 사람이 #명 늘었어요(지나가기만 한 사람은 거의 잡히지 않아요). 근거: 기지국 자료로 본 북쪽 성내동 구역에 머문 사람이 약 #명 늘었어요. 성내동 유동인구 센서는 변화가 없어요.', 'People staying in the area outside the park rose by # (people just passing are barely captured). Basis: mobile data shows about # more people staying in Seongnae-dong to the north. The Seongnae-dong foot-traffic sensor shows no change.', '公园外区域停留的人增加了#人（路过的人几乎统计不到）。依据：基站数据显示北侧城内洞区域停留的人增加约#人。城内洞流动人口传感器无变化。', '公園の外のエリアに滞在した人が#人増えました（通り過ぎただけの人はほとんど捉えられません）。根拠：基地局データで見た北側の城内洞エリアの滞在者が約#人増えました。城内洞の人流センサーに変化はありません。'],
  ['공원 바깥 구역에 머문 사람이 #명 늘었어요(지나가기만 한 사람은 거의 잡히지 않아요). 근거: 기지국 자료로 본 남쪽 방이동 구역에 머문 사람이 늘어난 만큼이에요. 이 구역은 평소에도 #만 명이 넘어 오차가 커요. 남쪽 버스 승차는 평소와 같아요.', 'People staying in the area outside the park rose by # (people just passing are barely captured). Basis: the increase in people staying in Bangi-dong to the south per mobile data. This area normally has over #0,000 people, so the error is large. Bus boardings to the south are the same as usual.', '公园外区域停留的人增加了#人（路过的人几乎统计不到）。依据：基站数据显示南侧芳荑洞区域停留人数增加的部分。该区域平时也超过#万人，误差较大。南侧公交乘车与平时相同。', '公園の外のエリアに滞在した人が#人増えました（通り過ぎただけの人はほとんど捉えられません）。根拠：基地局データで見た南側の芳荑洞エリアの滞在者が増えた分です。このエリアは普段から#万人を超えるため誤差が大きいです。南側のバス乗車は普段と同じです。'],
  ['공연 날 {S} 정류장에서 하루 약 #명 늘어요. 남쪽 정류장 #곳은 평소와 같아요.', 'On show days, about # more people a day use the {S} bus stop. The # stops to the south are unchanged.', '演出日{S}公交站每天约增加#人。南侧#个车站与平时相同。', '公演日は{S}のバス停で1日約#人増えます。南側の#か所のバス停は普段と同じです。'],
  ['나가는 차의 #%가 이 문으로 나가요(같은 주차장과 이어져 있어요).', '#% of departing cars use this gate (it connects to the same lot).', '#%的驶出车辆从此门离开（与同一停车场相连）。', '出ていく車の#%がこの門から出ます（同じ駐車場とつながっています）。'],
  ['#시 이후 나가는 차의 #%가 이 두 문으로 나가요. #분에 최대 약 #대가 나가고, 이 상태가 #~#분 이어져요.', 'After {1}:00, {2}% of departing cars use these two gates. Up to about {4} cars leave per {3} min, and this lasts {5}–{6} min.', '#点以后驶出车辆的#%从这两个门离开。每#分钟最多约#辆驶出，这种状态持续#~#分钟。', '#時以降に出ていく車の#%がこの2つの門から出ます。#分に最大約#台が出て、この状態が#〜#分続きます。'],
  ['문마다 #분에 최대 약 #대가 나가는 것을 기준으로 해요(#일 기록).', 'Based on up to about {2} cars per gate per {1} min ({3} days of records).', '以每个门每#分钟最多约#辆驶出为基准（#天记录）。', '門ごとに#分に最大約#台が出ることを基準にします（#日分の記録）。'],
  /* 오늘 추이 */
  ['공원 안 사람 수', 'People in the park', '公园内人数', '公園内の人数'],
  ['공원 안 사람 수 추이', 'People in the park: trend', '公园内人数趋势', '公園内の人数の推移'],
  ['주차 대수', 'Parked cars', '停车数', '駐車台数'],
  ['주차 대수 추이', 'Parked cars: trend', '停车数趋势', '駐車台数の推移'],
  ['주차 예상', 'Parking forecast', '停车预计', '駐車予測'],
  ['주차장 차량', 'Cars in the lots', '停车场车辆', '駐車場の車'],
  ['인원 추정', 'Estimated people', '人数估算', '人数の推定'],
  ['서울시 인원 범위', 'Seoul range', '首尔市人数范围', 'ソウル市の人数範囲'],
  ['서울시 실측', 'Seoul measured', '首尔市实测', 'ソウル市の実測'],
  ['서울시 예보', 'Seoul forecast', '首尔市预报', 'ソウル市の予報'],
  ['서울시 예보 (#시간 전)', 'Seoul forecast (# h ahead)', '首尔市预报（#小时前）', 'ソウル市の予報（#時間前）'],
  ['서울시 혼잡 예보', 'Seoul crowding forecast', '首尔市拥挤预报', 'ソウル市の混雑予報'],
  ['#시간 전 예측', 'Forecast # h ahead', '#小时前预测', '#時間前の予測'],
  ['#시간 전 예보', 'Forecast # h ahead', '#小时前预报', '#時間前の予報'],
  ['굵은 선', 'Thick line', '粗线', '太い線'],
  ['구역 선택', 'Choose area', '选择区域', 'エリアを選ぶ'],
  ['방법', 'Method', '方法', '方法'],
  ['현재', 'Current', '当前', '現在'],
  ['표로 보기', 'View as table', '以表格查看', '表で見る'],
  ['하루 중 시각', 'Time of day', '一天中的时间', '1日の時刻'],
  ['기록을 불러오지 못했어요', "Couldn't load the records", '无法加载记录', '記録を読み込めませんでした'],
  ['공원 안 사람 수와 주차장 차량 수예요. 실제 값은 #분마다 새로 받고, 아직 오지 않은 시각은 예상으로 그려요.', 'People in the park and cars in the lots. Actual values refresh every # min; times still to come are drawn as forecasts.', '公园内人数与停车场车辆数。实际值每#分钟更新，尚未到来的时间以预计值显示。', '公園内の人数と駐車場の車の数です。実際の値は#分ごとに更新し、まだ来ていない時刻は予測で描きます。'],
  ['추정 인원이에요. 항상 서울시 범위 안에 오도록 맞춰요.', 'Estimated count, always kept within the Seoul range.', '这是估算人数，始终调整在首尔市的范围内。', '推定人数です。常にソウル市の範囲内に収まるよう合わせます。'],
  ['서울시는 사람 수를 범위로 알려 줘요. #만 명 미만은 #명, #만 명 이상은 #명 단위예요.', 'Seoul reports people as a range: in steps of {2} below {1}0,000, and {4} at {3}0,000 or more.', '首尔市以范围公布人数：不足#万人时以#人为单位，#万人以上以#人为单位。', 'ソウル市は人数を範囲で示します。#万人未満は#人単位、#万人以上は#人単位です。'],
  ['그날 새벽 값에서 시작해 #년 생활인구의 날 종류별 하루 모양(월~목, 금, 토, 일·공휴일, 큰 공연 날)을 따라가요. 서울시 범위가 바뀌는 순간마다 다시 맞추고, 월~목에는 공원 둘레 주민이 늘고 주는 만큼도 넣어요. 주차 대수는 쓰지 않아요.', 'Starts from that day\'s early-morning value and follows the # mobile-population daily shape for the type of day (Mon–Thu, Fri, Sat, Sun & holidays, major show days). It re-aligns whenever the Seoul range changes, and on Mon–Thu adds the rise and fall of residents around the park. Parking counts are not used.', '从当天凌晨的值出发，按#年生活人口中各类日期（周一至周四、周五、周六、周日及公休日、大型演出日）的全天形态推算。每当首尔市范围变化时重新校准，周一至周四还计入公园周边居民的增减。不使用停车数。', 'その日の早朝の値から始め、#年の生活人口の曜日タイプ別の1日の形（月〜木、金、土、日・祝、大型公演日）に沿います。ソウル市の範囲が変わるたびに合わせ直し、月〜木は公園周辺の住民の増減も加えます。駐車台数は使いません。'],
  ['#년 같은 종류 날의 중앙값에 그날 새벽 대수를 맞추고 지난 기록에서 배운 차이를 더한 값에서 시작해요. 가장 최근 실제 값이 이 값과 다른 만큼을, 시간이 지나도 남는 비율만큼 더해요.', 'Starts from the median of the same type of day in #, matched to that day\'s early-morning count, plus the differences learned from past records. Adds the gap between the latest actual value and this starting value, scaled by how much of it persists over time.', '从#年同类日期的中位数出发，按当天凌晨的车辆数校准，并加上从过往记录中学到的差值。再把最新实际值与该值的差，按随时间残留的比例加上。', '#年の同じタイプの日の中央値をその日の未明の台数に合わせ、過去の記録から学んだ差を加えた値から始めます。最新の実際の値がこの値と違う分を、時間が経っても残る割合だけ加えます。'],
  ['공연이 끝난 뒤', 'After the show', '演出结束后', '公演が終わった後'],
  ['큰 공연 날 출차 알림이 울리면, 저장된 공연 날에서 배운 실제로 빠지는 모양으로 남은 시간을 그려요. 주차는 알림 #분 전부터 #시간에 약 절반, #시간에 약 #%가 빠져요. 사람 수는 서울시 값이 #분 늦게 들어와 #시간에 약 #%, #시간에 약 #%가 빠져요. 가까운 #시간은 원래 식과 섞어요.', 'On big show days, once the exit alert fires, the rest of the day follows how crowds actually drained on stored show days. Counted from {1} minutes before the alert, parking drops by about half within {2} hour and about {4}% within {3} hours. People counts arrive {5} minutes late from Seoul and drop about {7}% within {6} hour and about {9}% within {8} hours. The nearest {10} hour is blended with the usual method.', '大型演出日出车提醒响起后，按已保存演出日实际散去的形态画出剩余时间。停车从提醒前#分钟起，#小时内约减一半，#小时内约减#%。人数因首尔市数据晚#分钟到达，#小时内约减#%，#小时内约减#%。最近#小时与原方法混合。', '大型公演の日に出庫アラートが鳴ると、保存した公演日で実際に減っていった形で残りの時間を描きます。駐車はアラートの#分前から#時間で約半分、#時間で約#%減ります。人数はソウル市の値が#分遅れて届き、#時間で約#%、#時間で約#%減ります。直近#時間は元の方法と混ぜます。'],
  ['지난 기록에서 배운 차이', 'Differences learned from past records', '从过往记录学到的差值', '過去の記録から学んだ差'],
  ['올타임이 {D}부터 저장한 기록에서, 날 종류와 시각마다 #년 모양과 늘 어긋나던 만큼을 평균 냈어요. 주차는 모든 날, 사람 수는 공연 없는 월~목에 써요. 큰 공연 날은 공연 시작 시각에 맞춰 써요. 기록이 적은 시각은 그만큼 덜 반영해요.', 'From the records Olltime has stored since {D}, we averaged how far each day type and time of day kept differing from the # pattern. Parking uses this on every day; people only on Monday to Thursday without shows. On big show days it is aligned to the show start time. Times with few records get less weight.', '根据Olltime自{D}起保存的记录，按日期类型和时刻求出与#年形态的平均偏差。停车用于所有日期，人数只用于无演出的周一至周四。大型演出日按开演时间对齐。记录少的时刻反映得更少。', 'Olltimeが{D}から保存した記録で、日のタイプと時刻ごとに#年の形とずれ続けた分を平均しました。駐車はすべての日、人数は公演のない月〜木に使います。大型公演の日は開演時刻に合わせます。記録が少ない時刻はその分だけ反映を弱めます。'],
  ['사람 수 차이가 남는 비율 (#년 생활인구)', 'Share of the people gap that persists (# mobile population)', '人数差的残留比例（#年生活人口）', '人数の差が残る割合（#年の生活人口）'],
  ['주차 차이가 남는 비율 (#년 #일)', 'Share of the parking gap that persists (#, # days)', '停车差的残留比例（#年#天）', '駐車の差が残る割合（#年#日分）'],
  ['#시간 뒤에 월~목 #%, 다른 날 #%, 큰 공연 날 #%가 남아요. #시간 뒤에는 #%예요.', 'After # h, #% remains on Mon–Thu, #% on other days and #% on major show days. After # h it is #%.', '#小时后，周一至周四残留#%，其他日期#%，大型演出日#%。#小时后为#%。', '#時間後に月〜木は#%、他の日は#%、大型公演日は#%が残ります。#時間後は#%です。'],
  ['공연 없는 날은 #시간 뒤 #%, #시간 뒤 #%, #시간 뒤 #%가 남아요. 큰 공연 날은 #%, #%, #%예요.', 'On days without shows, #h: #%, #h: #%, #h: #% remains. On major show days: #%, #%, #%.', '无演出日，#小时后残留#%，#小时后#%，#小时后#%。大型演出日为#%、#%、#%。', '公演のない日は#時間後#%、#時間後#%、#時間後#%が残ります。大型公演日は#%、#%、#%です。'],
  ['#시간 뒤 값을 그대로 써요. 잘 맞는지는 아직 확인하지 못했어요.', 'Uses the # h value as is. Not yet checked for accuracy.', '直接使用#小时后的值。尚未确认是否准确。', '#時間後の値をそのまま使います。精度はまだ確認できていません。'],
  ['#시간보다 먼 시각', 'Beyond # h', '超过#小时的时间', '#時間より先の時刻'],
  ['{G} 합계 (실측과 예상)', '{G} total (measured and forecast)', '{G}合计（实测与预计）', '{G}合計（実測と予測）'],
  ['{G}으로 들어온 차 (예상)', 'Cars entering via {G} (forecast)', '从{G}进入的车辆（预计）', '{G}から入った車（予測）'],
  ['{G} 구역 (예상)', '{G} area (forecast)', '{G}区域（预计）', '{G}エリア（予測）'],
  ['{G} 구역, 소마미술관 (예상)', '{G} area, SOMA Museum of Art (forecast)', '{G}区域、SOMA美术馆（预计）', '{G}エリア、SOMA美術館（予測）'],
  ['{G} 구역, 올림픽회관·파크텔 (예상)', '{G} area, Olympic Center · Parktel (forecast)', '{G}区域、奥林匹克会馆·Parktel（预计）', '{G}エリア、オリンピック会館・パークテル（予測）'],
  ['서울특별시 공공데이터 · 한국체육산업개발 ·', 'Seoul Open Data · KSPO & Co. ·', '首尔市公共数据 · 韩国体育产业开发 ·', 'ソウル特別市公共データ · 韓国体育産業開発 ·'],
  ['오늘의 추이 | 올타임', "Today's trend | Olltime", '今日趋势 | Olltime', '今日の推移 | Olltime'],
  ['주차장이 만차로 등록된 시각', 'When lots were registered as full', '停车场登记为满车的时间', '駐車場が満車と登録された時刻'],
  ['시각별 만차 등록 건수', 'Full registrations by hour', '各时段满车登记次数', '時刻別の満車登録件数'],
  ['출처: 한국체육산업개발 「주차장 혼잡도 정보」', 'Source: KSPO & Co. "Parking congestion information"', '来源：韩国体育产业开发「停车场拥挤度信息」', '出典：韓国体育産業開発「駐車場混雑度情報」'],
  ['만차 등록 #건 가운데', 'Of # full registrations', '在#次满车登记中', '満車登録#件のうち'],
  ['#건이 토·일요일', '# on Sat–Sun', '#次在周六日', '#件が土日'],
  ['#~#시대에 #건', '{3} between {1}:00 and {2}:00', '#~#点之间#次', '#〜#時台に#件'],
  ['#시대', '#:00 hour', '#点时段', '#時台'],
  ['평일 #건', 'Weekdays #', '工作日#次', '平日#件'],
  ['토·일요일 #건', 'Sat–Sun #', '周六日#次', '土日#件'],
  ['이 몰렸어요.', 'were concentrated.', '较为集中。', 'が集中しました。'],
  ['이었고,', 'and', '，', 'で、'],
  ['# 조용필 공연 시작', '# Cho Yong-pil show starts', '# 赵容弼演出开始', '# チョー・ヨンピル公演開始'],
  ['월~목, 금, 토, 일', 'Mon–Thu, Fri, Sat, Sun', '周一至周四、周五、周六、周日', '月〜木、金、土、日'],
  ['월~목', 'Mon–Thu', '周一至周四', '月〜木'],
  /* 운영 정보·출처 */
  ['운영 정보 출처({D} 확인):', 'Hours source (checked {D}):', '营业信息来源（{D}确认）：', '営業情報の出典（{D}確認）：'],
  ['몽촌둘레길·역사문화길·토성언덕길의 거리·시간·난이도 출처: 서울특별시 「', 'Distance, time and difficulty of Mongchon Dulle-gil, History & Culture Trail and Fortress Hill Trail: Seoul Metropolitan Government, "', '梦村环路·历史文化路·土城山坡路的距离·时间·难度来源：首尔特别市「', '夢村トゥルレギル・歴史文化の道・土城の丘の道の距離・時間・難易度の出典：ソウル特別市「'],
  ['보행정보 안내환경 유니버설디자인 가이드북', 'Universal Design Guidebook for Pedestrian Information', '步行信息引导环境通用设计指南', '歩行情報案内環境ユニバーサルデザインガイドブック'],
  ['」(#), 공공누리 제#유형', '" (#), KOGL Type #', '」（#），公共누리第#类', '」（#）、公共ヌリ第#類型'],
  ['# 평일 주차 기록', '# weekday parking records', '#年工作日停车记录', '#年平日の駐車記録'],
  ['공연 시간', 'Show time', '演出时间', '公演時間'],
  ['#~# 공연 중', 'Show #–#', '#~# 演出中', '#~# 公演中'],
);
/* 올타임 화면 언어(한국어 · English · 中文 · 日本語)
   화면 글은 한국어로 만들고, 다른 언어를 고르면 이 코드가 글자 마디와 속성(aria-label·title·placeholder·alt)을 바꿔요.
   원문은 마디마다 기억해 두어 언어를 바꾸거나 한국어로 돌아올 때 원문에서 다시 옮겨요.
   사전(OLLI18N_DICT)은 [한국어 틀, English, 中文, 日本語] 줄이에요. 틀에서 숫자는 #, 날짜는 {D}, 출입문은 {G}, 역은 {S}, 노선은 {L}로 적어요.
   옮긴 글에 {1}{2}처럼 번호를 쓰면 숫자 순서를 바꿀 수 있어요(번호가 없으면 # 차례대로).
   역 이름은 서울교통공사 노선별 지하철역 정보(영문·중문·일문 역명)를 /api/subway?t=names로 받아 써요. 못 받은 역은 로마자로 적어요.
   고른 언어는 이 기기에만 저장해요(localStorage 'olltime.lang'). 같은 화면에 끼운 화면(근처 주차장·추이·구간 혼잡도)도 같이 바뀌어요. */
(() => {
  const W = window; if (W.OLLI18N) return;
  const LS = 'olltime.lang', LANGS = ['ko', 'en', 'zh', 'ja'], IX = { en: 1, zh: 2, ja: 3 }, HTML_LANG = { ko: 'ko', en: 'en', zh: 'zh-CN', ja: 'ja' };
  const NAMES = { ko: '한국어', en: 'English', zh: '中文', ja: '日本語' };
  const read = () => { try { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) return q; const s = localStorage.getItem(LS); if (LANGS.includes(s)) return s; } catch (e) {} return 'ko'; };
  /* 끼운 화면은 바깥 화면도 언어를 고를 수 있을 때만 따라가요(운영·검증처럼 한국어만 있는 화면에 끼우면 한국어 그대로) */
  const FOLLOW = (() => { try { return W.parent === W || !!W.parent.OLLI18N; } catch (e) { return false; } })();
  let lang = FOLLOW ? read() : 'ko';
  const HAN = /[가-힣]/, NUM = /\d+(?:[.,:]\d+)*/g;

  /* ---------- 사전 ---------- */
  let FULL = null, RULES = null, PHR = null, WORDS = null;
  const dict = () => {
    if (FULL) return;
    FULL = new Map();
    for (const r of (W.OLLI18N_DICT || [])) if (r && r[0]) FULL.set(r[0], r);
    RULES = (W.OLLI18N_RULES || []);
    PHR = (W.OLLI18N_PHR || []).map(([re, ...t]) => [new RegExp(re, 'g'), t]);
    WORDS = (W.OLLI18N_WORDS || []).slice().sort((a, b) => b[0].length - a[0].length);
  };

  /* ---------- 날짜 {D} ---------- */
  const WD = '월화수목금토일', WEN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], WZH = '一二三四五六日', WJA = '月火水木金土日';
  const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const RD = /(?:(\d{4})년 )?(\d{1,2})월 (\d{1,2})(?:~(\d{1,2}))?일(?:( ?)\(([월화수목금토일])\)| ([월화수목금토일])(?:요일)?(?![가-힣]))?/g;
  const fmtD = (m, L) => {
    const [, y, mo, d, d2, , wp, wb] = m, w = wp || wb, i = w ? WD.indexOf(w) : -1;
    if (L === 'en') { const c = `${MEN[+mo - 1]} ${+d}${d2 ? '–' + d2 : ''}${y ? ', ' + y : ''}`; return i < 0 ? c : wp ? `${c} (${WEN[i]})` : `${WEN[i]}, ${c}`; }
    const c = `${y ? y + '年' : ''}${+mo}月${+d}${d2 ? '~' + d2 : ''}日`;
    if (i < 0) return c;
    return L === 'zh' ? `${c} 周${WZH[i]}` : `${c}（${WJA[i]}）`;
  };
  /* ---------- 출입문 {G}: 북2문, 동2·남2·북2문 ---------- */
  const RG = /((?:[동서남북]\d·)*)([동서남북])(\d)문/g, GD = { 동: ['East', '东', '東'], 서: ['West', '西', '西'], 남: ['South', '南', '南'], 북: ['North', '北', '北'] };
  let SVGNOW = false, CTX = '';
  const fmtG = (m, L) => {
    if (SVGNOW && L === 'en') { const l2 = (m[1] ? m[1].split('·').filter(Boolean) : []).map(x => [x[0], x.slice(1)]).concat([[m[2], m[3]]]); return 'Gate ' + l2.map(([a, n]) => GD[a][0][0] + n).join('·'); }
    const list = (m[1] ? m[1].split('·').filter(Boolean) : []).map(x => [x[0], x.slice(1)]).concat([[m[2], m[3]]]), k = IX[L] - 1;
    if (L === 'en') return list.length === 1 ? `${GD[list[0][0]][0]} Gate ${list[0][1]}` : list.map(([a, n]) => `${GD[a][0]} ${n}`).join(' · ') + ' Gates';
    return list.map(([a, n]) => GD[a][k] + n).join(L === 'ja' ? '・' : '·') + (L === 'zh' ? '门' : '門');
  };
  /* ---------- 노선 {L} ---------- */
  const LINES = { '공항철도': ['AREX', '机场铁路', '空港鉄道'], '경의·중앙선': ['Gyeongui–Jungang Line', '京义·中央线', '京義・中央線'], '경춘선': ['Gyeongchun Line', '京春线', '京春線'], '수인·분당선': ['Suin–Bundang Line', '水仁·盆唐线', '水仁・盆唐線'], '신분당선': ['Shinbundang Line', '新盆唐线', '新盆唐線'], '경강선': ['Gyeonggang Line', '京江线', '京江線'], '서해선': ['Seohae Line', '西海线', '西海線'], 'GTX-A': ['GTX-A', 'GTX-A', 'GTX-A'], '인천 1호선': ['Incheon Line 1', '仁川1号线', '仁川1号線'], '인천 2호선': ['Incheon Line 2', '仁川2号线', '仁川2号線'], '우이신설선': ['Ui–Sinseol Line', '牛耳新设线', '牛耳新設線'], '신림선': ['Sillim Line', '新林线', '新林線'], '김포골드라인': ['Gimpo Goldline', '金浦黄金线', '金浦ゴールドライン'], '용인경전철': ['Yongin EverLine', '龙仁轻轨', '竜仁軽電鉄'], '의정부경전철': ['Uijeongbu LRT', '议政府轻轨', '議政府軽電鉄'], '인천공항 자기부상철도': ['Incheon Airport Maglev', '仁川机场磁悬浮', '仁川空港リニア'] };
  const RL = new RegExp(`(^|[^\\d가-힣])(${Object.keys(LINES).sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|\\d호선)( 급행)?`, 'g');
  const fmtL = (m, L) => {
    const k = IX[L] - 1, n = /^(\d)호선$/.exec(m[2]), base = n ? [`Line ${n[1]}`, `${n[1]}号线`, `${n[1]}号線`][k] : LINES[m[2]][k];
    return m[3] ? base + [' Express', ' 急行', ' 急行'][k] : base;
  };
  /* ---------- 역 {S} ---------- */
  const STK = 'olltime.stn.v1';
  let STN = (() => { try { const j = JSON.parse(localStorage.getItem(STK) || 'null'); if (j && j.d && Date.now() - j.t < 7 * 864e5) return j.d; } catch (e) {} return null; })();
  const STN0 = { '올림픽공원': ['Olympic Park', '奥林匹克公园', 'オリンピック公園'], '몽촌토성': ['Mongchontoseong', '梦村土城', '夢村土城'], '한성백제': ['Hanseong Baekje', '汉城百济', '漢城百済'], '개봉': ['Gaebong', '开峰', 'ケボン'], '잠실': ['Jamsil', '蚕室', 'チャムシル'], '방이': ['Bangi', '芳荑', 'パンイ'], '둔촌오륜': ['Dunchon-oryun', '遁村五轮', 'トゥンチョンオリュン'], '둔촌동': ['Dunchon-dong', '遁村洞', 'トゥンチョンドン'], '강동구청': ['Gangdong-gu Office', '江东区厅', '江東区庁'] };
  let STNLOAD = null;
  const loadStn = () => {
    if (STN || STNLOAD || lang === 'ko') return;
    STNLOAD = fetch('/api/subway?t=names').then(r => r.json()).then(j => { if (j && j.ok && j.names) { STN = j.names; try { localStorage.setItem(STK, JSON.stringify({ t: Date.now(), d: STN })); } catch (e) {} CACHE.clear(); retranslate(); } }).catch(() => {});
  };
  /* 로마자(국어의 로마자 표기법, 소리 바뀜은 빼고) — 역명 자료가 없는 역에만 써요 */
  const RI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const RV = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const RF = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const roman = s => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) { o += ch; continue; } const i = Math.floor(c / 588), v = Math.floor((c % 588) / 28), f = c % 28; let a = RI[i]; if (a === 'r' && !o) a = 'r'; o += a + RV[v] + RF[f]; } return o.replace(/^./, x => x.toUpperCase()); };
  const stnName = (ko, L) => { const k = IX[L] - 1, r = (STN && STN[ko]) || STN0[ko]; return r && r[k] ? r[k] : roman(ko); };
  const fmtS = (ko, L) => SVGNOW ? stnName(ko, L) : L === 'en' ? `${stnName(ko, L)} Stn.` : stnName(ko, L) + (L === 'zh' ? '站' : '駅');
  const isStn = ko => !!((STN && STN[ko]) || STN0[ko] || (W.OLLI18N_STNS && W.OLLI18N_STNS.has(ko)));
  const RS = /(^|[\s(·,:/→「『'"])([가-힣][가-힣0-9.·]*?)역(?![가-힣])/g;

  /* ---------- 공연 이름 {K}: 공연·출연자 이름은 옮기지 않아요 ---------- */
  let KEEPK = '', RK = null, RK1 = null;
  const escRe = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const setKeep = list => {
    const a = [...new Set((list || []).map(x => String(x || '').trim()).filter(Boolean))].sort((x, y) => y.length - x.length), key = a.join('\u0001');
    if (key === KEEPK) return; KEEPK = key;
    const long = a.filter(x => x.length >= 2), one = a.filter(x => x.length === 1);
    RK = long.length ? new RegExp(`(^|[^가-힣A-Za-z0-9])(${long.map(escRe).join('|')})(?=$|[^가-힣A-Za-z0-9])`, 'g') : null;
    RK1 = one.length ? new RegExp(`(^|\\d\\d:\\d\\d )(${one.map(escRe).join('|')})(?=$| \\d\\d:\\d\\d)`, 'g') : null;
    CACHE.clear(); if (lang !== 'ko') retranslate();
  };

  /* ---------- 옮기기 ---------- */
  const CACHE = new Map();
  const fill = (tpl, nums, toks) => {
    let out = tpl;
    if (nums) { if (/\{\d+\}/.test(out)) out = out.replace(/\{(\d+)\}/g, (_, n) => nums[+n - 1] ?? ''); else { let i = 0; out = out.replace(/#/g, () => nums[i++] ?? ''); } }
    for (const k of ['K', 'D', 'G', 'S', 'L']) { let i = 0; const t = toks[k] || []; out = out.split(`{${k}}`).reduce((a, b) => a + (t[i++] ?? '') + b); }
    return out;
  };
  const toksOf = (s, L) => {
    const toks = { K: [], D: [], G: [], S: [], L: [] };
    let t0 = s;
    if (RK) t0 = t0.replace(RK, (all, pre, n) => { toks.K.push(n); return pre + '{K}'; });
    if (RK1) t0 = t0.replace(RK1, (all, pre, n) => { toks.K.push(n); return pre + '{K}'; });
    const t = t0.replace(RD, (...m) => { toks.D.push(fmtD(m, L)); return '{D}'; })
      .replace(RG, (...m) => { toks.G.push(fmtG(m, L)); return '{G}'; })
      .replace(RL, (...m) => { toks.L.push(fmtL(m, L)); return m[1] + '{L}'; })
      .replace(RS, (all, pre, ko) => { if (!isStn(ko)) return all; toks.S.push(fmtS(ko, L)); return pre + '{S}'; });
    return [t, toks];
  };
  const H = L => ({ stn: ko => fmtS(ko, L), stnName: ko => stnName(ko, L), isStn, L, k: IX[L] - 1 });
  const SEPS = [' · ', ' | ', ' → ', ' / ', ', ', '. ', ': ', '; '];
  const core = (s, L) => {
    s = s.replace(/\u00a0/g, ' ');
    const [t, toks] = toksOf(s, L), nums = t.match(NUM) || [], key = t.replace(NUM, '#');
    let row = SVGNOW && W.OLLI18N_SVG ? W.OLLI18N_SVG.find(r => r[0] === key) : CTX && W.OLLI18N_CTX && W.OLLI18N_CTX[CTX] ? W.OLLI18N_CTX[CTX].find(r => r[0] === key) : null;
    if (!row) row = FULL.get(key);
    if (row && row[IX[L]] != null) return fill(row[IX[L]], nums, toks);
    if (/^(?:\{K\}|[\s·.,~–:()\d#])+$/.test(key) && toks.K.length) return s;
    if (/[.。]$/.test(key)) { const r2 = FULL.get(key.slice(0, -1)); if (r2 && r2[IX[L]] != null) return fill(r2[IX[L]], nums, toks) + (L === 'en' ? '.' : '。'); }
    for (const [re, f] of RULES) { const m = s.match(re); if (m) { const r = f(m, L, x => tr(x, L), H(L)); if (r != null) return r; } }
    /* 나눠서 옮기기 */
    for (const sep of SEPS) {
      if (!s.includes(sep)) continue;
      const parts = s.split(sep); if (parts.some(p => !p.trim())) continue;
      const out = parts.map(p => tr(p, L));
      if (out.some((o, i) => o !== parts[i])) return out.join(sep);
    }
    /* 낱말 바꾸기: 이름·단위만 바꿔요. 한글이 많이 남으면(옮기지 못한 문장) 원문 그대로 둬요 */
    let o = t;
    for (const [re, tt] of PHR) o = o.replace(re, tt[IX[L] - 1]);
    for (const w of WORDS) if (o.includes(w[0])) o = o.split(w[0]).join(w[IX[L]]);
    const left = (o.replace(/\{[KDGSL]\}/g, '').match(/[가-힣]/g) || []).length, all = o.replace(/\s/g, '').length;
    if (left > 6 && left / all > 0.3) return s;
    return fill(o, null, toks);
  };
  const MISS = new Set();
  const tr = (s, L = lang, svg = SVGNOW, ctx = CTX) => {
    if (L === 'ko' || !s || !HAN.test(s)) return s;
    dict();
    const ck = L + (svg ? 's' : '') + ctx + '\u0001' + s; if (CACHE.has(ck)) return CACHE.get(ck);
    const was = SVGNOW, wc = CTX; SVGNOW = svg; CTX = ctx;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    let out = s;
    try { out = m[1] + core(m[2], L) + m[3]; } catch (e) { out = s; } finally { SVGNOW = was; CTX = wc; }
    if (HAN.test(out)) { let o2 = out; if (RK) o2 = o2.replace(RK, '$1'); if (RK1) o2 = o2.replace(RK1, '$1'); if (HAN.test(o2)) MISS.add(s.trim()); }
    CACHE.set(ck, out);
    return out;
  };

  /* ---------- 화면에 적용 ---------- */
  const TX = new WeakMap(), AT = new WeakMap(), ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext', 'aria-roledescription'];
  const skip = el => !!(el && el.closest && el.closest('script,style,textarea,noscript,[translate="no"]'));
  const doText = n => {
    const v = n.data, r = TX.get(n);
    if (r && v === r[1] && r[2] === lang) return;
    const src = r && v === r[1] ? r[0] : v;
    if (!HAN.test(src)) { if (r) TX.delete(n); return; }
    if (skip(n.parentElement)) return;
    const pe = n.parentElement, cx = pe && pe.closest('[data-i18n]'), out = tr(src, lang, !!pe && pe instanceof SVGElement, cx ? cx.dataset.i18n : '');
    TX.set(n, [src, out, lang]);
    if (out !== v) n.data = out;
  };
  const doAttr = (el, a) => {
    const v = el.getAttribute(a); if (v == null) return;
    let m = AT.get(el); if (!m) { m = {}; AT.set(el, m); }
    const r = m[a];
    if (r && v === r[1] && r[2] === lang) return;
    const src = r && v === r[1] ? r[0] : v;
    if (!HAN.test(src)) { delete m[a]; return; }
    if (el.closest('[translate="no"]')) return;
    const out = tr(src);
    m[a] = [src, out, lang];
    if (out !== v) el.setAttribute(a, out);
  };
  const walk = root => {
    if (!root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skip(root)) return; for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a); }
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 && /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(n.tagName) ? NodeFilter.FILTER_REJECT : n.nodeType === 1 && n.getAttribute('translate') === 'no' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = it.nextNode())) { if (n.nodeType === 3) doText(n); else for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a); }
  };
  let MO = null;
  const observe = () => {
    if (MO) return;
    MO = new MutationObserver(list => {
      for (const m of list) {
        try {
          if (m.type === 'characterData') doText(m.target);
          else if (m.type === 'attributes') { if (m.target.nodeType === 1) doAttr(m.target, m.attributeName); }
          else for (const n of m.addedNodes) walk(n);
        } catch (e) {}
      }
    });
    MO.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  const retranslate = () => { walk(document.documentElement); };

  /* 글꼴과 줄바꿈: 중국어·일본어는 글자 사이에서 줄을 바꿀 수 있어야 해요(한국어는 낱말 단위로 끊어요) */
  const css = () => {
    if (document.getElementById('i18n-css')) return;
    const st = document.createElement('style'); st.id = 'i18n-css';
    st.textContent = 'html:lang(zh-CN) body{font-family:"Pretendard","PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif}html:lang(ja) body{font-family:"Pretendard","Hiragino Sans","Noto Sans JP","Yu Gothic UI","Meiryo",sans-serif}html:lang(zh-CN) *,html:lang(ja) *{word-break:normal!important;line-break:strict}html:lang(en) body{overflow-wrap:break-word}';
    (document.head || document.documentElement).appendChild(st);
  };
  const setHtmlLang = () => { document.documentElement.lang = HTML_LANG[lang]; };

  const apply = () => {
    setHtmlLang(); css();
    if (lang !== 'ko') { observe(); loadStn(); }
    retranslate();
    syncPicker();
    try { W.dispatchEvent(new CustomEvent('olltime:lang', { detail: lang })); } catch (e) {}
  };
  const set = (l, from) => {
    if (!FOLLOW || !LANGS.includes(l) || l === lang) return;
    lang = l;
    try { localStorage.setItem(LS, l); } catch (e) {}
    apply();
    if (from !== 'parent') for (const f of document.querySelectorAll('iframe')) { try { f.contentWindow.postMessage({ olltimeLang: l }, location.origin); } catch (e) {} }
  };
  W.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.olltimeLang) set(e.data.olltimeLang, 'parent'); });
  W.addEventListener('storage', e => { if (e.key === LS && LANGS.includes(e.newValue)) set(e.newValue, 'parent'); });

  /* ---------- 언어 고르기(머리글의 언어 아이콘) ---------- */
  const syncPicker = () => {
    const m = document.getElementById('langM'); if (!m) return;
    for (const b of m.querySelectorAll('[data-lang]')) b.setAttribute('aria-checked', String(b.dataset.lang === lang));
  };
  const mountPicker = () => {
    const btn = document.getElementById('langBtn'), m = document.getElementById('langM'); if (!btn || !m || btn.dataset.ok) return; btn.dataset.ok = '1';
    const items = () => [...m.querySelectorAll('[data-lang]')];
    const open = () => { m.hidden = false; btn.setAttribute('aria-expanded', 'true'); (items().find(b => b.dataset.lang === lang) || items()[0]).focus(); };
    const close = (focus) => { m.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); };
    btn.addEventListener('click', () => (m.hidden ? open() : close()));
    m.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b) return; set(b.dataset.lang); close(true); });
    m.addEventListener('keydown', e => {
      const L = items(), i = L.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); L[(i + 1) % L.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); L[(i - 1 + L.length) % L.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); L[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); L[L.length - 1].focus(); }
      else if (e.key === 'Tab') close();
    });
    document.addEventListener('click', e => { if (!m.hidden && !e.target.closest('#langM,#langBtn')) close(); });
    syncPicker();
  };

  /* ---------- 역 이름 찾기(다른 언어로 쳐도 찾게) ---------- */
  const nz = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/\b(stn|station)\b\.?/g, '').replace(/[站駅역\s\-'.·・]/g, '');
  const stnKo = q => {
    q = nz(q); if (!q) return [];
    const all = Object.entries(Object.assign({}, STN0, STN || {})), ex = [], pre = [], inc = [];
    for (const [ko, r] of all) { const ns = r.map(nz); if (ns.includes(q)) ex.push(ko); else if (ns.some(x => x.startsWith(q))) pre.push(ko); else if (q.length >= 3 && ns.some(x => x.includes(q))) inc.push(ko); }
    return [...ex, ...pre, ...inc].slice(0, 10);
  };

  W.OLLI18N = { get lang() { return lang; }, set, keep: setKeep, kept: () => KEEPK ? KEEPK.split('\u0001') : [], t: (s, L) => tr(s, L || lang), stnKo, names: NAMES, langs: LANGS, miss: () => [...MISS], roman, key: s => toksOf(String(s).trim(), 'en')[0].replace(NUM, '#') };
  setHtmlLang();
  try { if (W.parent !== W && W.parent.OLLI18N) setKeep(W.parent.OLLI18N.kept()); } catch (e) {}
  if (lang !== 'ko') { css(); observe(); loadStn(); }
  const ready = () => { mountPicker(); if (lang !== 'ko') retranslate(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();

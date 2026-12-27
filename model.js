/* 올타임 계산 한곳 모음: 추이 화면, 운영판, 서버의 자동 채점, 자동 점검이 모두 이 파일의 같은 함수를 써요.
   브라우저에서는 <script src="/model.js">, 서버와 점검에서는 import '../model.js' 로 불러요. gp.js(2025년 문별 주차 대수)가 먼저 있어야 해요. */
(function(){
/* 예상과 실제의 차이가 시간이 지나며 얼마나 남는지: 2025년 215일 입출차 기록(20분 간격, 8시간까지). analysis/beta.py */
const BETA={show:[0.98,0.95,0.92,0.89,0.87,0.85,0.84,0.83,0.81,0.78,0.75,0.72,0.68,0.65,0.62,0.59,0.56,0.54,0.52,0.5,0.49,0.48,0.47,0.46],noshow:[0.99,0.97,0.95,0.92,0.9,0.88,0.86,0.84,0.82,0.8,0.77,0.75,0.73,0.71,0.69,0.67,0.66,0.65,0.64,0.63,0.63,0.63,0.63,0.63]};
/* 실시간 값의 새벽 바닥(1,032대)에서 2025년 입출차 기록의 새벽 값(127대)을 뺀 차이. analysis/crosscheck.py
   그날 새벽 기록도, 배운 표의 새벽 바닥(LIVE.fl)도 없을 때만 써요 */
const FLOOR=905;
/* 저장된 실측에서 배운 값(scripts/learn_live.mjs가 /api/trend 기록으로 다시 계산해 이 줄을 고쳐 써요).
   fl: 최근 7일 새벽 바닥(그날 새벽 값이 아직 없을 때만 씀). 한국체육산업개발 실시간 합계가 2026-12-01 11시 15분부터 약 550대 낮아져 고정값 905 대신 그날 새벽 값을 써요.
   car: 바탕(2025년 같은 종류 날 + 그날 새벽 바닥)과 실제의 차이를 20분 칸마다 평균 낸 것. wk 공연 없는 월~목, etc 공연 없는 금·토·일·공휴일, show KSPO DOME 공연 날(시작 시각 기준, t0칸부터).
   ppl: 공연 없는 월~목 사람 수 예상의 바탕과 추정의 차이(20분 칸). a 평균, n 날수. 쓸 때는 n/(n+k)만큼만 반영해요
   drain: 큰 공연 날 출차 알림(N2)이 울린 뒤 실제로 빠진 비율. 알림 lag분 전을 시작으로 10분 칸마다(0~300분), 시작 뒤 240~300분 값까지 빠질 양 대비. car 주차, ppl 사람 수, n 날수 */
const LIVE={"v":"2026-11-23~2026-12-21","days":28,"k":3,"fl":398,"car":{"wk":{"a":[5,4,1,1,1,0,-1,-2,-1,0,0,1,1,1,4,13,9,-3,9,11,15,8,-5,-21,-11,-2,1,20,19,13,3,-2,-18,-23,-20,-29,-39,-48,-47,-30,-27,-40,-46,-55,-62,-59,-60,-55,-51,-59,-57,-49,-63,-63,-42,-24,-10,1,6,1,9,6,-7,7,18,15,5,-17,-15,-2,5,6,8],"n":[16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16]},"etc":{"a":[37,20,15,19,20,17,4,2,1,2,-1,-3,-5,-2,-2,7,6,0,8,18,25,25,45,8,14,41,62,71,64,54,61,57,45,65,91,91,81,88,71,104,103,108,85,78,66,57,51,30,39,12,6,52,91,132,170,161,182,187,167,153,140,144,155,180,194,216,39,25,5,9,30,36,36],"n":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]},"show":{"t0":-57,"a":[13,14,17,16,10,7,4,3,3,2,2,1,1,1,2,2,0,-4,-1,-3,-2,-3,0,-1,0,3,5,-7,-23,-30,-41,-46,-58,-79,-90,-107,-112,-117,-126,-127,-131,-140,-135,-138,-146,-125,-112,-105,-78,-45,3,80,162,256,397,514,595,618,610,644,666,678,686,702,721,678,560,417,259,126,4,-73,-80,-68,-57,-40,-26,-15,-12,-15,-12,-8],"n":[3,3,3,6,6,6,9,9,9,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,8,8,8,5,5,5,2,2,2]}},"ppl":{"wk":{"a":[644,569,534,513,483,450,303,236,186,133,84,82,75,67,42,-14,-71,-122,-204,-263,-275,-229,-141,292,183,183,302,41,-19,-133,-422,-475,-472,-570,-520,-633,-1003,-933,-767,-767,-838,-974,-1150,-652,-700,-840,-968,-752,-102,-350,189,258,-51,-67,-310,-163,458,222,294,304,375,445,472,550,566,828,992,1103,1315,879,607,607,579],"n":[16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,15,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16]}},"drain":{"lag":20,"n":6,"car":[0,0.036,0.098,0.197,0.302,0.424,0.527,0.611,0.677,0.785,0.833,0.87,0.922,0.941,0.951,0.963,0.976,0.982,0.982,0.987,0.994,0.997,1,1,1,1.001,1.001,1.002,1.002,1.002,1.002],"ppl":[0,0,0,0,0,0.157,0.39,0.39,0.512,0.615,0.707,0.756,0.805,0.846,0.854,0.863,0.902,0.902,0.951,0.951,0.951,0.959,0.961,1,1,1,1,1,1,1,1]}};
const liveAt=(L,x)=>{const i=Math.round(x);return L&&i>=0&&i<L.a.length&&L.a[i]!=null?L.a[i]*L.n[i]/(L.n[i]+LIVE.k):0};
/* 주차 바탕: 2025년 같은 종류 날의 북2·동2·남2문 중앙값 + 그날 새벽 바닥 + 저장된 실측에서 배운 차이.
   새벽 바닥은 02:00~04:30 기록(t분까지 들어온 것만)에서 '실제 − 2025년 모양'의 중앙값. 3개가 안 되면 최근 7일 값(LIVE.fl) */
function carBase(day,k,car,isShow){
  const P=GP.slots_min.map((m,i)=>['북2문','동2문','남2문'].reduce((a,g)=>a+GP.gates[g][k][i],0));
  const at=m=>{const i=Math.max(0,Math.min(71,Math.floor(m/20))),j=Math.min(71,i+1);return P[i]+(P[j]-P[i])*(m-GP.slots_min[i])/20};
  const flAt=t=>{const a=car.filter(c=>c.m>=120&&c.m<=Math.min(270,t));return a.length>=3?{v:med(a.map(c=>c.v-at(c.m))),own:true}:{v:LIVE.fl!=null?LIVE.fl:FLOOR,own:false}};
  const ev=isShow?(EVT[day]||[]).find(e=>e[0]==='KSPO DOME'):null,L=LIVE.car;
  const adj=ev?m=>liveAt(L.show,(m-ev[1])/20-L.show.t0):m=>liveAt(L[k==='wk'?'wk':'etc'],m/20);
  const F=flAt(1440),mk=fl=>m=>at(m)+fl+adj(m);
  return{fl:F.v,own:F.own,pAt:mk(F.v),upto:t=>t>=270?mk(F.v):mk(flAt(t).v)}}
/* 사람 수는 차 대수에 계수를 곱해 만들지 않아요. 기지국 기반 인구 자료(서울 생활인구·실시간 도시데이터)만으로 만들어요.
   입출차 기록은 주차와 차량 쪽(주차 예상, 만차, 출구)에만 써요. */
/* 사람 수의 시간대별 모양(새벽 값을 뺀 것): 2025년 생활인구를 서울시 '올림픽공원' 구역에 맞춰 더한 값의 날 종류별 중앙값.
   p=그 구역, rim=공원 테두리 750m 칸의 합. 날 종류: wk 월~목, fri 금, sat 토, hol 일·공휴일, *_show KSPO DOME 공연 날(누리집 일정).
   wk는 공연·공휴일 없는 월~목 174일(analysis/pprof.py), 나머지는 analysis/pprof2.py. n은 날수 */
const PP={wk:{n:174,p:[2,1,0,0,14,203,859,1451,2224,3945,4789,4685,4198,4545,4924,5054,4772,4181,3457,2665,2265,1544,460,64],rim:[-149,-91,-22,0,54,157,716,467,-1993,-3681,-5037,-5174,-4879,-4989,-4474,-3340,-1350,363,1997,3344,3364,3240,1350,392]},fri:{n:22,p:[-9,-23,-6,0,21,194,830,1375,2148,3975,5058,5164,4658,5132,5409,5578,5480,4966,4889,4167,3641,2916,1362,410],rim:[-262,-72,-79,0,49,191,915,691,-1982,-3453,-4576,-5068,-4500,-4733,-4110,-2674,-540,1887,4333,5477,5364,4837,2607,897]},sat:{n:7,p:[-37,-32,0,0,9,115,277,827,1573,3220,5273,7069,9450,12181,14708,16700,17844,18952,17514,17251,13842,8235,3116,750],rim:[-617,-138,-101,0,101,76,422,1463,2052,2507,3948,5089,5366,6637,7282,7781,7994,7265,6891,6459,6489,5422,3001,1253]},hol:{n:22,p:[0,21,-7,0,8,36,192,286,727,1711,2844,3769,4347,4940,6211,6759,6369,5297,3591,2423,2067,1120,265,70],rim:[-454,-271,-18,0,44,67,412,489,928,1080,1062,1297,1283,1099,1274,1923,2210,1982,1486,1265,976,909,-162,-494]},fri_show:{n:23,p:[63,23,0,0,0,196,913,1554,2356,4146,5203,5449,5408,6309,7053,7987,8032,8099,8613,10517,10791,10174,6924,3555],rim:[-192,-141,-122,0,74,185,766,430,-1780,-3227,-4229,-4780,-3722,-4151,-3136,-1179,1404,3415,4563,5483,5188,5139,3971,2300]},sat_show:{n:40,p:[22,-2,0,0,14,109,371,802,1346,2848,4244,5486,6114,7039,8671,10054,12424,14089,14823,13397,11412,6707,2125,623],rim:[-273,-191,-60,0,97,217,709,1355,1733,2470,3045,3568,5077,5655,5630,5879,5883,6345,6627,6095,5803,5804,3028,1518]},hol_show:{n:43,p:[0,-15,-9,0,2,31,247,594,1080,2283,3489,4629,5755,7439,9787,13140,13925,14586,13073,12002,8486,3245,1031,507],rim:[-149,-182,-95,0,112,130,358,703,1113,1512,2017,2834,3294,3510,3822,3954,3885,3754,3770,3867,3290,2482,424,-499]}};
/* 큰 공연 날 사람 수 모양을 공연 시작 시각에 맞춘 것(2026-11-28): 2025년 KSPO DOME 공연 날 101일의 '새벽 값을 뺀 사람 수'를 시작 시각 기준(τ, -14~+8시간, 20분)으로 옮겨 낸 중앙값.
   wkd 월~금 24일, wke 토·일 77일(3칸 중앙값으로 다듬음). 시계 시각 모양보다 1·2시간 앞 예상 오차가 줄었어요(투어 통째로 빼고 검증, 99% 구간이 0 아래). analysis/align_ppl.json */
const PPA={tau0:-14,step:20,wkd:[129,241,403,655,887,1130,1302,1570,1836,2204,2764,3421,4082,4391,4681,4858,4896,4952,5063,5184,5198,5271,5514,5699,5784,5929,6239,6657,6947,7213,7543,7673,7788,7805,7805,7805,7954,8061,8228,8453,9216,9716,10513,10754,10754,10633,10405,10098,9858,9323,8666,7893,6511,6511,5100,5312,5091,3770,2228,2228,2228,2228,2228,2228,2228,2228,2228],wke:[-2,-1,3,9,10,12,23,43,85,185,251,373,517,683,919,1105,1289,1643,2113,2573,3037,3469,3927,4306,4768,4974,5287,5605,5923,6291,6734,7144,7756,8397,9098,9755,10144,10540,11255,12231,13390,13881,14080,14620,14620,14246,14019,13357,12816,12695,11684,10441,9308,7744,6086,4347,3169,2405,1442,1348,1048,855,704,704,653,553,549]};
/* 실시간 값에 테두리 주민의 오르내림이 섞이는 비율: 2026년 11월 23~24일 실시간 값으로 맞춘 값. 월~목에만 써요(다른 날은 아직 확인 못 함) */
const RIMB=0.12;
/* 사람 수에서 예상과 실제의 차이가 남는 비율(20분 간격, 8시간까지): 2025년 생활인구.
   wk 월~목(1시간 0.97, 2시간 0.94), noshow 공연 없는 날 전체(0.96, 0.89, 4시간 0.80), show 큰 공연 날(0.93, 0.82, 4시간 0.60, 6시간 0.44) */
const BETAP={wk:[0.99,0.98,0.97,0.96,0.95,0.94,0.94,0.94,0.94,0.94,0.93,0.93,0.93,0.93,0.93,0.93,0.93,0.93,0.93,0.93,0.93,0.93,0.93,0.93],noshow:[0.99,0.97,0.96,0.94,0.91,0.89,0.87,0.86,0.84,0.83,0.81,0.8,0.79,0.78,0.78,0.77,0.76,0.75,0.75,0.74,0.74,0.74,0.73,0.73],show:[0.98,0.95,0.93,0.89,0.86,0.82,0.78,0.74,0.7,0.67,0.63,0.6,0.57,0.55,0.52,0.49,0.47,0.44,0.44,0.43,0.43,0.43,0.42,0.42]};
const hAt=(a,m)=>{const x=((m/60-0.5)%24+24)%24,h=Math.floor(x),v=a[h],w=a[(h+1)%24];return v+(w-v)*(x-h)};
const AHEAD=120;
/* 서울시 인구 값은 측정 시각보다 30분 늦게 들어와요(수집 시각 기준 줄). 시작 맞춤 모양은 측정 시각 기준이라 30분 당겨 맞춰요 */
const SLAG=30;
/* 끝난 뒤 사람 수: 예상 끝(시작 + 공연 시간 + 45분, 시간 모름이면 시작 + 170분; 2025년 KSPO DOME 차 기준 퇴장 시작의 중앙값)부터
   공연 중 수준 × (1 − (1 − 0.442) × g) — g·0.442는 2026-11-22 서울시 5분 값으로 정한 것(analysis/end_detect_prereg.json, 11/27 뒤로 고정) */
const POST={t:[0,10,15,20,25,30,35,40,55,60,75],g:[0,0,0.28,0.52,0.66,0.72,0.79,0.86,0.86,0.93,1],ratio:0.442,lag:45,onset:170};
/* 같은 공연 둘째 날 이후 '전날 보정': 사람 수 예상의 바탕(새벽 값 + 시작 맞춤 모양)에 0.8 × 전날 오차(전날 추정 − 전날 바탕)를 더해요.
   전날 오차는 공연 시작 기준으로 옮기고(시작 시각이 달라도 시작에 맞춤), 시작 −6시간 ~ +6시간만 더하며, 그 안의 빈 칸은 앞뒤를 이어 채워요.
   같은 공연 = 전날과 오늘 모두 KSPO DOME이고 공연 이름이 같음. 전날 기록이 그 12시간 안에 3시간치(5분 36칸)보다 적으면 쓰지 않아요.
   근거: 2025 둘째 날 이후 큰 공연 81 → 89%(analysis/showmodel.py), 모델 고정 2024·2025 +3.2·+2.3%p(analysis/showday_fixed_2024_2025.json),
   조용필 11/28·29에 미리 고정해 둔 규칙의 실시간 채점 28경우 모두 나음(analysis/tenmin_score_20261127_29.json) */
const CARRY={a:0.8,lo:-6,hi:6,min:36};
const prevOf=d=>new Date(Date.parse(d+'T00:00:00Z')-864e5).toISOString().slice(0,10);
const carryPrev=d=>{const e=(EVT[d]||[]).find(x=>x[0]==='KSPO DOME'),p=prevOf(d),q=(EVT[p]||[]).find(x=>x[0]==='KSPO DOME');return e&&q&&e[3]&&e[3]===q[3]?p:null};
const gAt=x=>{const T=POST.t,G=POST.g;if(x<=0)return 0;if(x>=T[T.length-1])return 1;let i=0;while(T[i+1]<x)i++;return G[i]+(G[i+1]-G[i])*(x-T[i])/(T[i+1]-T[i])};
/* 큰 공연 일정: [공연장, 시작(0시부터 몇 분), 공연 길이(분, 공연 안내에 있을 때만), 이름]. 첫 화면의 공연 목록과 같아야 해요(자동 점검이 확인). */
const EVT={'2026-11-22':[['KSPO DOME',1020,0,'로이킴']],'2026-11-27':[['KSPO DOME',1140,130,'조용필'],['올림픽홀',1200,0,'다이나믹 듀오']],'2026-11-28':[['KSPO DOME',1080,130,'조용필'],['올림픽홀',1080,0,'다이나믹 듀오']],'2026-11-29':[['KSPO DOME',1020,130,'조용필'],['올림픽홀',1020,0,'다이나믹 듀오']],'2026-12-04':[['KSPO DOME',1140,120,'이승철']],'2026-12-05':[['KSPO DOME',960,120,'이승철'],['올림픽홀',1080,120,'비']],'2026-12-06':[['KSPO DOME',960,120,'이승철'],['올림픽홀',1020,120,'비']]};
/* 누리집에서 읽어 온 공연 일정을 EVT에 더함. 손으로 적어 둔 것과 공연장·시작 시각이 같으면 적어 둔 것을 그대로 두고,
   없는 공연은 더하고, 같은 날 같은 공연장인데 시작 시각이 다르면 누리집 것으로 바꿔요. 바뀐 내용을 돌려줘요 */
function addShows(list){const ch=[];const toM=t=>{const [a,b]=String(t).split(':').map(Number);return a*60+b};
  const byDay={};for(const s0 of list||[]){/* 옛 이름(핸드볼경기장)으로 저장된 응답도 지금 이름으로 */const s=s0&&s0.venue==='핸드볼경기장'?{...s0,venue:'티켓링크 라이브 아레나'}:s0;if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s.d)||!/^\d{1,2}:\d{2}$/.test(s.t)||!s.venue)continue;(byDay[s.d]=byDay[s.d]||[]).push(s)}
  for(const d of Object.keys(byDay)){const cur=(EVT[d]||[]).slice(),got=byDay[d];
    for(const s of got){const m=toM(s.t);if(cur.some(e=>e[0]===s.venue&&e[1]===m))continue;
      const same=cur.filter(e=>e[0]===s.venue),nGot=got.filter(x=>x.venue===s.venue).length;
      if(same.length===1&&nGot===1){ch.push({d,venue:s.venue,from:hm(same[0][1]),to:s.t});same[0][1]=m;if(s.run)same[0][2]=s.run}
      else{cur.push([s.venue,m,s.run||0,s.short||s.name||'']);ch.push({d,venue:s.venue,add:s.t})}}
    cur.sort((a,b)=>a[1]-b[1]||(a[0]==='KSPO DOME'?-1:b[0]==='KSPO DOME'?1:0));EVT[d]=cur}
  return ch}
/* 공연 시간 채우기(공연정보 API): 같은 날·공연장·시작 시각인데 길이가 비어 있으면 채워요. 바뀐 내용을 돌려줘요 */
function fillRun(list){const ch=[];for(const s of list||[]){if(!(s.run>0)||!EVT[s.d]||!/^\d{1,2}:\d{2}$/.test(s.t))continue;const[a,b]=s.t.split(':').map(Number),m=a*60+b,e=EVT[s.d].find(e=>e[0]===s.venue&&e[1]===m&&!(e[2]>0));if(e){e[2]=s.run;ch.push({d:s.d,venue:s.venue,t:s.t,run:s.run})}}return ch}
const bAt=(t,h)=>{if(h<=0)return 1;const x=h/20;if(x<=1)return 1+(t[0]-1)*x;const i=Math.min(t.length-1,Math.floor(x)-1),j=Math.min(t.length-1,i+1);return t[i]+(t[j]-t[i])*(x-i-1)};
const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const num=n=>Math.round(n).toLocaleString('ko-KR');
const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null};
/* 큰 공연(KSPO DOME)이 있는 날인지, 날의 종류(평일·금·토·일, 공연 유무) */
const bigShow=d=>!!(EVT[d]&&EVT[d].some(e=>e[0]==='KSPO DOME'));
/* 공휴일(월일). 2025·2026년은 특일 정보(한국천문연구원), 2027년은 src/data/walkplaces.json의 목록. 평일·토요일이 공휴일이면 일요일과 같은 '일·공휴일'로 봐요 */
const HOLI={2025:'0101 0127 0128 0129 0130 0301 0303 0505 0506 0603 0606 0815 1003 1005 1006 1007 1008 1009 1225',2026:'0101 0216 0217 0218 0301 0302 0501 0505 0524 0525 0603 0606 0717 0815 0817 0924 0925 0926 1003 1005 1009 1225',2027:'0101 0206 0207 0208 0209 0301 0501 0503 0505 0513 0606 0717 0719 0815 0816 0914 0915 0916 1003 1004 1009 1011 1225 1227'},isHoli=d=>(' '+(HOLI[d.slice(0,4)]||'')+' ').includes(' '+d.slice(5,7)+d.slice(8,10)+' ');
const clsOf=d=>{const wd=new Date(d+'T12:00:00+09:00').getUTCDay(),base=wd===0||isHoli(d)?'hol':wd===6?'sat':wd===5?'fri':'wk';return bigShow(d)&&base!=='wk'?base+'_show':base};
/* 서울시 범위만 있을 때: 범위가 바뀌는 순간들을 이어서 한 숫자로 */
function estimate(rows){const mid=rows.map(r=>(r[1]+r[2])/2),kt=[],kv=[];
  for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];if(a[1]!==b[1]){const w=a[2]-a[1];if(Math.abs(b[1]-a[1])<=w*1.5||Math.abs(b[2]-a[2])<=w*1.5){kt.push((a[0]+b[0])/2);kv.push(b[1]>a[1]?b[1]:b[2])}else{kt.push(b[0]);kv.push(mid[i])}}}
  return rows.map((r,i)=>{if(kt.length<2||r[0]<kt[0]||r[0]>kt[kt.length-1])return mid[i];let j=1;while(kt[j]<r[0])j++;const v=kv[j-1]+(kv[j]-kv[j-1])*(r[0]-kt[j-1])/(kt[j]-kt[j-1]);return Math.min(r[2],Math.max(r[1],v))})}
/* 사람 수 추정: 서울시가 주는 범위 안에서 한 숫자를 고를 때, 2025년 같은 종류 날의 사람 수 모양(base)을 따르고
   범위가 한 칸 바뀌는 순간마다 그 경계값에 높이를 다시 맞춰요. 차 대수는 쓰지 않아요 */
function estimate3(rows,base){let off=null;
  return rows.map((r,i)=>{const model=base(r[0]);if(off===null)off=(r[1]+r[2])/2-model;
    if(i>0){const a=rows[i-1];if(a[1]!==r[1]){const w=a[2]-a[1];off=(Math.abs(r[1]-a[1])<=w*1.5||Math.abs(r[2]-a[2])<=w*1.5)?(r[1]>a[1]?r[1]:r[2])-model:(r[1]+r[2])/2-model}}
    return Math.min(r[2],Math.max(r[1],model+off))})}
/* 같은 공연 둘째 날부터는 안내된 공연 시간 대신 전날 실제로 사람이 빠져나간 시각을 사람 수 예상의 끝으로 써요(주차 예상과 알림은 그대로).
   exitLen: 전날 기록에서 사람 수가 30분 동안 가장 많이 준 때의 가운데가 시작 몇 분 뒤인지. 공연 중 사람 수의 30%(drop) 넘게 줄지 않았거나
   시작 뒤 210분(need)까지의 기록이 없으면(늦게 시작해 자정을 넘길 수 있는 공연) null이고, 그때는 안내된 시간을 그대로 써요.
   off: 그 시각에서 예상 끝까지의 분(서울시 값 30분 늦음 + 빠지기 시작부터 반이 빠질 때까지 20분). gate: 출차 알림을 그 시각 몇 분 전부터 믿을지.
   2026-12-27 공연 전에 고정한 규칙(analysis/exit_prevday.mjs) */
const EXITP={off:50,gate:75,drop:.3,need:210};
const exitLen=(list,st)=>{const P=list.filter(r=>r[2]!=null&&r[3]!=null).map(r=>[r[0],(r[2]+r[3])/2]);if(!P.length||P[P.length-1][0]<st+EXITP.need)return null;
  const at=t=>{const a=P.filter(x=>Math.abs(x[0]-t)<=5);return a.length?a.reduce((s,x)=>s+x[1],0)/a.length:null};let b=0,m=null;
  for(let t=st+90;t<=1405;t+=5){const u=at(t),v=at(t+30);if(u!=null&&v!=null&&u-v>b){b=u-v;m=t+15}}
  const on=m==null?[]:P.filter(x=>x[0]>=st+60&&x[0]<=m-40).map(x=>x[1]);return on.length&&b>=EXITP.drop*med(on)?m-st:null};
/* 하루 기록 [[분, 주차, 인원 아래, 인원 위, 단계], ...]에서 추정과 예상을 모두 계산.
   단계: ①기록 정리 → ②사람 수 추정 → ③주차 예상 → ④사람 수 예상 */
function run(list,o){const day=o.day,isToday=!!o.isToday,isShow=bigShow(day),k=clsOf(day),bt=BETA[isShow?'show':'noshow'],btp=k==='wk'?BETAP.wk:isShow?BETAP.show:BETAP.noshow;
  /* ① 기록 정리: 값이 없는 줄을 빼고, 앞뒤보다 1.6배 넘게 혼자 튄 인원 값 하나는 뺌 */
  let ppl=list.filter(r=>r[2]!=null&&r[3]!=null).map(r=>[r[0],r[2],r[3]]);
  const odd=ppl.filter((r,i)=>i>0&&i<ppl.length-1&&r[2]>1.6*ppl[i-1][2]&&r[2]>1.6*ppl[i+1][2]);ppl=ppl.filter(r=>!odd.includes(r));
  const car=list.filter(r=>r[1]!=null).map(r=>({m:r[0],v:r[1]})),carMap=new Map(car.map(c=>[c.m,c.v]));
  /* ② 사람 수 추정: 새벽 값(그날의 바닥) + 2025년 같은 종류 날의 모양. 모양이 없으면 범위가 바뀐 순간들을 이음 */
  const pp=PP[k]||null;
  const pn=(()=>{let a=ppl.filter(r=>r[0]>=120&&r[0]<=270).map(r=>(r[1]+r[2])/2);if(!a.length)a=ppl.filter(r=>r[0]<=270).map(r=>(r[1]+r[2])/2);return a.length?med(a):(ppl.length?ppl[0][1]:0)})();
  /* 큰 공연 날이면 모양을 그날 KSPO DOME 시작 시각에 맞춰 씀(토·일은 wke, 그 밖은 wkd). 공연 없는 날은 그대로 시계 시각 모양 */
  const ev=isShow?(EVT[day]||[]).find(e=>e[0]==='KSPO DOME'):null,pa=ev?PPA[/^(sat|hol)/.test(k)?'wke':'wkd']:null;
  const paAt=t=>{const x=(t-PPA.tau0)*60/PPA.step;if(x<=0)return pa[0];if(x>=pa.length-1)return pa[pa.length-1];const i=Math.floor(x);return pa[i]+(pa[i+1]-pa[i])*(x-i)};
  const cellBase=pa?m=>pn+paAt((m-SLAG-ev[1])/60)+(k==='wk'&&pp?RIMB*hAt(pp.rim,m):0):pp?m=>pn+hAt(pp.p,m)+(k==='wk'?RIMB*hAt(pp.rim,m):0):null;
  const est=cellBase&&ppl.length?estimate3(ppl,cellBase):estimate(ppl);
  /* 전날 보정: 추정(est)은 그대로 두고 예상의 바탕(fBase)만 고쳐요 */
  /* 공연 없는 월~목은 저장된 실측에서 배운 차이(LIVE.ppl.wk)를 예상의 바탕에 더해요. 추정(est)은 그대로 둬요 */
  let carry=null,xLen=null,fBase=cellBase&&k==='wk'&&!isShow&&LIVE.ppl.wk.a.length?m=>cellBase(m)+liveAt(LIVE.ppl.wk,m/20):cellBase;
  const pd=pa&&o.prev&&o.prev.length?carryPrev(day):null;
  if(pd){const P=run(o.prev,{day:pd}),pev=(EVT[pd]||[]).find(e=>e[0]==='KSPO DOME');xLen=exitLen(o.prev,pev[1]);
    const pts=P.base?P.pe.map(p=>({t:(p.m-pev[1])/60,e:p.v-P.base(p.m)})).filter(x=>x.t>=CARRY.lo&&x.t<CARRY.hi).sort((a,b)=>a.t-b.t):[];
    if(pts.length>=CARRY.min){const eAt=t=>{if(t<=pts[0].t)return pts[0].e;const l=pts[pts.length-1];if(t>=l.t)return l.e;let i=1;while(pts[i].t<t)i++;const a=pts[i-1],b=pts[i];return a.e+(b.e-a.e)*(t-a.t)/(b.t-a.t)};
      fBase=m=>{const t=(m-ev[1])/60;return cellBase(m)+(t>=CARRY.lo&&t<CARRY.hi?CARRY.a*eAt(t):0)};
      carry={prev:pd,n:pts.length,a:CARRY.a,shift:ev[1]-pev[1]}}}
  /* ③ 주차 예상: 바탕(2025년 같은 종류 날의 중앙값 + 그날 새벽 바닥 + 저장된 실측에서 배운 차이) + (기준 시각의 실제 값과 바탕의 차이 × 그 차이가 남는 비율).
     기준 시각이 04:30 전이면 그때까지 들어온 새벽 기록만으로 바닥을 정해요 */
  const CB=carBase(day,k,car,isShow),pAt=CB.pAt,profAll=GP.slots_min.map(m=>({m,v:pAt(m)}));
  const before=(arr,m)=>{let r=null;for(const c of arr){if(c.m<=m)r=c;else break}return r};
  const fcCar=(m,c0)=>{const b=CB.upto(c0.m);return Math.max(0,b(m)+bAt(bt,m-c0.m)*(c0.v-b(c0.m)))};
  /* ⑤ 공연이 끝나 출차 알림(N2)이 울린 뒤: 저장된 공연 날에서 배운 '실제로 빠지는 모양'(LIVE.drain)으로 앞을 그려요.
     기준 시각이 알림 뒤일 때만 쓰고, 가까운 앞(60분 안)은 지금 식과 섞어요. 끝 값은 바탕의 '시작 뒤 270분' 값이에요 */
  const fire=ev&&car.length>=6?n2Fire(car.map(c=>[c.m,c.v]),ev[1],ev[2]||150):null,DR=LIVE.drain,
    pFire=xLen!=null&&car.length>=6?n2Fire(car.map(c=>[c.m,c.v]),ev[1],ev[2]||150,xLen-EXITP.gate):fire;
  const dAt=(F,x)=>{if(x<=0)return 0;const i=Math.min(F.length-1,Math.floor(x/10)),j=Math.min(F.length-1,i+1);return F[i]+(F[j]-F[i])*(x/10-i)};
  const drained=(F,vE,now,vNow,t,orig,fr)=>{if(fr==null||now<fr||!DR||!F||F.length<2||vE==null)return orig;const on=fr-DR.lag,a=dAt(F,now-on);if(a>=.999)return orig;
    const dv=vNow-(vNow-vE)*(dAt(F,t-on)-a)/(1-a),w=Math.min(1,Math.max(0,(t-now)/60));return Math.max(0,w*dv+(1-w)*orig)};
  const lastCar=car[car.length-1],slots=GP.slots_min.concat([1440]),carPast=[],carFut=[];
  const fcCarX=(m,c0)=>drained(DR&&DR.car,fire==null?null:pAt(Math.min(1435,fire-DR.lag+270)),c0.m,c0.v,m,fcCar(m,c0),fire);
  if(car.length>=6){slots.forEach(m=>{if(m<=lastCar.m){const c0=before(car,m-AHEAD);if(c0)carPast.push({m,v:fcCarX(m,c0)})}else if(isToday&&lastCar.m<1400)carFut.push({m,v:fcCarX(m,lastCar)})});if(carFut.length)carFut.unshift({m:lastCar.m,v:lastCar.v})}
  /* ④ 사람 수 예상: 사람 수 자료 자체를 기준으로 삼음. 2025년 같은 종류 날의 모양(+월~목은 테두리 주민의 오르내림)에서 출발해,
     기준 시각의 추정값과의 차이를 남는 비율(btp)만큼 더함. 걸어서 드나드는 사람과 테두리 주민은 주차 대수에 안 잡혀서 차 대수는 쓰지 않아요 */
  const pe=ppl.map((r,i)=>({m:r[0],v:est[i]})),lastP=pe[pe.length-1],pmode=cellBase&&lastP?'cell':null;
  const E0=pa?ev[1]+(ev[2]?ev[2]+POST.lag:POST.onset):null;
  /* 전날 퇴장 시각을 쓰는 날: 그 시각이 지났는데 출차 알림이 없으면 아직 안 끝난 것으로 보고 지금 값을 이어 가요 */
  const endAt=now=>{if(xLen==null)return E0;const x=ev[1]+xLen-EXITP.off;return pFire!=null&&now>=pFire?x:Math.max(x,now)};
  /* 공연 중에는 늘지 않음: 2025년 61개 공연에서 공연 중 최고점은 56번이 시작 직후였고, 그 뒤 1시간 변화 77번 중 76번이 감소,
     10% 넘게 는 공연 0번(99% 상한 7.3%). 그래서 기준 시각이 공연 중(시작+30분 뒤)이면 예상 끝 전까지는 지금 값을 넘지 않게 해요 */
  const fcCell=(m,e0)=>{const E=endAt(e0.m),f=Math.max(0,fBase(m)+bAt(btp,m-e0.m)*(e0.v-fBase(e0.m)));if(!pa)return f;
    if(m-SLAG<=E){const t0=e0.m-SLAG;return t0>=ev[1]+30&&t0<=E?Math.min(f,e0.v):f}
    /* 예상 끝 뒤: 기준 시각이 공연 중이면 그 값을, 아니면 그 시각 모양으로 낸 끝 직전 값을 공연 중 수준으로 */
    const t0=e0.m-SLAG,inShow=t0>=ev[1]+30&&t0<=E,plat=inShow?e0.v:Math.max(0,fBase(E+SLAG-15)+bAt(btp,E+SLAG-15-e0.m)*(e0.v-fBase(e0.m)));
    return Math.max(0,plat*(1-(1-POST.ratio)*gAt(m-SLAG-E)))};
  const pPast=[],pFut=[],fcCellX=(m,e0)=>drained(DR&&DR.ppl,pFire==null||!fBase?null:fBase(Math.min(1435,pFire-DR.lag+270)),e0.m,e0.v,m,fcCell(m,e0),pFire);
  if(pmode){slots.forEach(m=>{if(m<=lastP.m){const e0=before(pe,m-AHEAD);if(e0)pPast.push({m,v:fcCellX(m,e0)})}else if(isToday&&lastP.m<1400)pFut.push({m,v:fcCellX(m,lastP)})});if(pFut.length)pFut.unshift({m:lastP.m,v:lastP.v})}
  return{day,k,isShow,nd:GP.n[k]||0,bt,btp,ppl,odd,car,carMap,est,pn,pe,profAll,pAt,fl:CB.fl,flOwn:CB.own,fire,fcCar,carPast,carFut,pPast,pFut,pmode,base:cellBase,fbase:fBase,carry,exitLen:xLen}}
/* LIVE 표 다시 만들기: D={날짜:[[분, 주차, 인원 아래, 인원 위, 단계], ...]}. scripts/learn_live.mjs와 자동 점검이 씀.
   그날 새벽 기록(02:00~04:30)이 있는 날만 쓰고, 합계가 하루 중간에 바뀐 날(LIVE_SKIP)은 뺌. 차이는 같은 칸의 평균, n은 날수 */
const LIVE_SKIP=['2026-12-01'];
function learnLive(D,o){o=o||{};const keep={...LIVE};
  LIVE.fl=null;LIVE.car={wk:{a:[],n:[]},etc:{a:[],n:[]},show:{t0:0,a:[],n:[]}};LIVE.ppl={wk:{a:[],n:[]}};LIVE.drain=null;
  const G={wk:new Map(),etc:new Map(),show:new Map(),pwk:new Map()},fls=[],add=(M,i,v,d)=>{const r=M.get(i)||{s:0,c:0,d:new Set()};r.s+=v;r.c++;r.d.add(d);M.set(i,r)};
  const days=Object.keys(D).sort().filter(d=>!LIVE_SKIP.includes(d)&&(!o.from||d>=o.from)&&(!o.to||d<=o.to));let used=0;
  try{for(const d of days){const list=D[d],k=clsOf(d),isShow=bigShow(d),car=list.filter(r=>r[1]!=null).map(r=>({m:r[0],v:r[1]}));
      const B=carBase(d,k,car,isShow);if(!B.own||car.length<100)continue;used++;fls.push(B.fl);
      const ev=isShow?(EVT[d]||[]).find(e=>e[0]==='KSPO DOME'):null,M=ev?G.show:G[k==='wk'?'wk':'etc'];
      for(const c of car)add(M,Math.round(ev?(c.m-ev[1])/20:c.m/20),c.v-B.pAt(c.m),d);
      if(k==='wk'&&!isShow){const R=run(list,{day:d});if(R.base)R.ppl.forEach((r,i)=>add(G.pwk,Math.round(r[0]/20),R.est[i]-R.base(r[0]),d))}}}
  finally{Object.assign(LIVE,keep)}
  /* 빠지는 모양: 큰 공연 날마다 '알림 20분 전'부터 10분 칸 값(앞뒤 5분 중앙값)이 끝 값(240~300분 뒤 중앙값)까지 빠진 비율. 날마다 중앙값, 줄지 않게 */
  const DL=20,KS=31,shp=[[],[]];
  for(const d of days){const ev=bigShow(d)?(EVT[d]||[]).find(e=>e[0]==='KSPO DOME'):null;if(!ev)continue;const list=D[d],P=list.filter(r=>r[1]!=null).map(r=>[r[0],r[1]]),f=n2Fire(P,ev[1],ev[2]||150);if(f==null)continue;const on=f-DL;
      [P,list.filter(r=>r[2]!=null&&r[3]!=null).map(r=>[r[0],(r[2]+r[3])/2])].forEach((S,j)=>{const at=t=>{const a=S.filter(x=>x[0]>=t-5&&x[0]<=t+5).map(x=>x[1]);return a.length?med(a):null},v0=at(on),eA=S.filter(x=>x[0]>=on+240&&x[0]<=on+300).map(x=>x[1]);
        if(v0==null||!eA.length)return;const vE=med(eA);if(v0-vE<200)return;shp[j].push(Array.from({length:KS},(_,i)=>{const v=at(on+i*10);return v==null?null:Math.min(1.1,Math.max(-.2,(v0-v)/(v0-vE)))}))})}
  const curve=A=>{if(A.length<3)return [];const F=Array.from({length:KS},(_,i)=>{const a=A.map(x=>x[i]).filter(v=>v!=null);return a.length?med(a):null});F[0]=0;for(let i=1;i<KS;i++)F[i]=Math.round(Math.max(F[i]==null?F[i-1]:F[i],F[i-1])*1000)/1000;return F};
  const pack=M=>{const ks=[...M.keys()];if(!ks.length)return{t0:0,a:[],n:[]};const t0=Math.min(...ks),t1=Math.max(...ks),a=[],n=[];
    for(let i=t0;i<=t1;i++){const r=M.get(i);a.push(r?Math.round(r.s/r.c):null);n.push(r?r.d.size:0)}return{t0,a,n}};
  const w=pack(G.wk),e=pack(G.etc),pw=pack(G.pwk),wk0=x=>{const p=Array(x.t0).fill(null),q=Array(x.t0).fill(0);return{a:p.concat(x.a),n:q.concat(x.n)}};
  return{v:days.length?days[0]+'~'+days[days.length-1]:'',days:used,k:LIVE.k,fl:fls.length?Math.round(med(fls.slice(-7))):null,
    car:{wk:wk0(w),etc:wk0(e),show:pack(G.show)},ppl:{wk:wk0(pw)},drain:{lag:DL,n:Math.min(shp[0].length,shp[1].length),car:curve(shp[0]),ppl:curve(shp[1])}}}
const useLive=L=>{Object.assign(LIVE,JSON.parse(JSON.stringify(L)));return LIVE};
/* ⑤ 채점용 오차 목록: 2시간 앞서 낸 예상과 실제(주차) 또는 추정(사람 수)의 차이 */
function errors(R){const rowAt=new Map(R.ppl.map(r=>[r[0],r])),em=new Map(R.pe.map(p=>[p.m,p.v]));
  return{car:R.carPast.filter(p=>R.carMap.has(p.m)).map(p=>({m:p.m,f:p.v,a:R.carMap.get(p.m),e:Math.abs(p.v-R.carMap.get(p.m))})),
    ppl:R.pPast.filter(p=>em.has(p.m)).map(p=>{const r=rowAt.get(p.m),a=em.get(p.m);return{m:p.m,f:p.v,a,e:Math.abs(p.v-a),inb:p.v>=r[1]&&p.v<=r[2]}})}}
/* ⑥ 이상 징후: 기준은 운영자가 정해요. 비어 있는 기준은 쓰지 않아요.
   rules={win:몇 분 사이, dn:사람 수가 몇 명 넘게 변함, dp:몇 % 넘게 변함, k:평소 오차의 몇 배 넘게 빗나감(소수 한 자리)}, usual={car,ppl}: 평소 오차 */
function anomalies(R,E,rules,usual){const ev=[],r=rules||{},win=+r.win>0?+r.win:null;
  if(win&&(+r.dn>0||+r.dp>0)){const pe=R.pe;let j=0;for(let i=0;i<pe.length;i++){while(j<i&&pe[j+1].m<=pe[i].m-win)j++;const a=pe[j],b=pe[i];if(b.m-a.m<win||b.m-a.m>win+10)continue;const d=b.v-a.v,pct=a.v>0?Math.abs(d)/a.v*100:0,byN=+r.dn>0&&Math.abs(d)>=+r.dn,byP=+r.dp>0&&pct>=+r.dp;
    if(byN||byP)ev.push({m:b.m,from:a.m,kind:'jump',text:`${hm(a.m)}부터 ${win}분 사이 공원 안 사람이 약 ${num(Math.abs(d)/100)*100<100?num(Math.abs(d)):num(Math.round(Math.abs(d)/100)*100)}명(${pct.toFixed(1)}%) ${d<0?'줄었어요':'늘었어요'}`})}}
  if(+r.k>0&&usual){for(const [key,unit,name] of [['car','대','주차 예상'],['ppl','명','사람 수 예상']]){const u=usual[key];if(!(u>0))continue;for(const x of E[key])if(x.e>=+r.k*u)ev.push({m:x.m,from:x.m-AHEAD,kind:'err',text:`${hm(x.m)}의 ${name}이 ${num(x.e)}${unit} 빗나갔어요(평소 ${num(u)}${unit}의 ${(x.e/u).toFixed(1)}배)`})}}
  ev.sort((a,b)=>a.m-b.m);
  /* 같은 일로 이어지는 알림은 하나로: 30분 안에 이어지면 처음 것만 남기고 끝 시각을 늘림 */
  const out=[];for(const e of ev){const l=out[out.length-1];if(l&&l.kind===e.kind&&e.m-l.to<=30){l.to=e.m;l.n++}else out.push({...e,to:e.m,n:1})}
  return out}
/* ⑥-2 알림판: 경고(값은 들어왔는데 숫자가 튐) / 오류(값을 못 받았고 이유를 앎) / 미확인(이상한데 어느 쪽인지 모름)
   log=[{m,city,parking}]: 수집 기록에 남은 실패(값이 'ok'가 아니면 그 이유). until: 오늘이면 지금 시각(분), 지난 날이면 1435 */
function board(R,ev,log,rules,until){const r=rules||{},warn=[],error=[],unknown=[],pe=R.pe,end=until==null?1435:until;
  /* 튀었다가 1시간 안에 되돌아온 변화는 실제 이동인지 자료가 흔들린 것인지 가릴 수 없어 미확인 */
  for(const e of ev){if(e.kind!=='jump'){warn.push({from:hm(e.from),to:hm(e.to),text:e.text});continue}
    const a=pe.find(p=>p.m>=e.from),b=pe.find(p=>p.m>=e.m);if(!a||!b){warn.push({from:hm(e.from),to:hm(e.to),text:e.text});continue}
    const d=b.v-a.v,back=pe.some(p=>p.m>e.to&&p.m<=e.to+60&&Math.abs(p.v-a.v)<=0.3*Math.abs(d)),ret=pe.some(p=>p.m<e.from&&p.m>=e.from-60&&Math.abs(p.v-b.v)<=0.3*Math.abs(d));
    if(back||ret)unknown.push({from:hm(e.from),to:hm(e.to),text:e.text+(back?'. 그런데 1시간 안에 원래 수준으로 돌아왔어요':'. 1시간 전 수준으로 되돌아온 변화예요')+'. 실제 인원 변화인지 자료 오류인지 구분할 수 없어요'});
    else warn.push({from:hm(e.from),to:hm(e.to),text:e.text})}
  /* 오류: 수집 기록에 이유가 남은 실패. 같은 이유로 이어지면 하나로 */
  const SRC=[['parking','주차 대수(한국체육산업개발)'],['city','공원 안 사람 수(서울시)']],bad={parking:[],city:[]};
  for(const [key,name] of SRC){let cur=null;for(const l of (log||[]).filter(l=>l[key]&&l[key]!=='ok').sort((x,y)=>x.m-y.m)){bad[key].push(l.m);if(cur&&cur.why===l[key]&&l.m-cur.to<=10){cur.to=l.m;cur.n++}else{cur={from:l.m,to:l.m,why:l[key],n:1};error.push(cur);cur.name=name}}}
  error.forEach(e=>{e.text=`${hm(e.from)}${e.to>e.from?'~'+hm(e.to+5):''} ${e.name} 값을 받지 못했어요(이유: ${e.why}${e.n>1?', '+e.n+'번 연속':''})`;e.from=hm(e.from);e.to=hm(e.to);delete e.name;delete e.why;delete e.n});
  /* 미확인: 값이 오래 비었는데 수집 기록에 이유가 없음 */
  if(+r.gap>0){for(const [key,name,pts] of [['parking','주차 대수',R.car.map(c=>c.m)],['city','공원 안 사람 수',R.ppl.map(p=>p[0])]]){const ms=[-5].concat(pts,[end+5]);for(let i=1;i<ms.length;i++){const a=ms[i-1]+5,b=ms[i]-5;if(b-a+5<+r.gap)continue;if(bad[key].some(m=>m>=a&&m<=b))continue;unknown.push({from:hm(a),to:hm(b),text:`${hm(a)}부터 ${b-a+5}분 동안 ${name} 값이 없어요. 수집 기록에 이유가 남아 있지 않아요`})}}}
  /* 미확인: 낮(07~22시)에 주차 대수가 오래 그대로. 실제로 안 변한 것인지 갱신이 멈춘 것인지 모름 */
  if(+r.stale>0){const c=R.car.filter(x=>x.m>=420&&x.m<=1320);let i=0;while(i<c.length){let j=i;while(j+1<c.length&&c[j+1].v===c[i].v&&c[j+1].m-c[j].m<=15)j++;const dur=c[j].m-c[i].m;if(dur>=+r.stale)unknown.push({from:hm(c[i].m),to:hm(c[j].m),text:`${hm(c[i].m)}부터 ${dur}분 동안 주차 대수가 ${num(c[i].v)}대 그대로예요. 실제로 안 변한 것인지 값 갱신이 멈춘 것인지 알 수 없어요`});i=j+1}}
  const by=(x,y)=>x.from<y.from?-1:x.from>y.from?1:0;return{warn:warn.sort(by),error:error.sort(by),unknown:unknown.sort(by)}}
const stat=(xs)=>{if(!xs.length)return{n:0,mae:null,pct:null};const mae=xs.reduce((s,x)=>s+x.e,0)/xs.length,pct=xs.reduce((s,x)=>s+(x.a>0?x.e/x.a:0),0)/xs.length*100;return{n:xs.length,mae:Math.round(mae*10)/10,pct:Math.round(pct*10)/10}};
/* ⑦ 하루 채점: 전체와, 이상 징후로 표시된 시간(시작부터 끝 뒤 2시간까지)을 뺀 것 두 가지 */
function score(list,o){const R=run(list,{day:o.day,isToday:false,prev:o.prev}),E=errors(R),ev=anomalies(R,E,o.rules,o.usual);
  const inEv=m=>ev.some(e=>m>=e.from&&m<=e.to+AHEAD),carX=E.car.filter(x=>!inEv(x.m)),pplX=E.ppl.filter(x=>!inEv(x.m));
  const P=stat(E.ppl),PX=stat(pplX);P.inband=E.ppl.length?Math.round(E.ppl.filter(x=>x.inb).length/E.ppl.length*100):null;PX.inband=pplX.length?Math.round(pplX.filter(x=>x.inb).length/pplX.length*100):null;
  return{day:o.day,kind:R.k,records:list.length,pmode:R.pmode,carry:R.carry,car:stat(E.car),carEx:stat(carX),ppl:P,pplEx:PX,board:board(R,ev,o.log,o.rules,o.until),events:ev.map(e=>({from:hm(e.from),at:hm(e.m),to:hm(e.to),kind:e.kind,text:e.text})),errs:{car:E.car.map(x=>x.e),ppl:E.ppl.map(x=>x.e)}}}
/* 여러 날을 한 번에: 평소 오차(모든 날 오차의 중앙값)를 먼저 구하고 그걸로 이상 징후를 판정 */
function scoreDays(byDay,rules,logs,untils){const days=Object.keys(byDay).sort(),pv=d=>{const p=carryPrev(d);return p&&byDay[p]?byDay[p]:null},first=days.map(d=>score(byDay[d],{day:d,prev:pv(d)}));
  const usual={car:med(first.flatMap(s=>s.errs.car)),ppl:med(first.flatMap(s=>s.errs.ppl))};
  const out=days.map(d=>{const s=score(byDay[d],{day:d,prev:pv(d),rules,usual,log:(logs||{})[d]||[],until:(untils||{})[d]});delete s.errs;return s});
  const tot=k=>{const xs=out.filter(s=>s[k].n);const n=xs.reduce((a,s)=>a+s[k].n,0);return n?{n,mae:Math.round(xs.reduce((a,s)=>a+s[k].mae*s[k].n,0)/n*10)/10,pct:Math.round(xs.reduce((a,s)=>a+s[k].pct*s[k].n,0)/n*10)/10}:{n:0,mae:null,pct:null}};
  return{rules:rules||{},usual:{car:usual.car==null?null:Math.round(usual.car),ppl:usual.ppl==null?null:Math.round(usual.ppl)},days:out,total:{car:tot('car'),carEx:tot('carEx'),ppl:tot('ppl'),pplEx:tot('pplEx')}}}
/* 운영자가 넣은 기준을 숫자로: 분·명은 정수, %와 배수는 소수 한 자리 */
function cleanRules(q){const f=(v,dec,lo,hi)=>{const n=Number(v);if(!isFinite(n)||n<=0)return null;const r=dec?Math.round(n*10)/10:Math.round(n);return Math.min(hi,Math.max(lo,r))};
  return{win:f(q.win,0,5,180),dn:f(q.dn,0,1,100000),dp:f(q.dp,1,0.1,1000),k:f(q.k,1,0.1,100),stale:f(q.stale,0,10,720),gap:f(q.gap,0,10,720),dens:f(q.dens,1,0.1,6)}}
/* ⑧ 보행 밀도(명/㎡): 1m 폭당 분당 지나가는 사람(명/m/분)을 Fruin 보행로 기준표의 단계 경계로 이어서 바꿔요.
   경계: 23·33·49·66·82명/m/분 = 1인당 3.3·2.3·1.4·0.9·0.5㎡ (= 0.30·0.43·0.71·1.11·2.0명/㎡). 82명/m/분을 넘으면 정체(F)라 2.0명/㎡ 이상으로만 알 수 있어요 */
const DENS=[[0,0],[23,1/3.3],[33,1/2.3],[49,1/1.4],[66,1/0.9],[82,2]];
function densOf(pm){if(!(pm>0))return{k:0,over:false};if(pm>=82)return{k:2,over:pm>82};let i=1;while(DENS[i][0]<pm)i++;const[a,ka]=DENS[i-1],[b,kb]=DENS[i];return{k:ka+(kb-ka)*(pm-a)/(b-a),over:false}}
/* ⑨ 대체 모드: 서울시 인구 자료 없이 한국체육산업개발 자료(실시간 주차 대수, 공연 일정)만으로 지금 상태를 내요. 사람 수는 내지 않아요.
   주차 단계 = 2,200대 기준 50·70·90% → 보통·약간 혼잡·만차(첫 화면 주차 칸과 같은 이름). 공연 시간대 = 2025 입출차 기록으로 본 창(시작 160분 전~시작, 시작~끝+20분, 끝+20분~끝+110분) */
const FB={cap:2200,th:[.5,.7,.9],lv:['여유','보통','약간 혼잡','만차'],big:['KSPO DOME','올림픽홀','티켓링크 라이브 아레나'],run:150};
function fbStage(o){const sum=o&&Number.isFinite(o.sum)?o.sum:null,m=o.m,car=sum==null?null:{sum,cap:FB.cap,pct:Math.round(sum/FB.cap*100),lvl:FB.lv[FB.th.filter(t=>sum/FB.cap>=t).length]};
  const toM=t=>{const[a,b]=String(t).split(':').map(Number);return a*60+b};
  const on=(o.shows||[]).filter(s=>FB.big.includes(s.venue)&&/^\d{1,2}:\d{2}$/.test(s.t)).map(s=>{const st=toM(s.t),end=st+(s.run>0?s.run:FB.run),w=[['입장',st-160,st],['공연 중',st,end+25],['퇴장',end+25,end+110]].find(x=>m>=x[1]&&m<x[2]);return w?{venue:s.venue,name:s.name||'',phase:w[0],from:hm(w[1]),to:hm(w[2])}:null}).filter(Boolean);
  on.sort((a,b)=>FB.big.indexOf(a.venue)-FB.big.indexOf(b.venue));
  return{car,show:on[0]||null}}
/* ⑩ 운영판 '지금 알림': 운영판 화면과 서버의 5분 기록(/api/collect → forecast_log)이 같은 식을 써요.
   list = 그날 기록 [[분, 주차, 인원 아래, 인원 위, 단계], ...], shows = [{v 공연장, s 시작(분), e 끝(분), a 관객 수, nm 이름, det 감지로 맞춘 끝}]
   주차: 바탕(2025 같은 종류 날 문별 중앙값 + 그날 새벽 바닥 + 저장된 실측에서 배운 차이, carBase) + (지금 − 바탕) × 유지율로 남은 하루를 10분마다 내다보고, 2,200대의 90%(1,980대)·70%(1,540대)를 언제 넘는지.
   퇴장: 시작 90분 뒤부터 서울시 인원 범위 위 끝이 10분에 2,000명 넘게 줄면 퇴장 감지. 끝 + 25분 + 15분이 지나도 없으면 지연 가능.
   돌려주는 값: [{lv:'hot'|'warn'|'', k:종류, v:공연장, b:굵은 앞부분, t:뒷부분, fit:{i,t}}] */
const OPS={dur:150,cap:{'KSPO DOME':13000,'올림픽홀':3000,'티켓링크 라이브 아레나':5000},lag:25,full:1980,busy:1540,drop:2000,big:9000};
const opsShows=d=>(EVT[d]||[]).map(([v,s,run,nm])=>({v,s,e:s+(run||OPS.dur),a:OPS.cap[v],nm:nm||''}));
function opsAlerts(list,o){const shows=o.shows||[],day=o.day,out=[];
  const car=list.filter(r=>r[1]!=null).map(r=>({m:r[0],v:r[1]})),ppl=list.filter(r=>r[3]!=null).map(r=>({m:r[0],hi:r[3]}));
  if(car.length>=3){const last=car[car.length-1],big=shows.some(x=>x.a>=OPS.big),wd=new Date(day+'T12:00:00+09:00').getUTCDay(),b0=wd===0?'hol':wd===6?'sat':wd===5?'fri':'wk',k=big&&b0!=='wk'?b0+'_show':b0,bt=BETA[big?'show':'noshow'];
    const pAt=carBase(day,k,car,big).upto(last.m);
    const fc=m=>pAt(m)+bAt(bt,m-last.m)*(last.v-pAt(last.m));let t90=null,t70=null,mx={v:0,m:0};for(let m=last.m+10;m<1440;m+=10){const v=fc(m);if(v>mx.v)mx={v,m};if(t90==null&&v>=OPS.full)t90=m;if(t70==null&&v>=OPS.busy)t70=m}
    if(last.v>=OPS.full)out.push({lv:'hot',k:'full',b:'주차장 만차',t:`${hm(last.m)} ${num(last.v)}대 = 2,200 × ${Math.round(last.v/22)}%`+(mx.v>last.v?` · 최대 ${hm(mx.m)} ${num(mx.v)}대 (예상)`:'')});
    else if(t90!=null)out.push({lv:'hot',k:'full_eta',b:`만차(90%) ${hm(t90)} (예상, ${((m)=>m<60?`${m}분`:`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`)(t90-last.m)} 뒤)`,t:`${hm(last.m)} ${num(last.v)}대`});
    else if(last.v<OPS.busy&&t70!=null)out.push({lv:'warn',k:'busy_eta',b:`약간 혼잡(70%) ${hm(t70)} (예상)`,t:`${hm(last.m)} ${num(last.v)}대 · 최대 ${hm(mx.m)} ${num(mx.v)}대 (예상)`});
    else out.push({lv:'',k:'park',b:'',t:`주차장 ${hm(last.m)} ${num(last.v)}대 = 2,200 × ${Math.round(last.v/22)}% · 만차 없음 (예상)`})}
  shows.forEach((x,i)=>{if(x.det)return out.push({lv:'',k:'exit_set',v:x.v,b:'',t:`${x.v}: 시간표 → 퇴장 시작 ${hm(x.e+OPS.lag)}`});
    const after=ppl.filter(p=>p.m>=x.s+90);let det=null;for(let j=0;j<after.length&&det==null;j++){const prev=after.filter(p=>p.m<=after[j].m-8&&p.m>=after[j].m-12).pop();if(prev&&prev.hi-after[j].hi>=OPS.drop)det=prev.m}
    if(det!=null){if(Math.abs(det-(x.e+OPS.lag))>10)out.push({lv:'hot',k:'exit',v:x.v,b:`${x.v}: 퇴장 감지 ${hm(det)}`,t:`공원 인원 ≤ −2,000명/10분 · 시간표 ${hm(x.e+OPS.lag)}`,fit:{i,t:det}});else out.push({lv:'',k:'exit',v:x.v,b:'',t:`${x.v}: 퇴장 감지 ${hm(det)} = 시간표`})}
    else if(ppl.length&&ppl[ppl.length-1].m>x.e+OPS.lag+15)out.push({lv:'warn',k:'late',v:x.v,b:`${x.v}: 종료 ${hm(x.e)} 경과 · 퇴장 신호 없음`,t:'지연 가능'})});
  return out}
const opsText=a=>a.b?(a.t?a.b+' · '+a.t:a.b):a.t;
/* 하루 알림 기록 묶기: [[분, [알림…]], …](5분마다 그때 뜬 알림) → 같은 종류·공연장이 15분 안에 이어지면 하나로.
   [{k,v,lv(그동안 가장 높은 단계),from,to,n(5분 칸 수),rec(그중 남긴 기록에서 온 칸 수, src:'f'),first(처음 문구),last(마지막 문구)}] */
function alertRuns(slots){const out=[],open=new Map(),rk=l=>l==='hot'?2:l==='warn'?1:0;
  for(const [m,items] of slots)for(const a of items||[]){const key=a.k+'|'+(a.v||''),txt=a.text||opsText(a),c=open.get(key);
    const f=a.src==='f'?1:0;if(c&&m-c.to<=15){c.to=m;c.n++;c.rec+=f;c.last=txt;if(rk(a.lv)>rk(c.lv))c.lv=a.lv}else{const r={k:a.k,v:a.v||'',lv:a.lv,from:m,to:m,n:1,rec:f,first:txt,last:txt};out.push(r);open.set(key,r)}}
  return out.sort((a,b)=>a.from-b.from).map(r=>({...r,from:hm(r.from),to:hm(r.to)}))}
/* 출차 혼잡 시작(N2, 11/28 전에 고정한 규칙): 시작 + max(60, 공연 시간 − 45)분 뒤부터 주차 대수가 10분 전보다 78대 넘게 줄어든 칸이 두 번 연속이면 그 시각. 기관 주차 자료만 써요 */
const n2Fire=(P,st,run,from)=>{const e0=st+Math.max(60,run-45,from||0),Q=P.filter(r=>r[0]>=st&&r[1]!=null);let c=0;for(const [m,v] of Q){const pv=Q.find(r=>r[0]>=m-12&&r[0]<=m-8),hit=!!pv&&pv[1]-v>=78;if(m<e0){c=0;continue}c=hit?c+1:0;if(c>=2)return m}return null};
globalThis.OLL={n2Fire,exitLen,EXITP,isHoli,BETA,BETAP,PP,PPA,RIMB,FLOOR,LIVE,learnLive,useLive,carBase,AHEAD,CARRY,carryPrev,OPS,opsShows,opsAlerts,opsText,alertRuns,EVT,addShows,bAt,hAt,hm,num,med,bigShow,clsOf,estimate,estimate3,run,errors,anomalies,board,score,scoreDays,cleanRules,DENS,densOf,FB,fbStage,fillRun};
})();

/* 운영판 공연 날 시간표 계산(운영판 /ops와 시뮬레이션 /simulate가 같이 써요). 근거: 검증 기록 4·6·7·15번 */
(function(){
const AUD0=13452,DUR=150,VENS=['KSPO DOME','올림픽홀','핸드볼경기장'],CAP={'KSPO DOME':13000,'올림픽홀':3000,'핸드볼경기장':5000};
/* 10분별 모양(관객 13,452명 기준). 시작 전: 시작 -180분부터 21칸. 끝난 뒤: 끝 -30분부터 15칸 */
const KER=[0,0,0,21,25,18.8,12.9,8.4,5.3,3.3,2.1,1.3,.8,.5,.3];
const PRE_E=[680,1070,1040].flatMap(v=>Array(6).fill(v/6)).concat([3,3,3]);
const GIN={n:[12,10,14,12,10,11,12,13,13,15,14,16,17,19,13,11,6,7,5,4,3],d:[8,8,9,4,9,7,8,9,9,10,11,10,11,11,7,7,6,4,5,1,2],s:[3,4,4,4,4,6,3,9,8,7,11,9,6,8,9,8,7,5,4,4,3]};
const GOUT={n:[0,1,5,32,57,65,60,49,36,30,24,21,17,15,11],d:[0,2,3,22,43,51,42,35,29,24,21,16,13,11,8],s:[3,6,7,18,30,31,25,19,19,15,14,12,9,6,4]};
/* TOT: 공연 날 올림픽공원역 승차 증가 합의 중앙값(62일). LAG: 공연 끝(시작+2시간 30분 가정)부터 차가 몰려 나가기 시작할 때까지(시작+2시간 55분이 중앙값) */
const TOT=3770,LAG=25,W_HOT=150,C_WARN=35,C_HOT=55;
/* WID: 올림픽공원역 앞 보도 폭(m). 보행로 5m 칸 지도(/walkflow)에서 역 방향 사람이 모두 지나는 칸 가운데 가장 좁은 칸(967367.5, 1946387.5) */
const WID=5.5;
/* SH: 관객 가운데 각 출발점(역·문)으로 오가는 몫(%) — 2025 생활이동 공연 82일 교통수단 몫 + 공연 뒤 역 승차 증가로 나눈 역 + 2025 큰 공연 76저녁 문별 입출차 몫. 보행 흐름(/walkflow)의 sin·sout과 같은 값 */
const SH={in:{opk:41.7,n2:20.6,e2:16.2,s2:14.0,w2:6.7},out:{opk:41.7,n2:17.7,e2:19.5,s2:14.0,w2:6.3}};
/* PTO: 배치 지점마다 지나는 출발점. 동2문 앞은 역 3번 출구로 오가는 사람도 지나요(역 출구–동2문 60m) */
const PTO={opk3:['opk'],e2:['opk','e2'],n2:['n2'],s2:['s2'],w2:['w2']};
/* flows: 지점별 10분 사람 수(모든 교통수단) = 관객 × 지점 몫 × 시간 모양. 시간 모양은 calc와 같은 PRE_E(시작 전 역 하차 증가)·KER(끝난 뒤 역 승차 증가) 비율 */
function flows(list){const B=178,si0=PRE_E.reduce((a,b)=>a+b,0),so0=KER.reduce((a,b)=>a+b,0),o={};
  for(const p in PTO){const fi=new Float64Array(B),fo=new Float64Array(B),si=PTO[p].reduce((a,k)=>a+SH.in[k],0)/100,so=PTO[p].reduce((a,k)=>a+SH.out[k],0)/100;
    list.forEach(x=>{PRE_E.forEach((v,i)=>{const b=Math.round((x.s-180+i*10)/10);if(b>=0&&b<B)fi[b]+=x.a*si*v/si0});KER.forEach((v,i)=>{const b=Math.round((x.e+LAG-30+i*10)/10);if(b>=0&&b<B)fo[b]+=x.a*so*v/so0})});
    o[p]={in:fi,out:fo,si,so}}
  return o}
function calc(list){const B=178,z=()=>new Float64Array(B),o={we:z(),cn:z(),cd:z(),cs:z(),inE:z()};
  const put=(arr,t0,vals,k)=>vals.forEach((v,i)=>{const b=Math.round((t0+i*10)/10);if(b>=0&&b<B)arr[b]+=v*k});
  list.forEach(x=>{const k=x.a/AUD0;const t0=x.e+LAG-30;put(o.inE,x.s-180,PRE_E,k);put(o.we,t0,KER.map(p=>TOT*p/100),k);put(o.cn,t0,GOUT.n,k);put(o.cd,t0,GOUT.d,k);put(o.cs,t0,GOUT.s,k)});
  let pk=0,pt=0;o.we.forEach((v,b)=>{if(v>pk){pk=v;pt=b*10}});o.pk=pk;o.pt=pt;return o}
const runs=(B,f)=>{const out=[];let c=null;for(let b=0;b<B;b++){if(f(b)){if(!c)c={a:b,b};c.b=b}else if(c){out.push(c);c=null}}if(c)out.push(c);return out};
globalThis.OPSM={AUD0,DUR,VENS,CAP,KER,PRE_E,GIN,GOUT,TOT,LAG,W_HOT,C_WARN,C_HOT,WID,SH,PTO,calc,flows,runs};
})();

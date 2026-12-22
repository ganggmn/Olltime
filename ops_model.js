/* 운영판 공연 날 시간표 계산(운영판 /ops와 시뮬레이션 /simulate가 같이 써요). 근거: 검증 기록 4·6·7·15번 */
(function(){
const AUD0=13452,DUR=150,VENS=['KSPO DOME','올림픽홀','티켓링크 라이브 아레나'],CAP={'KSPO DOME':13000,'올림픽홀':3000,'티켓링크 라이브 아레나':5000};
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
/* 배치 기준: 기본값 = 시간표 기준, 운영자가 바꾸면 그 값(브라우저 저장 olltime_post) */
const PD={pp:W_HOT,pc:C_WARN,ph:C_HOT},PR={pp:[10,5000],pc:[1,500],ph:[1,500]};
function postRules(r){r=r||{};const o={};for(const k in PD){const x=r[k],v=Math.round(+x);o[k]=x!==''&&x!=null&&Number.isFinite(v)?Math.min(PR[k][1],Math.max(PR[k][0],v)):PD[k]}return o}
/* 역 방향 사람(모든 교통수단)이 가장 많은 10분 */
function peakAll(F){let pk=0,pt=0;F.opk3.out.forEach((v,b)=>{if(v>pk){pk=v;pt=b*10}});return{pk,pt}}
const PTN={opk3:'올림픽공원역 3번 출구 앞',e2:'동2문 앞',n2:'북2문',s2:'남2문',w2:'서2문',all:'공원 전체'};
/* 인력 배치가 필요한 곳: 지점마다 기준을 넘는 시간대·양·근거 */
function staff(list,raw){const T=postRules(raw),B=178,o=calc(list),F=flows(list),it=[],hm=OLL.hm,num=OLL.num,mx=(a,r)=>Math.max(...a.slice(r.a,r.b+1)),pc=v=>(v*100).toFixed(1)+'%';
  const add=(k,r,v,w,a,y,lv)=>it.push({k,t:r.a*10,to:r.b*10+10,v,w,a,y,lv});
  for(const k of ['opk3','e2','n2','s2','w2'])for(const d of ['in','out']){const f=F[k][d],s=d==='in'?F[k].si:F[k].so,i=d==='in'?0:1;
    const dir=k==='opk3'?['역 → 공연장','공연장 → 역'][i]:k==='e2'?['역·동2문 → 공연장','공연장 → 동2문·역'][i]:['문 → 공연장','공연장 → 문'][i];
    runs(B,b=>f[b]>=T.pp).forEach(r=>{const v=mx(f,r);add(k,r,v,`${i?'퇴장':'입장'} · ${dir}`,`10분 최대 약 ${num(v)}명`,
      k==='opk3'?`관객의 ${pc(s)}가 지나는 곳이에요. 그중 지하철 이용이 확인된 인원은 ${num(mx(i?o.we:o.inE,r))}명이에요.`:k==='e2'?`역과 동2문으로 오가는 관객(${pc(s)})이 함께 지나요.`:`관객의 ${pc(s)}가 이 문으로 오가요.`,'warn')})}
  runs(B,b=>F.e2.out[b]>=T.pp&&o.cd[b]>=T.pc).forEach(r=>add('e2',r,mx(F.e2.out,r),'사람·차 겹침',`사람 약 ${num(mx(F.e2.out,r))}명 · 차 ${num(mx(o.cd,r))}대 / 10분`,'역 출구에서 동2문까지 60m 안에서 퇴장하는 사람과 나가는 차가 겹쳐요.','hot'));
  [['n2',o.cn],['e2',o.cd],['s2',o.cs]].forEach(([k,a])=>runs(B,b=>a[b]>=T.ph).forEach(r=>add(k,r,0,'출차 몰림 · 차량 대기',`평소보다 최대 ${num(mx(a,r))}대 더 / 10분`,'2025년 공연 뒤 입출차 기록을 따랐어요.'+(k==='n2'?' 북2문은 10분에 약 90대까지 나갈 수 있어요.':''),'hot')));
  list.forEach(x=>it.push({k:x.v,t:x.e+LAG,to:null,v:x.a,w:'퇴장 시작 예상',a:`관객 ${num(x.a)}명`,y:`${x.det?'실시간 값으로 맞춘':'예정된'} 끝 시각 ${hm(x.e)}에 ${LAG}분을 더한 시각이에요. 관객 수는 ${x.src?x.src+'예요':'임시값이에요'}.`,lv:''}));
  const ex=list.map(x=>x.e+LAG).sort((a,b)=>a-b);if(new Set(list.map(x=>x.v)).size>1&&ex.some((m,i)=>i&&m-ex[i-1]<=30))it.push({k:'all',t:ex[0],to:ex[ex.length-1],v:0,w:'퇴장 동선 겹침',a:list.map(x=>`${x.v} ${num(x.a)}명`).join(' · '),y:'두 공연장의 퇴장 시작이 30분 안에 겹쳐요.',lv:'warn'});
  it.sort((a,b)=>a.t-b.t||b.v-a.v);return{T,o,F,it}}
const ptName=k=>PTN[k]||k+' 앞';
const runs=(B,f)=>{const out=[];let c=null;for(let b=0;b<B;b++){if(f(b)){if(!c)c={a:b,b};c.b=b}else if(c){out.push(c);c=null}}if(c)out.push(c);return out};
/* 관객 수 기본값을 채울 판매 매수: 공연예술통합전산망(KOPIS) 공연시설별 통계의 그날 판매 매수(/api/kopis). 공연이 끝난 뒤에 올라와서
   운영판은 같은 공연 둘째 날부터 전날 값을, 시뮬레이션은 지난 날의 그날 값을 써요. 2025년 공연 104일에서 끝난 뒤 3시간 동안 주변 역 승차 증가를
   고정값보다 잘 맞혔어요(평일 21일 평균 차이 2,032명에서 1,380명, 주말·공휴일 83일 1,666명에서 1,556명) */
const KOPIS_VEN={'KSPO DOME(체조경기장)':'KSPO DOME','올림픽홀':'올림픽홀','티켓링크 라이브 아레나 (핸드볼경기장)':'티켓링크 라이브 아레나'},SALES={};
const salesRows=rows=>Object.fromEntries((rows||[]).filter(r=>KOPIS_VEN[r.prfnmplc]&&+r.totnmrs>=500).map(r=>[KOPIS_VEN[r.prfnmplc],+r.totnmrs]));
const sales=async d=>{if(SALES[d])return SALES[d];const k=d.replace(/-/g,'');try{const j=await (await fetch(`/api/kopis?t=fct&from=${k}&to=${k}`)).json();return SALES[d]=j&&j.ok?salesRows(j.rows):{}}catch(e){return {}}};
globalThis.OPSM={AUD0,DUR,VENS,CAP,KOPIS_VEN,salesRows,sales,KER,PRE_E,GIN,GOUT,TOT,LAG,W_HOT,C_WARN,C_HOT,WID,SH,PTO,PD,postRules,peakAll,staff,ptName,calc,flows,runs};
})();

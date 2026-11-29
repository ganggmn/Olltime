/* 운영 시뮬레이션(/simulate): 하루를 5분씩 돌려서, 그 시각에 이용자에게 보이는 값과 운영판 알림·체크 목록을
   사이트와 같은 식(model.js의 run·opsAlerts·board·fbStage·n2Fire, ops_model.js의 calc)으로 내요. 숫자를 따로 적어 두지 않아요.
   자료 범위: agency = 한국체육산업개발 자료만(실시간 주차, 2025 입출차, 공연 일정) · all = 기관 + 서울시 인구·생활인구·지하철 승하차.
   바탕: pattern = 2025 같은 종류 날 모양으로 만든 하루 · real = 올타임이 저장한 그날 5분 기록(/api/trend).
   넣어 보는 값: 주차·인원 배율과 더하기, 값 끊김(이유 기록 있음/없음), 인원 급변, 주차 값 멈춤, 공연 끝 늦어짐, 엘리베이터 보수. */
(function(){
const O=globalThis.OLL,P=globalThis.OPSM,hm=O.hm,num=O.num;
/* 서울시 인구 범위: 1만 명 미만 500명, 이상 2,000명 단위 */
/* 서울시 단계 이름 → 첫 화면 이름(src/app.js NLV와 같게) */
const NLV=l=>l==='붐빔'?'혼잡':l==='약간 붐빔'?'약간 혼잡':l;
const band=v=>{v=Math.max(0,v);if(v<10000){const lo=Math.floor(v/500)*500;return[lo,lo+500]}const lo=Math.floor(v/2000)*2000;return[lo,lo+2000]};
const inR=(r,m)=>!!r&&r.length===2&&r[0]!=null&&r[1]!=null&&m>=r[0]&&m<=r[1];
/* 공연을 바꿔 넣어도 날 종류·시작 맞춤이 따라오게, 계산하는 동안만 그날 일정을 바꿔 둠 */
function withShows(day,shows,fn){const had=Object.prototype.hasOwnProperty.call(O.EVT,day),keep=O.EVT[day];O.EVT[day]=(shows||[]).map(x=>[x.v,x.s,Math.max(0,x.e-x.s),x.nm||'']);if(!O.EVT[day].length)delete O.EVT[day];
  try{return fn()}finally{if(had)O.EVT[day]=keep;else delete O.EVT[day]}}
/* ① 하루 기록 만들기 [[분, 주차, 인원 아래, 인원 위, 단계], ...] + 수집 기록(값을 못 받은 이유) */
function build(o){const day=o.day,A=o.adj||{},F=o.faults||{},carK=A.carK==null?1:+A.carK,carAdd=+A.carAdd||0,pplK=A.pplK==null?1:+A.pplK,pplAdd=+A.pplAdd||0;
  const late=+F.late||0,kspo=(o.shows||[]).find(x=>x.v==='KSPO DOME'),lateFrom=kspo?kspo.e-30:1e9;
  const R0=O.run([[0,1,0,500,'']],{day});
  const dawn=o.dawn>0?+o.dawn:4000,db=band(dawn),seed=[];for(let m=120;m<=270;m+=5)seed.push([m,null,db[0],db[1],'']);
  const R1=O.run(seed,{day}),pBase=R1.base||(m=>dawn);
  const real=o.base==='real'&&Array.isArray(o.real)?new Map(o.real.map(r=>[r[0],r])):null;
  const list=[],log=[];let staleV=null;
  for(let m=0;m<=1435;m+=5){const t=late&&m>=lateFrom?m-late:m;let car,lo,hi,lvl='';
    let pt=null;
    if(real){const r=real.get(t);if(!r)continue;car=r[1];lvl=r[4]||'';pt=r[5]==null?null:r[5];if(r[2]!=null&&r[3]!=null){const mid=(r[2]+r[3])/2,v=mid*pplK+pplAdd+(F.jump&&m>=F.jump.m?+F.jump.d:0);if(v===mid){lo=r[2];hi=r[3]}else[lo,hi]=band(v)}}
    else{car=R0.pAt(t);const v=pBase(t)*pplK+pplAdd+(F.jump&&m>=F.jump.m?+F.jump.d:0);[lo,hi]=band(v)}
    if(car!=null)car=Math.max(0,Math.round(car*carK+carAdd));
    if(inR(F.stale,m)){if(staleV==null)staleV=car;car=staleV}else staleV=null;
    const cg=inR(F.carGap,m),pg=inR(F.pplGap,m);
    if(cg)car=null;if(pg){lo=null;hi=null;lvl='';pt=null}
    if((cg||pg)&&F.reason)log.push({m,city:pg?'가상 장애':'ok',parking:cg?'가상 장애':'ok'});
    list.push([m,car==null?null:car,lo==null?null:lo,hi==null?null:hi,lvl,pt])}
  /* 저장 기록이면 그날 실제 수집 기록(값을 못 받은 이유)도 함께 써서 운영판 '오류'와 같게 */
  if(real&&Array.isArray(o.reallog)){const own=new Set(log.map(l=>l.m));o.reallog.forEach(l=>{if(l&&Number.isFinite(l.m)&&!own.has(l.m))log.push({m:l.m,city:l.city,parking:l.parking})});log.sort((a,b)=>a.m-b.m)}
  return{list,log}}
const fbShows=shows=>(shows||[]).map(x=>({venue:x.v,t:hm(x.s),run:Math.max(0,x.e-x.s),name:x.nm||''}));
const at=(arr,m)=>{if(!arr||!arr.length)return null;let b=null,bd=1e9;for(const p of arr){const d=Math.abs(p.m-m);if(d<bd){bd=d;b=p}}return bd<=20?b.v:null};
/* ② 그 시각까지의 값으로 계산 */
function step(list,log,o,now){const day=o.day,agency=o.mode==='agency',L=list.filter(r=>r[0]<=now),Lc=agency?L.map(r=>[r[0],r[1],null,null,'']):L;
  const R=O.run(Lc,{day,isToday:true,prev:agency?null:o.prev}),E=O.errors(R),med=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null};
  const usual={car:med(E.car.map(x=>x.e)),ppl:med(E.ppl.map(x=>x.e))},rules=o.rules||{},ev=O.anomalies(R,E,rules,usual);
  const lg=log.filter(l=>l.m<=now).map(l=>agency?{...l,city:'ok'}:l);
  let bd=O.board(R,ev,lg,rules,now);if(agency)bd={...bd,unknown:bd.unknown.filter(u=>!u.text.includes('사람 수'))};
  const ops=O.opsAlerts(Lc,{day,shows:o.shows||[]});
  const k=(o.shows||[]).find(x=>x.v==='KSPO DOME'),n2=k?O.n2Fire(L.map(r=>[r[0],r[1]]),k.s,Math.max(0,k.e-k.s)||150):null;
  return{L,R,bd,ops,n2:n2!=null&&n2<=now?n2:null,usual}}
/* ③ 이용자에게 보이는 값 */
/* ③ 이용자에게 보이는 값: 화면 그리기용 값(scr)과 줄(view)을 같은 계산에서 */
function scr(S,o,now){const agency=o.mode==='agency',isReal=o.base==='real'&&Array.isArray(o.real),lastCar=S.R.car[S.R.car.length-1],lastRow=[...S.L].reverse().find(r=>r[2]!=null&&r[3]!=null),cityOk=!agency&&!!lastRow&&now-lastRow[0]<=15;
  const fb=O.fbStage({sum:lastCar&&now-lastCar.m<=15?lastCar.v:null,m:now,shows:fbShows(o.shows)}),pe=S.R.pe[S.R.pe.length-1],car2=at(S.R.carFut,now+120),ppl2=at(S.R.pFut,now+120);
  const parkSrc=(isReal?'한국체육산업개발 실시간 주차현황':'모의 (2025 입출차 기준)')+(fb.car&&fb.car.sum>fb.car.cap?' · 장기 주차 약 1,000대 포함':'');
  return{agency,isReal,cityOk,
    city:cityOk?{lvl:NLV(lastRow[4])||(isReal?'단계 기록 없음':'단계 미제공 (모의 데이터)'),lo:lastRow[2],hi:lastRow[3],t:lastRow[5]!=null?`서울시 ${hm((lastRow[5]+1440)%1440)} 측정`:isReal?`${hm(lastRow[0])} 저장`:`${hm(lastRow[0])} 모의`,src:isReal?'서울특별시 공공데이터':'모의 (2025 생활인구 기준)'}:null,
    fbSrc:isReal?'한국체육산업개발 실시간 주차현황 · 공연 일정':'모의 (2025 입출차 기준) · 공연 일정',
    park:fb.car?{lvl:fb.car.lvl,sum:fb.car.sum,cap:fb.car.cap,pct:fb.car.pct}:null,parkSrc,show:fb.show||null,
    pe:cityOk&&pe?Math.round(pe.v/100)*100:null,peSrc:isReal?'서울특별시 공공데이터(생활인구 모양)':'모의 (2025 생활인구 기준)',
    ppl2:ppl2!=null?Math.round(ppl2/100)*100:null,carry:!!S.R.carry,ppl2Src:isReal?'서울특별시 공공데이터(생활인구)':'모의 (2025 생활인구 기준)',
    car2:car2!=null?Math.round(car2):null,car2Src:isReal?'한국체육산업개발 2025 입출차 · 실시간 주차':'모의 (2025 입출차 기준)',
    plans:(o.shows||[]).map(x=>({name:x.nm||'',venue:x.v,s:x.s,e:x.e,out:x.e+P.LAG})),planSrc:'한국체육산업개발 공연 일정 · 2025 입출차'}}
function view(S,o,now){const c=scr(S,o,now),out=[];
  /* 첫 화면과 같은 글: 서울시 단계 이름은 첫 화면처럼 바꿔 씀(붐빔→혼잡), 공연 시간대 줄은 첫 화면처럼 대체 모드일 때만 */
  out.push(['첫 화면 · 공원 혼잡',c.city?`지금 ${c.city.lvl} · ${num(c.city.lo)}~${num(c.city.hi)}명 (${c.city.t})`:'대체 모드: 서울시 인구 값 없음 → 주차·공연 시간대로 안내',c.city?c.city.src:c.fbSrc,c.city?'':'warn']);
  out.push(['첫 화면 · 주차',c.park?`${c.park.lvl} · ${num(c.park.sum)} / ${num(c.park.cap)}대`:'주차 값 없음',c.parkSrc,!c.park?'bad':c.park.lvl==='만차'?'bad':c.park.lvl==='약간 혼잡'?'warn':'']);
  if(!c.city)out.push(['첫 화면 · 공연 시간대',c.show?`${c.show.venue} ${c.show.phase} · ~${c.show.to}`:'큰 공연장 공연 시간대 아님','한국체육산업개발 공연 일정 · 2025 입출차','']);
  if(!c.agency)out.push(['추이 · 올타임 추정 인원',c.pe!=null?`${num(c.pe)}명 (서울시 범위 안)`:'없음',c.peSrc,'']);
  if(!c.agency)out.push(['추이 · 2시간 뒤 인원(예상)',c.ppl2!=null?`${num(c.ppl2)}명`+(c.carry?' · 전날 보정':''):'없음',c.ppl2Src,'']);
  out.push(['추이 · 2시간 뒤 주차(예상)',c.car2!=null?`${num(c.car2)}대`:'없음',c.car2Src,'']);
  c.plans.forEach(x=>out.push([`방문 계획 · ${x.name?x.name+' ':''}${x.venue}`,`시작 ${hm(x.s)} · 끝 ${hm(x.e)} · 퇴장 시작 예상 ${hm(x.out)}`,c.planSrc,'']));
  return out}
/* ④ 하루 알림(그 시각까지 5분마다 운영판이 냈을 알림 + 알림판 경고·오류·미확인 + 출차 혼잡 시작) */
function dayAlerts(list,log,o,now){const agency=o.mode==='agency',slots=[];
  for(const r of list){if(r[0]>now)break;const L=list.filter(x=>x[0]<=r[0]),Lc=agency?L.map(x=>[x[0],x[1],null,null,'']):L;slots.push([r[0],O.opsAlerts(Lc,{day:o.day,shows:o.shows||[]})])}
  const S=step(list,log,o,now),out=O.alertRuns(slots).map(a=>({from:a.from,to:a.to,lv:a.lv,text:a.last,kind:'알림',ops:1}));
  if(S.n2!=null)out.push({from:hm(S.n2),to:hm(S.n2),lv:'warn',text:'출차 혼잡 시작 · 주차 10분 감소 78대 두 번 연속',kind:'알림'});
  for(const [key,lv,name] of [['error','hot','오류'],['warn','warn','경고'],['unknown','','미확인']])for(const e of S.bd[key]){const t=/^(\d\d:\d\d)(?:~(\d\d:\d\d))? /.exec(e.text);out.push({from:t?t[1]:e.from,to:t?t[2]||t[1]:e.to,lv,text:e.text.replace(/^\d\d:\d\d(~\d\d:\d\d)? /,''),kind:name})}
  return out.sort((a,b)=>a.from<b.from?-1:a.from>b.from?1:0)}
/* ⑤ 공연 날 체크 목록(인력 배치 위치·시각): 운영판 시간표와 같은 계산 + 그날 알림 */
function checklist(list,log,o,now,S){const out=[],shows=o.shows||[],agency=o.mode==='agency';if(!shows.length)return out;
  const c=P.calc(shows),B=c.we.length,mx=(a,r)=>Math.max(...a.slice(r.a,r.b+1));
  if(!agency){P.runs(B,b=>c.inE[b]>=P.W_HOT).forEach(r=>out.push({t:r.a*10,to:r.b*10+10,where:'올림픽공원역 → 공연장',what:'입장 몰림',why:`최대 ${num(mx(c.inE,r))}명/10분`,lv:'warn'}));
    P.runs(B,b=>c.we[b]>=P.W_HOT&&c.cd[b]>=P.C_WARN).forEach(r=>out.push({t:r.a*10,to:r.b*10+10,where:'동2문 앞',what:'사람·차 겹침 · 안내 인력',why:`역 방향 최대 ${num(mx(c.we,r))}명/10분 · 동2문 출차 최대 ${num(mx(c.cd,r))}대/10분 · 역 출구–동2문 60m`,lv:'hot'}));
    let dm={k:0,b:0};for(let b=0;b<B;b++){const k=O.densOf((c.we[b]+c.inE[b])/10/P.WID).k;if(k>dm.k)dm={k,b}}
    const DR=o.rules&&o.rules.dens;if(dm.k>0)out.push({t:dm.b*10,to:dm.b*10+10,where:`올림픽공원역 앞 보도(폭 ${P.WID}m)`,what:`밀도 최대 ${dm.k.toFixed(2)}명/㎡`,why:DR!=null?`운영자 기준 ${DR.toFixed(1)}명/㎡ ${dm.k>=DR?'넘음':'안 넘음'}`:'운영자 기준 없음',lv:DR!=null&&dm.k>=DR?'hot':''})}
  P.runs(B,b=>c.cn[b]>=P.C_HOT).forEach(r=>out.push({t:r.a*10,to:r.b*10+10,where:'북2문',what:'출차 몰림 · 대기',why:`평소 + 최대 ${num(mx(c.cn,r))}대/10분 · 북2문 최대 약 90대/10분`,lv:'hot'}));
  shows.forEach(x=>out.push({t:x.e+P.LAG,to:x.e+P.LAG,where:x.v,what:'퇴장 시작(예상) · 퇴장 동선 인력 시작',why:`끝 ${hm(x.e)} + ${P.LAG}분`,lv:''}));
  /* 만차(2,200대의 90%): 하루 기록에서 처음 넘는 시각과 다시 내려오는 시각 */
  /* 만차: 그 시각까지 값과 그 시각에 낸 '지금부터 예상'만 써요(뒤에 올 실제 값은 안 씀) */
  const pts=S.L.filter(r=>r[1]!=null).map(r=>({m:r[0],v:r[1],f:0})).concat((S.R.carFut||[]).slice(1).map(p=>({m:p.m,v:Math.round(p.v),f:1}))),fr=pts.filter(p=>p.v>=O.OPS.full);
  if(fr.length){const mx=fr.reduce((a,p)=>p.v>a.v?p:a);out.push({t:fr[0].m,to:fr[fr.length-1].m,where:'공원 주차장(북2·동2·남2문)',what:'만차 안내 · 근처 공영주차장 안내',why:`2,200 × 90% = ${num(O.OPS.full)}대 넘음 · 최대 ${hm(mx.m)} ${num(mx.v)}대${mx.f?' (예상)':''}`,lv:'hot'})}
  const vs=[...new Set(shows.map(x=>x.v))];if(vs.length>1)out.push({t:Math.min(...shows.map(x=>x.s)),to:null,where:'공원 전체',what:`같은 날 공연 ${vs.length}곳 · 동선 겹침 확인`,why:shows.map(x=>`${x.v} ${hm(x.s)}~${hm(x.e)}`).join(' · '),lv:'warn'});
  if(o.elev)out.push({t:Math.min(...shows.map(x=>x.s))-180,to:null,where:'올림픽공원역 3번 출구 엘리베이터',what:'보수 중 → 교통약자 몽촌토성역(8호선 4번 출구) 안내',why:'첫 공연 3시간 전부터 적용 · 방문 계획 교통약자 모드와 같은 규칙',lv:'warn'});
  const F=o.faults||{};if(!agency&&F.pplGap&&F.pplGap[0]!=null)out.push({t:F.pplGap[0],to:F.pplGap[1],where:'첫 화면',what:'서울시 값 끊김 → 대체 모드 안내 확인',why:'주차·공연 시간대만 안내, 사람 수는 안 냄',lv:'warn'});
  if(F.carGap&&F.carGap[0]!=null)out.push({t:F.carGap[0],to:F.carGap[1],where:'주차장 입구',what:'주차 값 끊김 → 현장 만차 판단',why:'실시간 주차현황 값 없음',lv:'hot'});
  return out.sort((a,b)=>a.t-b.t).map(x=>({...x,time:hm(x.t)+(x.to!=null&&x.to!==x.t?'~'+(x.to>=1440?'24:00':hm(x.to)):'')}))}
/* 한 번에: 하루 기록 → 그 시각의 화면 값 · 하루 알림 · 체크 목록 · 그래프 값 */
function simulate(o){return withShows(o.day,o.shows,()=>{const now=o.now==null?1435:+o.now,{list,log}=build(o),S=step(list,log,o,now);
  const alerts=dayAlerts(list,log,o,now),agency=o.mode==='agency';
  /* 그래프는 그 시각에 사이트가 그린 것과 같게: 실측·2시간 앞 예상·추정 모두 그 시각까지의 값으로 낸 계산(S.R)만 씀 */
  return{list,log,now,view:view(S,o,now),screen:scr(S,o,now),alerts,check:checklist(list,log,o,now,S),
    series:{car:S.L.filter(r=>r[1]!=null).map(r=>({m:r[0],v:r[1]})),carPast:S.R.carPast,carFut:S.R.carFut,ppl:agency?[]:S.L.filter(r=>r[2]!=null).map(r=>({m:r[0],lo:r[2],hi:r[3]})),pe:agency?[]:S.R.pe,pPast:agency?[]:S.R.pPast,pFut:agency?[]:S.R.pFut},
    score:O.score(agency?S.L.map(r=>[r[0],r[1],null,null,'']):S.L,{day:o.day,prev:agency?null:o.prev})}})}
/* ⑥ 검증 도구: 바꾼 값 목록, 바꾸기 전 → 뒤, 그 시각 사이트 계산과 대조, 5분 표, 설정을 주소에 담기 */
const DEFV={carK:'100',carAdd:'0',pplK:'100',pplAdd:'0',dawn:'4000',pg0:'',pg1:'',cg0:'',cg1:'',reason:'1',jm:'',jd:'',st0:'',st1:'',late:'0',elev:'0'};
const RK=['win','dn','dp','k','stale','gap','dens'];
const showsOf=day=>(O.EVT[day]||[]).filter(e=>P.VENS.includes(e[0])).map(([v,s,run,nm])=>({v,s,e:s+(run||P.DUR),a:P.CAP[v],nm:nm||''}));
const showKey=a=>JSON.stringify((a||[]).map(x=>[x.v,+x.s,+x.e,+x.a,x.nm||'']));
const sgn=(v,u)=>`${v>0?'+':'−'}${num(Math.abs(v))}${u}`;
function changes(o){const A=o.adj||{},F=o.faults||{},all=o.mode!=='agency',out=[],k=v=>Math.round(v*100);
  if(A.carK!=null&&A.carK!==1)out.push(`주차 ×${k(A.carK)}%`);if(+A.carAdd)out.push(`주차 ${sgn(+A.carAdd,'대')}`);
  if(all&&A.pplK!=null&&A.pplK!==1)out.push(`인원 ×${k(A.pplK)}%`);if(all&&+A.pplAdd)out.push(`인원 ${sgn(+A.pplAdd,'명')}`);
  if(all&&o.base!=='real'&&o.dawn!=null&&+o.dawn!==4000)out.push(`새벽 인원 ${num(+o.dawn)}명`);
  if(all&&F.pplGap)out.push(`서울시 끊김 ${hm(F.pplGap[0])}~${hm(F.pplGap[1])}`);if(F.carGap)out.push(`주차 끊김 ${hm(F.carGap[0])}~${hm(F.carGap[1])}`);
  if(((all&&F.pplGap)||F.carGap)&&!F.reason)out.push('끊김 사유 미기록');
  if(all&&F.jump)out.push(`인원 급변 ${hm(F.jump.m)} ${sgn(+F.jump.d,'명')}`);if(F.stale)out.push(`주차 값 멈춤 ${hm(F.stale[0])}~${hm(F.stale[1])}`);
  if(+F.late)out.push(`공연 종료 ${+F.late}분 지연`);if(o.elev)out.push('엘리베이터 보수');
  if(showKey(o.shows)!==showKey(showsOf(o.day)))out.push('공연 일정 변경');
  return out}
/* 아무것도 안 바꾼 그날(그날 일정, 값·사건 없음). 알림 기준은 그대로 */
const plain=o=>({...o,shows:showsOf(o.day),adj:{carK:1,carAdd:0,pplK:1,pplAdd:0},dawn:4000,faults:{},elev:false});
/* 값 칸: 숫자만 달라지면 그 숫자만 '전 → 뒤', 글도 달라지면 통째로 */
function arrow(b,a){if(b===a)return a;const B=b.split(/(\d[\d,]*)/),A=a.split(/(\d[\d,]*)/);
  if(B.length===A.length&&B.every((t,i)=>i%2||t===A[i]))return A.map((t,i)=>i%2&&t!==B[i]?`${B[i]} → ${t}`:t).join('');return `${b} → ${a}`}
function diffView(v0,v1){const m=new Map(v0.map(r=>[r[0],r[1]]));return v1.map(r=>m.has(r[0])&&m.get(r[0])!==r[1]?[r[0],arrow(m.get(r[0]),r[1]),r[2],r[3],1]:r)}
/* 그 시각 사이트 계산: 오늘의 추이 화면과 같은 식(model.js run, 그때까지 원자료, 전날 기록)으로 다시 내서 아무것도 안 바꾼 시뮬레이션과 대조 */
function siteCheck(o,r0){if(o.base!=='real'||!Array.isArray(o.real))return null;const R=O.run(o.real.filter(x=>x[0]<=r0.now),{day:o.day,isToday:true,prev:o.prev||null}),G=r0.series;
  const J=a=>JSON.stringify((a||[]).map(p=>[p.m,Math.round(p.v*100)/100])),diff=[];
  [['car','실측'],['carPast','2시간 앞 예상(주차)'],['carFut','지금부터 예상(주차)']].forEach(([k,n])=>{if(J(R[k])!==J(G[k]))diff.push(n)});
  if(o.mode!=='agency'){[['pe','올타임 추정'],['pPast','2시간 앞 예상(인원)'],['pFut','지금부터 예상(인원)']].forEach(([k,n])=>{if(J(R[k])!==J(G[k]))diff.push(n)});
    if(JSON.stringify(R.ppl.map(x=>[x[0],x[1],x[2]]))!==JSON.stringify(G.ppl.map(p=>[p.m,p.lo,p.hi])))diff.push('서울시 범위')}
  return{same:!diff.length,diff}}
/* 5분 표(CSV): 그 시각까지는 값, 그 뒤는 그 시각에 낸 예상만 */
function csv(r){const S=r.series,lv=new Map(r.list.map(x=>[x[0],x[4]||''])),mp=(a,k='v')=>new Map((a||[]).map(p=>[p.m,p[k]])),rd=v=>v==null?'':Math.round(v);
  const car=mp(S.car),lo=mp(S.ppl,'lo'),hi=mp(S.ppl,'hi'),pe=mp(S.pe),cp=mp(S.carPast),pp=mp(S.pPast),cf=mp((S.carFut||[]).slice(1)),pf=mp((S.pFut||[]).slice(1));
  const ms=[...new Set([...car.keys(),...lo.keys(),...pe.keys(),...cp.keys(),...pp.keys(),...cf.keys(),...pf.keys()])].sort((a,b)=>a-b);
  const head=['시각','주차 대수','서울시 범위 아래(명)','서울시 범위 위(명)','서울시 단계','올타임 추정(명)','2시간 앞 예상 주차(대)','2시간 앞 예상 인원(명)','지금부터 예상 주차(대)','지금부터 예상 인원(명)'];
  return [head.join(',')].concat(ms.map(m=>[hm(m),rd(car.get(m)),rd(lo.get(m)),rd(hi.get(m)),m<=r.now&&lo.has(m)?lv.get(m)||'':'',rd(pe.get(m)),rd(cp.get(m)),rd(pp.get(m)),rd(cf.get(m)),rd(pf.get(m))].join(','))).join('\r\n')}
/* 설정 ↔ 주소: 바뀐 것만 담아요. s = {day, mode, base, now, shows, v:{입력 칸 id: 값}, r:{알림 기준}} */
function enc(s){const p=new URLSearchParams();p.set('d',s.day);p.set('m',s.mode);p.set('b',s.base);p.set('t',hm(s.now));
  if(showKey(s.shows)!==showKey(showsOf(s.day)))p.set('sh',s.shows.length?s.shows.map(x=>[x.v,hm(x.s),hm(x.e),x.a,String(x.nm||'').replace(/[|~]/g,' ')].join('~')).join('|'):'-');
  for(const k in DEFV){const v=s.v&&s.v[k]!=null?String(s.v[k]):DEFV[k];if(v!==DEFV[k])p.set(k,v)}
  RK.forEach(k=>{const v=s.r&&s.r[k];if(v!=null&&v!=='')p.set('r_'+k,v)});if(s.vs)p.set('vs',s.vs);return p.toString()}
function dec(q){const p=new URLSearchParams(q||''),out={v:{},r:{}},tm=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null};
  if(/^\d{4}-\d{2}-\d{2}$/.test(p.get('d')||''))out.day=p.get('d');if(['agency','all'].includes(p.get('m')))out.mode=p.get('m');if(['pattern','real'].includes(p.get('b')))out.base=p.get('b');
  const t=tm(p.get('t'));if(t!=null)out.now=Math.min(1435,Math.round(t/5)*5);
  if(p.has('sh'))out.shows=p.get('sh')==='-'?[]:p.get('sh').split('|').map(x=>x.split('~')).filter(a=>P.VENS.includes(a[0])&&tm(a[1])!=null&&tm(a[2])!=null).map(a=>({v:a[0],s:tm(a[1]),e:tm(a[2]),a:+a[3]||P.CAP[a[0]],nm:a[4]||''}));
  for(const k in DEFV)if(p.has(k))out.v[k]=p.get(k);RK.forEach(k=>{if(p.has('r_'+k))out.r[k]=p.get('r_'+k)});if(p.get('vs'))out.vs=p.get('vs');return out}
/* 설정(주소에 담는 것과 같은 모양) → 계산 옵션. data = {real, reallog, prev}(저장 기록일 때) */
function optsFrom(S,data){const v={...DEFV,...(S.v||{})},tm=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?+m[1]*60+ +m[2]:null},pair=(a,b)=>{const x=tm(v[a]),y=tm(v[b]);return x!=null&&y!=null&&y>=x?[x,y]:null},n=k=>+v[k]||0;
  const q={};RK.forEach(k=>{if(S.r&&S.r[k]!=null&&S.r[k]!=='')q[k]=S.r[k]});const jm=tm(v.jm),jd=n('jd'),D=data||{};
  return{day:S.day,mode:S.mode||'all',base:S.base||'pattern',shows:(S.shows||showsOf(S.day)).map(x=>({...x,a:+x.a||P.CAP[x.v]||3000})),now:S.now==null?1260:+S.now,dawn:n('dawn')||4000,
    adj:{carK:n('carK')/100,carAdd:n('carAdd'),pplK:n('pplK')/100,pplAdd:n('pplAdd')},
    faults:{pplGap:pair('pg0','pg1'),carGap:pair('cg0','cg1'),reason:v.reason==='1',jump:jm!=null&&jd?{m:jm,d:jd}:null,stale:pair('st0','st1'),late:n('late')},
    elev:v.elev==='1',rules:O.cleanRules(q),real:D.real||undefined,reallog:D.reallog||undefined,prev:D.prev||null}}
/* 그때 기록(5분마다 수집 함수가 forecast_log에 남긴 운영판 알림) [[분,[알림…]],…] → 그 시각까지의 묶음. 시뮬레이션의 운영판 알림 묶음과 대조 */
function recRuns(rec,now){return O.alertRuns((rec||[]).filter(x=>x[0]<=now)).map(a=>({from:a.from,to:a.to,lv:a.lv,text:a.last,kind:'알림'}))}
/* 대조: 기록이 시작된 칸부터 그 시각까지, 아무것도 안 바꾼 그날을 사이트와 같은 자료(기관 + 서울시)로 5분마다 운영판 식에 넣어 묶은 것 ↔ 그때 기록 묶음 */
function recCompare(o,rec,now){if(!Array.isArray(rec)||!rec.length||o.base!=='real')return null;const from=rec[0][0],p={...plain(o),mode:'all'};
  return withShows(p.day,p.shows,()=>{const {list}=build(p),slots=[];for(const r of list){if(r[0]>now)break;if(r[0]<from)continue;slots.push([r[0],O.opsAlerts(list.filter(x=>x[0]<=r[0]),{day:p.day,shows:p.shows})])}
    /* 5분 칸마다 알림 묶음(종류·대상·단계·글)이 똑같은지. 기록이 빠진 칸은 '기록 없음'으로 셈 */
    const sig=a=>JSON.stringify((a||[]).map(x=>[x.k,x.v||'',x.lv,x.text||O.opsText(x)]).sort()),R=new Map(rec.filter(x=>x[0]<=now).map(x=>[x[0],x[1]])),diff=[],miss=[];
    for(const [m,a] of slots){if(!R.has(m)){miss.push(m);continue}if(sig(a)!==sig(R.get(m)))diff.push(m)}
    const n=slots.length-miss.length;return{from,rec:recRuns(rec,now),n,same:n-diff.length,diff,miss,all:n>0&&!diff.length}})}
globalThis.OSIM={band,build,simulate,DEFV,RK,showsOf,changes,plain,arrow,diffView,siteCheck,csv,enc,dec,optsFrom,recRuns,recCompare};
})();

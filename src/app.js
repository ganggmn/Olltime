<script>
(async()=>{
__DATA__
/* 역과 노선 이름의 가운뎃점은 화면에 쓰지 않아요 */
ROUTE.ln=ROUTE.ln.map(l=>l.replace(/·/g,''));ROUTE.st.forEach(s=>{s[0]=s[0].replace(/·/g,' ')});

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const ONLY=document.documentElement.classList.contains('only-story');
const smooth=()=>RM.matches?'auto':'smooth';
const W7='일월화수목금토';
const dayLabel=d=>{const x=new Date(d+'T12:00:00+09:00');return`${x.getUTCMonth()+1}월 ${x.getUTCDate()}일 ${W7[x.getUTCDay()]}요일`};
const mdLabel=d=>dayLabel(d).replace(/ \S+요일$/,'');
/* 혼잡 단계: 무채색에서 빨강으로. 붐빌수록 진하고 붉게 */
/* 혼잡 막대: 여유·보통은 색 없이, 약간 혼잡은 노랑, 혼잡은 빨강 (각 원색 70%를 흰 바탕에 얹은 값) */
const LVG={'여유':'#EEEEF0','보통':'#A1A1AA','약간 혼잡':'#FFD64D','혼잡':'#E76767'},LVN={'여유':0,'보통':1,'약간 혼잡':2,'혼잡':3};
const LVC=l=>'lv-'+(l==='약간 혼잡'?'약간':l);
const HATCH=c=>`repeating-linear-gradient(45deg,${c} 0 2.5px,#FFFFFF 2.5px 4px)`;
const C_IN='#A1A1AA',C_SHOW='#D9D9DE',C_OUT='#E76767';
/* 출입문 원: 10분에 나가는 차가 남2문 최대 124대 대비 얼마인지 */
const GQ={'북2문':[47,75,104],'동2문':[47,77,103],'남2문':[29,65,132],'서2문':[16,52,101]}; /* 2025년 1~7월, 10분 동안 나간 차: 상위 10%, 상위 1%, 최대 */
const gateC=(n,v)=>{const q=GQ[n];return!q||v<q[0]?'#A1A1AA':v<q[1]?'#FFD64D':'#E76767'};
/* ICONS 값 대부분은 닫는 </svg>가 없는 안쪽 svg예요. 닫아 주지 않으면 뒤에 오는 글자가 그림 안으로 들어가 안 보여요(하루 재생 → 멈춤) */
const ic=(n,extra='')=>{const v=ICONS[n]||'';return`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"${extra}>${v}${/^\s*<svg/.test(v)&&!/<\/svg>\s*$/.test(v)?'</svg>':''}</svg>`};
ICONS['chevron-right']='<path d="m9 18 6-6-6-6"/>';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const hmT=m=>(m>=1440?'다음 날 ':'')+hm(m);
const hmN=m=>(m>=1440?'<span class="nd">다음 날</span>':'')+hm(m);
const hmX=m=>m>=1440&&m<1800?String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m)%60).padStart(2,'0'):hm(m);
const hourTxt=m=>(m>=1440?'내일 ':'')+Math.floor((m%1440)/60)+'시';
const toM=t=>{const[a,b]=t.split(':').map(Number);return a*60+b};
const num=n=>Math.round(n).toLocaleString('ko-KR');
const kst=()=>{const d=new Date(Date.now()+9*36e5);return{date:d.toISOString().slice(0,10),m:d.getUTCHours()*60+d.getUTCMinutes()}};
const getJSON=async(u,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error(String(r.status));return await r.json()}finally{clearTimeout(t)}};
/* 공연 일정: 올림픽공원 홈페이지에서 읽어 온 것을 적어 둔 목록에 더함(같은 공연장·같은 시각이면 적어 둔 것을 둠, 시각이 바뀌었으면 홈페이지 것으로). 못 받으면 적어 둔 목록 그대로 */
let SHOWSRC='';
const mergeShows=list0=>{const list=(list0||[]).map(s=>s&&s.venue==='핸드볼경기장'?{...s,venue:'티켓링크 라이브 아레나'}:s);const yr=kst().date.slice(0,4),lab=d=>(d.slice(0,4)!==yr?d.slice(0,4)+'년 ':'')+dayLabel(d);let n=0;
 for(const g of list||[]){if(!g||!/^\d{4}-\d{2}-\d{2}$/.test(g.d)||!/^\d{2}:\d{2}$/.test(g.t)||!g.venue||!(g.small||VENOK.has(g.venue)))continue;
  if(SHOWS.some(s=>s.d===g.d&&s.venue===g.venue&&s.t===g.t))continue;
  const same=g.small?[]:SHOWS.filter(s=>s.d===g.d&&s.venue===g.venue),ng=list.filter(x=>x.d===g.d&&x.venue===g.venue).length;
  if(same.length===1&&ng===1){same[0].t=g.t;if(g.run)same[0].run=g.run}
  else SHOWS.push({d:g.d,day:lab(g.d),t:g.t,name:g.name,short:g.short||g.name,venue:g.venue,run:g.run||null,...(g.small?{small:true}:{})});n++}
 SHOWS.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.t<b.t?-1:a.t>b.t?1:0);keepNames();return n};
/* 다른 언어로 볼 때: 공연·출연자 이름은 옮기지 않고, 역 이름은 서울교통공사 다국어 역명으로 */
function keepNames(){try{window.OLLI18N&&OLLI18N.keep(SHOWS.flatMap(s=>[s.name,s.short,s.by,s.cast]).filter(Boolean))}catch(e){}}
/* 야외 행사(88잔디마당)와 누리집에 시작 시각이 비어 있던 공연(/api/shows?view=fest, KOPIS). 누리집이 다른 공연장으로 적은 축제는 시작 시각이 한 시간 안으로 맞을 때 88잔디마당으로 옮기고(같은 이름의 돔 공연이 따로 있을 수 있어서),
   KOPIS에도 시각이 없으면 작년 같은 축제의 시각을 써요. 바뀐 것이 있으면 true */
const LAWN='88잔디마당',nzN=s=>String(s||'').toLowerCase().replace(/제\s*\d+\s*회/g,'').replace(/\b20\d{2}(-\d{2})?\b/g,'').replace(/[^0-9a-z가-힣]/g,''),sameN=(a,b)=>{const x=nzN(a),y=nzN(b);return x.length>2&&y.length>2&&(x.includes(y)||y.includes(x)||(x.length>7&&x.slice(0,8)===y.slice(0,8)))};
const mergeFest=list=>{const yr=kst().date.slice(0,4),lab=d=>(d.slice(0,4)!==yr?d.slice(0,4)+'년 ':'')+dayLabel(d);let ch=false;
 for(const g of list||[]){if(!g||!/^\d{4}-\d{2}-\d{2}$/.test(g.d)||!(g.venue===LAWN||VENOK.has(g.venue)))continue;const e=g.venue===LAWN?AHT.fest.ev.find(x=>new RegExp(x.re,'i').test(g.name)):null,t=/^\d{2}:\d{2}$/.test(g.t||'')?g.t:e&&e.t;
  const s=SHOWS.find(x=>x.d===g.d&&sameN(x.name,g.name)&&(x.venue===g.venue||(g.venue===LAWN&&!x.kp&&t&&Math.abs(toM(x.t)-toM(t))<=60)));
  if(s){if(g.run&&!s.run){s.run=g.run;ch=true}if(s.venue!==g.venue){s.venue=g.venue;s.small=true;if(t)s.t=t;ch=true}continue}
  if(!t)continue;SHOWS.push({d:g.d,day:lab(g.d),t,name:g.name,short:g.short||g.name,venue:g.venue,run:g.run||null,kp:true,...(g.venue===LAWN?{small:true}:{})});ch=true}
 if(ch){SHOWS.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.t<b.t?-1:a.t>b.t?1:0);keepNames()}return ch};
/* 큰 공연장 세 곳. 우리금융아트홀·뮤즈라이브·88잔디마당 같은 곳은 small: true로 와요(일정·지도·방문 계획에 같이 보여요) */
const VENOK=new Set(['KSPO DOME','올림픽홀','티켓링크 라이브 아레나']);
/* 야외 행사는 한 번만 요청하고 0.3초까지만 기다려요. 늦으면 첫 화면을 먼저 그리고 들어온 뒤에 채워요 */
let FESTOK=false;const FESTP=ONLY?null:getJSON('/api/shows?view=fest',15000).catch(()=>null);
if(!ONLY){const j=await getJSON('/api/shows?all=1',1500).catch(()=>null),f=await Promise.race([FESTP,new Promise(r=>setTimeout(r,300,null))]);
 if(j&&j.ok&&Array.isArray(j.list)){mergeShows(j.list);SHOWSRC=j.read_at||''}if(f&&f.ok&&Array.isArray(f.list)){FESTOK=true;mergeFest(f.list)}}
const EXITP50=45; /* 2025년 큰 공연 28일: 공연 뒤 나가는 차의 절반이 빠진 때는 시작 195분 뒤(러닝타임 150분이면 끝나고 45분 뒤), 90%는 끝나고 110분 뒤 */

/* 상태: 서울시 데이터를 기다리는 중(pending), 받음(live), 못 받음(fail) */
let STATE='pending',CITY,PARK=null,AG=null,N,NOWM,TODAY,NEXTD,todayShows,VIEW=null,viewShows,TREF,T=300,userT=false;
const blankCity=()=>{const k=kst();return{now:{time:k.date+' '+hm(k.m),m:k.m,lvl:null,lo:null,hi:null,temp:null,ptype:'없음',pcp:'',air:''},actual:[],fcst:[]}};
/* 끝나는 시각이 안 나온 야외 축제는 22시까지로 봐요(화면에는 '종료 미정') */
const pred=s=>{const st=toM(s.t),run=s.run||(s.venue===LAWN?Math.max(150,1320-st):150);if(s.small)return{small:true,st,run,assumed:!s.run,inA:st-30,inPk:st-30,inB:st-30,end:st+run,outA:st+run+20,outPk:st+run+20,outB:st+run+20};return{st,run,assumed:!s.run,inA:st-160,inPk:st-90,inB:st-30,end:st+run,outA:st+run+20,outPk:st+run+50,outB:st+run+110}};
const REFNAME={sat:'작년 12월 6일 공연 날 기록',fri:'작년 12월 5일 공연 날 기록',base:'작년 공연 없는 평일 평균'};
const refFor=s=>{if(!s)return{r:REF.base,shift:0,key:'base'};const st=toM(s.t),key=st>=1170?'fri':'sat',r=REF[key];return{r,shift:st-r.start,key}};
const refAt=(ref,t)=>{const tt=Math.max(300,Math.min(1560,t-ref.shift));const rows=ref.r.rows;return rows[Math.max(0,Math.min(rows.length-1,Math.round((tt-300)/10)))]};
/* 출구별 출차는 2025년 기록: KSPO DOME 공연이 있는 날만 공연 날 기록, 나머지는 평소 */
const mainShow=L=>L.find(s=>s.venue==='KSPO DOME')||L.find(s=>!s.small)||L[0];
const setView=v=>{VIEW=v;viewShows=SHOWS.filter(s=>s.d===VIEW);TREF=refFor(viewShows.find(s=>s.venue==='KSPO DOME'))};
/* NOWM: 서울시가 측정한 시각(30분쯤 늦어요). nowC(): 실제 지금 시각. 출발 시각과 '지금' 표시는 실제 시각을 써요 */
const nowC=()=>{const k=kst();return Math.max(NOWM,k.date===TODAY?k.m:k.date>TODAY?k.m+1440:k.m)};
const NLV=l=>l==='붐빔'?'혼잡':l==='약간 붐빔'?'약간 혼잡':l;
const derive=()=>{if(CITY.now&&CITY.now.lvl)CITY.now.lvl=NLV(CITY.now.lvl);(CITY.fcst||[]).forEach(f=>{f[3]=NLV(f[3])});N=CITY.now;NOWM=N.m;TODAY=N.time.slice(0,10);todayShows=SHOWS.filter(s=>s.d===TODAY);NEXTD=(SHOWS.find(s=>s.d>TODAY)||{}).d||null;
 setView(VIEW&&VIEW===NEXTD&&!todayShows.length?VIEW:TODAY)};
/* 같은 날 공연이 여러 개면 그 시각에 가장 가까운 공연을 보여줘요 */
const showAt=t=>{if(!viewShows.length)return null;const on=viewShows.filter(s=>{const p=pred(s);return t>=p.inA-60&&t<p.outB});if(on.length)return on.find(s=>s.venue==='KSPO DOME')||on.filter(s=>!s.small).pop()||on[on.length-1];const nx=viewShows.find(s=>pred(s).inA-60>t);return nx||viewShows[viewShows.length-1]};
const OCCMAX=Math.max(...REF.sat.rows.map(r=>r[1]),...REF.fri.rows.map(r=>r[1]));
/* 공원 안 인구: 서울시가 낸 값(500명 단위 구간)만 그대로 써요. 실측 사이나 예보 사이를 이어 붙이지 않아요 */
const people=t=>{if(VIEW!==TODAY)return{none:'preview'};if(STATE!=='live')return{none:STATE};
 if(Math.abs(t-NOWM)<=5)return{lo:N.lo,hi:N.hi,lvl:N.lvl,src:'실측',at:NOWM};
 if(t<=NOWM){const A=CITY.actual.length>1||!PP.length?CITY.actual:PP.filter(r=>r[0]<NOWM).concat(CITY.actual);if(!A.length||t<A[0][0]-10)return{none:'before',at:A.length?A[0][0]:NOWM};let a=A[0];for(const x of A)if(x[0]<=t)a=x;return{lo:a[1],hi:a[2],lvl:a[3],src:'실측',at:a[0]}}
 const pts=[[NOWM,N.lo,N.hi,N.lvl,'실측'],...CITY.fcst.map(f=>[f[0],f[1],f[2],f[3],'예보'])],last=pts[pts.length-1];
 if(t>last[0]+30)return{none:'after',at:last[0]};
 let b=pts[0];for(const p of pts)if(Math.abs(p[0]-t)<Math.abs(b[0]-t))b=p;return{lo:b[1],hi:b[2],lvl:b[3],src:b[4],at:b[0]}};
const syncTxt=m=>`최신 동기화 ${hm(m%1440)}`;

/* 아이콘 채우기 */
$$('i[data-ic]').forEach(n=>{n.outerHTML=ic(n.dataset.ic,n.id?` id="${n.id}"`:'')});

/* 머리글 */
let FLOORP=1030,FLOORD=false,PT=[],PP=[];const PCAP0=2200;
__WALK__
__AHEAD__
/* 미리 보기에 쓸 기록: 지난 날의 5분 기록(/api/trend)과 KSPO DOME 판매 매수(KOPIS). 날마다 한 번만 받고, 들어오면 미리 보기를 다시 그려요 */
let RAW=[],RAWD='';const TRD={},SLD={};
const aheadGot=()=>{if(VIEW)renderView(false)};
const trdOf=d=>{if(d===TODAY)return RAWD===d&&RAW.length?RAW:null;if(!(d in TRD)){TRD[d]=null;getJSON(`/api/trend?day=${d}`,7000).then(j=>{if(j&&j.ok&&j.list.length){TRD[d]=j.list;aheadGot()}}).catch(()=>{})}return TRD[d]};
const sldOf=d=>{if(!(d in SLD)){SLD[d]=null;const k=d.replace(/-/g,'');getJSON(`/api/kopis?t=fct&from=${k}&to=${k}`,9000).then(j=>{const v=((j&&j.ok&&j.rows)||[]).filter(x=>String(x.prfnmplc).startsWith('KSPO DOME')).reduce((a,x)=>a+(+x.totnmrs||0),0);if(v>=500){SLD[d]=v;aheadGot()}}).catch(()=>{})}return SLD[d]};
const dayAdd=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),aheadK=d=>restDay(d)?'hol':dowOf(d)===5?'fri':'wk';
/* 작은 공연(올림픽홀·티켓링크 라이브 아레나). KSPO DOME 공연이 하루 두 번인 날만 null(2025년 공연 날 기록을 그대로 써요). 오늘 기록을 아직 받는 중이면 undefined */
const smallOn=d=>SHOWS.filter(s=>s.d===d&&AHT.small.size[s.venue]).map(s=>({v:s.venue,st:toM(s.t)}));
const domeOn=d=>{const S=SHOWS.filter(s=>s.d===d&&s.venue==='KSPO DOME');return S.length===1?S[0]:null};
const festOn=d=>SHOWS.find(s=>s.d===d&&s.venue===LAWN)||null;
const aheadOf=d=>{const s=domeOn(d),f=festOn(d);if(d<TODAY||(!s&&SHOWS.some(x=>x.d===d&&x.venue==='KSPO DOME')))return null;if(d===TODAY&&!RAWD)return undefined;
 /* 이미 끝난 같은 공연 날(최근 7일, 오늘은 공연이 끝나고 1시간 뒤부터) */
 const past=!s?[]:[1,2,3,4,5,6,7].map(n=>dayAdd(d,-n)).filter(x=>x<TODAY||(x===TODAY&&domeOn(x)&&nowC()>=pred(domeOn(x)).end+60)).map(domeOn).filter(x=>x&&x.name===s.name);
 const pl=past.length?trdOf(past[0].d):null,prev=pl?{list:pl,k:aheadK(past[0].d),st:toM(past[0].t),small:smallOn(past[0].d)}:null;
 /* 새벽 바닥은 오늘 새벽, 아직 없으면 어제 새벽 */
 let fl={car:null,ppl:null};for(const x of[TODAY,dayAdd(TODAY,-1)]){const l=trdOf(x);if(!l)continue;const f=AHD.floor(l,aheadK(x),AHT);fl={car:fl.car??f.car,ppl:fl.ppl??f.ppl};if(fl.car!=null&&fl.ppl!=null)break}
 let sales=null;if(prev)for(const x of past){const v=sldOf(x.d);if(v){sales=v;break}}
 /* 야외 축제 날: 작년 같은 축제(없으면 축제 평균). 둘째 날부터는 끝난 전날의 실제 기록과 반반 */
 let fest=null;if(f){const y=dayAdd(d,-1),g=festOn(y),done=g&&sameN(g.name,f.name)&&(y<TODAY||(y===TODAY&&nowC()>=pred(g).end+60)),l=done?trdOf(y):null,z=l&&domeOn(y);fest={name:f.name,wd:dowOf(d),prev:l?{list:l,k:aheadK(y),st:z?toM(z.t):null,small:smallOn(y)}:null}}
 return AHD.run({k:aheadK(d),st:s?toM(s.t):null,floor:fl,prev,sales,small:smallOn(d),fest},AHT)};
/* 오늘의 남은 시간 주차 예상: 하루 예상 곡선 + 지금 대수와의 차이. 차이는 시간이 갈수록 줄여요(돔 공연 날 4시간, 그 밖의 날 8시간).
   2026년 11월 24일~12월 21일 기록으로 시험(analysis/ahead_preview.mjs) */
const carToday=nw=>{if(!PARK)return null;const A=aheadOf(TODAY);if(A===undefined)return null;
 if(!A){const m={};let o=PARK.sum;for(let t=Math.ceil(nw/10)*10;t<=1560;t+=10){m[t]=o;const r=refAt(TREF,t);o+=r[2]-(r[3]+r[4]+r[5]+r[6]+r[7])}return t=>m[t]??o}
 const at=t=>{const x=(Math.min(1560,Math.max(300,t))-300)/10,i=Math.min(125,Math.floor(x));return A.car[i]+(A.car[i+1]-A.car[i])*(x-i)},d=PARK.sum-at(nw),h=domeOn(TODAY)?240:480;return t=>Math.max(0,at(t)+d*Math.exp(-Math.max(0,t-nw)/h))};
const renderHero=()=>{const live=STATE==='live',pend=STATE==='pending',fb=STATE==='fail'&&AG&&AG.stage&&AG.stage.car?AG.stage:null;
 $('#now').setAttribute('aria-busy',String(pend));
 $('#stamp').textContent=live?syncTxt(NOWM):pend?'동기화 중':fb?'대체 모드 · '+syncTxt((k=>k.getUTCHours()*60+k.getUTCMinutes())(new Date(Date.parse(AG.at)+9*36e5))):'동기화 실패';
 $('#ftStamp').textContent=live?`서울시 ${hm(NOWM)} 측정 · 30분 늦게 공개돼요`:pend?'동기화 중':'서울시 자료를 받아오지 못했어요 · 과거 데이터로 예상해요';
 $('#heroCap').innerHTML=esc(dayLabel(TODAY))+(live?`<span class="mob"> · ${syncTxt(NOWM)}</span>`:pend?'':' · 서울시 연결 안 됨');
 $('#heroH').innerHTML=live?`지금 <span class="${LVC(N.lvl)}">${esc(N.lvl)}</span>`:pend?'불러오는 중':fb?`주차 <span style="${fb.car.lvl==='만차'?'color:var(--bad)':fb.car.lvl==='약간 혼잡'?'color:var(--warn)':''}">${esc(fb.car.lvl)}</span>`:'연결 안 됨';
 const S=todayShows;
 $('#heroLead').textContent=live?`${num(N.lo)}~${num(N.hi)}명`:fb&&fb.show?`${fb.show.venue} ${fb.show.phase} · ~${fb.show.to}`:'';
 paintMood();
 const r=$('#retry');r.hidden=live||(pend&&!r.dataset.busy);r.disabled=pend;r.textContent=pend?'불러오는 중':'다시 불러오기';
 const ph='<span class="ph"></span>',PCAP=2200,plv=v=>{const r=v/PCAP;return r>=.9?['만차','var(--bad)']:r>=.7?['약간 혼잡','var(--warn)']:r>=.5?['보통','']:['여유','']},fl=Math.round(FLOORP);
 const fo=$('#facts .fx'),fop=fo&&fo.open?' open':'';
 const park=PARK?(([l,c])=>`<details class="fx"${fop}><summary>${live?'주차 ':''}<span style="font-weight:600${c?';color:'+c:''}">${l}</span> <span class="nw">${num(PARK.sum)} / ${num(PCAP)}대${ic('chevron-down')}</span></summary><span class="cap">장기 제외 ${num(Math.max(0,PARK.sum-fl))}대</span></details>`)(plv(PARK.sum)):pend?ph:'연결 안 됨';
 const wx=()=>[`${N.temp}도`,N.ptype&&N.ptype!=='없음'?N.ptype:'',N.air?`미세먼지 ${N.air}`:''].filter(Boolean).map(x=>`<span class="nw">${esc(x)}</span>`).join(' · ');
 const rows=live?([['혼잡도',`<span>사람 <b class="${LVC(N.lvl)}" style="font-weight:600">${esc(N.lvl)}</b> <span class="nw">${num(N.lo)}~${num(N.hi)}명</span></span>`+park],['날씨',wx()]]):pend?[['주차장',park],['날씨',ph]]:[['주차장',park],['날씨',fbWx()||'연결 안 됨']];
 $('#facts').innerHTML=rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
 /* 이번 주(오늘 ~ 일요일) 공연을 다 보여줘요. 이번 주에 없으면 다음 공연 날. 줄을 누르면 그 공연으로 방문 계획 */
 const wkEnd=(()=>{const x=new Date(TODAY+'T12:00:00+09:00'),w=x.getUTCDay();x.setUTCDate(x.getUTCDate()+(w?7-w:0));return x.toISOString().slice(0,10)})();
 const AI=SHOWS.map((s,i)=>({s,i})),WK=AI.filter(o=>o.s.d>=TODAY&&o.s.d<=wkEnd),SH=WK.length?WK:NEXTD?AI.filter(o=>o.s.d===NEXTD):[];
 if(!SH.length){$('#today').innerHTML='';return}
 const dl=d=>d===TODAY?'오늘':dayShort(d).replace(/ (.)$/,' ($1)'),CH=ic('chevron-right');
 const shr=SH.map(({s,i},k)=>{const first=!k||SH[k-1].s.d!==s.d,nb=SH[k+1]&&SH[k+1].s.d===s.d?' class="nb"':'',tm=s.run?`<span class="tm">${s.t}–${hm(pred(s).end)}</span> · ${esc(s.venue)}`:`<span class="tm">${s.t}</span> · ${esc(s.venue)} · 종료 미정`;
  return`<li${nb}><a class="rw" href="#plan" data-i="${i}" aria-label="${dl(s.d)} ${s.t} ${esc(s.name)} 방문 계획 짜기"><span class="dt">${first?`<b class="d1">${dl(s.d)}</b>`:''}</span><span>${esc(s.name)}<span class="cap">${tm}</span></span>${CH}</a></li>`}).join('');
 $('#today').innerHTML=`<h2 class="h-sub">${WK.length?'이번 주 공연':'다음 공연'}</h2><ul class="shl wk">${shr}</ul><p class="cap">출처: 올림픽공원 공연 일정</p>`;};
$('#today').addEventListener('click',e=>{const a=e.target.closest('a[data-i]');if(!a)return;const s=SHOWS[+a.dataset.i];if(!s)return;P.auto=false;P.day=s.d;P.what='show';P.show=+a.dataset.i;P.mode=null;renderQ();renderPass(true)});

/* 지도 */
const svg=$('#svg'),dyn=$('#dyn');
const halo='paint-order:stroke;stroke:#FAFAFA;stroke-width:4px;stroke-linejoin:round';
/* 좌표 = OpenStreetMap 경도·위도를 지도 단위로 옮긴 값 (1단위 ≈ 1.8m). 출입문: 북2·동2·남2·남4·서1 = 이름 확인, 나머지 = 길과 공원 경계가 만나는 곳 */
const VEN={'KSPO DOME':[760,402,37],'올림픽홀':[766,677,22],'티켓링크 라이브 아레나':[708,517,29],'우리금융아트홀':[645,552,24],'뮤즈라이브':[766,677,22],'88잔디마당':[640,418,24]};
const GATES=[['북1문',256,95],['북2문',780,129,3],['동1문',947,522],['동2문',902,607,4],['남1문',778,822],['남2문',534,706,5],['남3문',323,612],['서1문',129,360],['서2문',196,221,6]];
const LOTS=[[771,331],[829,590],[602,666],[198,264],[668,648],[739,542]];
/* 역: [이름, 노선 번호들, 덧붙일 말, x, y] */
const STN=[['올림픽공원역',[5,9],'',925,590],['한성백제역',[9],'남4문 앞',213,560],['몽촌토성역',[8],'',41,506]];
const LC={5:'#996CAC',8:'#E6186C',9:'#BDB092'},LT={5:'#0A0A0A',9:'#0A0A0A'}; /* 지도 노선 타원: 노선 색과 글자색(대비 큰 쪽) */
const PL=[['KSPO DOME',760,402,37,0],['몽촌토성',420,340,0,0,'c'],['올림픽홀',766,677,22,1],['티켓링크 라이브 아레나',708,517,29,1],['우리금융아트홀',645,552,24,1],['한성백제박물관',432,633,22,1],['88호수',660,245,0,1,'c'],['몽촌해자',292,364,0,1,'c'],['88잔디마당',640,418,0,1,'c'],['세계평화의문',173,458,12,1],['올림픽수영장',712,300,30,2],['벨로드롬',559,544,28,2],['테니스경기장',805,634,22,2],['소마미술관',303,546,14,2],['올림픽기념관',181,335,16,2],['파크텔',229,222,14,2],['몽촌역사관',603,121,12,2],['나홀로나무',415,188,4,2],['장미광장',766,788,0,2,'c'],['성내천',300,112,0,2,'c']];
const ROADS=[['올림픽로',150,228],['위례성대로',356,676],['양재대로',908,700],['강동대로',880,160]];
let K=.57;
const gIc=(n,x,y,u)=>`<rect x="${(x-11*u).toFixed(1)}" y="${(y-11*u).toFixed(1)}" width="${(22*u).toFixed(1)}" height="${(22*u).toFixed(1)}" rx="${(3*u).toFixed(1)}" fill="#FFFFFF" stroke="#D4D4D8" stroke-width="${(.8*u).toFixed(2)}"/><g transform="translate(${(x-8*u).toFixed(1)} ${(y-8*u).toFixed(1)}) scale(${(.6667*u).toFixed(4)})" fill="none" stroke="#0A0A0A" stroke-width="2.625" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</g>`;
const venueState=(p,t)=>{if(!p)return'';if(p.small)return t<p.inA?'':t<p.st?'입장':t<p.end?'공연 중':t<p.outA?'퇴장':'';if(t<p.inA-60)return'';if(t<p.inA)return'관객 도착 시작';if(t<=p.inB)return'입차 몰림';if(t<p.st)return'입장';if(t<p.end)return'공연 중';if(t<p.outA)return'퇴장 시작';if(t<p.outB)return Math.abs(t-p.outPk)<=20?'출차 최대':'출차 몰림';return''};
/* 글자 폭 어림 (지도 단위): 한글 1em, 숫자 .6em, 나머지 .62em */
const twd=(s,f)=>{let w=0;for(const ch of String(s))w+=/[가-힣]/.test(ch)?f*.98:/[0-9]/.test(ch)?f*.6:ch===' '?f*.3:f*.62;return w};
/* 라벨끼리, 라벨과 아이콘이 겹치지 않게: 후보 자리 중 빈 곳에 놓고, 없으면 꼭 필요한 라벨만 가장 덜 겹치는 곳에 */
const drawMap=()=>{const u=1/K,f=13*u,fs=f.toFixed(2),hs=`paint-order:stroke;stroke:#FFFFFF;stroke-width:${(4*u).toFixed(2)}px;stroke-linejoin:round`;
 const occ=[],box=(x0,y0,x1,y1)=>occ.push([x0,y0,x1,y1]),isx=(r,q)=>Math.max(0,Math.min(r[2],q[2])-Math.max(r[0],q[0]))*Math.max(0,Math.min(r[3],q[3])-Math.max(r[1],q[1]));
 /* 화면 밖으로 나가는 부분은 겹침보다 무겁게 셈 */
 const VW=[vb.x+4*u,vb.y+4*u,vb.x+vb.w-4*u,vb.y+vb.h-4*u],ov=r=>occ.reduce((a,q)=>a+isx(r,q),0)+10*((r[2]-r[0])*(r[3]-r[1])-isx(r,VW));
 {const sr=svg.getBoundingClientRect();if(sr.width)for(const c of [$('.mapctl'),$('.ptabs')]){if(!c||!c.offsetWidth)continue;const q=c.getBoundingClientRect(),X=px=>vb.x+(px-sr.left)*u,Y=py=>vb.y+(py-sr.top)*u;box(X(q.left)-4*u,Y(q.top)-4*u,X(q.right)+4*u,Y(q.bottom)+4*u)}}
 const tx=(x,y,str,o={})=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.f?o.f.toFixed(2):fs}" text-anchor="${o.a||'middle'}"${o.w?' font-weight="600"':''} fill="${o.c||'#0A0A0A'}" style="${hs}">${str}</text>`;
 const rectOf=(x,y,w,a,ff=f)=>{const x0=a==='start'?x:a==='end'?x-w:x-w/2;return[x0-2*u,y-ff*.82,x0+w+2*u,y+ff*.28]};
 /* lines: [[문자열,{w,c}],...] 두 줄까지. cands: [x,y,anchor] */
 /* 노선 타원: 열차 목록과 같은 모양(번호 크게, '호선' 작게) */
 const p1=n=>12*u+twd(n,12*u)+twd('호선',9.5*u)+u,pw=ps=>ps.reduce((a,n)=>a+p1(n),0)+(ps.length-1)*4*u;
 const lw=([s,o])=>o.p?pw(o.p)+(s?6*u+twd(s,f):0):twd(s,f);
 const pillRow=(x0,y,ps,s)=>{let cx=x0,o='';const cy=y-f*.35;for(const n of ps){const w=p1(n);o+=`<rect x="${cx.toFixed(1)}" y="${(cy-9*u).toFixed(1)}" width="${w.toFixed(1)}" height="${(18*u).toFixed(1)}" rx="${(9*u).toFixed(1)}" fill="${LC[n]||'#0A0A0A'}" stroke="#FFFFFF" stroke-width="${(1.5*u).toFixed(2)}"/><text x="${(cx+6*u).toFixed(1)}" y="${(cy+4.3*u).toFixed(1)}" font-size="${(12*u).toFixed(2)}" font-weight="600" fill="${LT[n]||'#FFFFFF'}">${n}<tspan font-size="${(9.5*u).toFixed(2)}" dx="${u.toFixed(2)}">호선</tspan></text>`;cx+=w+4*u}
  if(s)o+=tx(cx+2*u,y,s,{a:'start',c:'#6B6B74'});return o};
 const place=(lines,cands,must)=>{const ww=Math.max(...lines.map(lw)),pp=lines.some(([,o])=>o.p)?2*u:0,hh=(lines.length-1)*f*1.2+pp;let best=null,bo=Infinity;
  for(const[x,y0,a,up]of cands){const y=up?y0-hh:y0,r=rectOf(x,y,ww,a);r[3]+=hh;const o=ov(r);if(o===0){best=[x,y,a,r];bo=0;break}if(o<bo){bo=o;best=[x,y,a,r]}}
  if(!best||(bo>0&&!must))return'';const[x,y,a,r]=best;occ.push(r);return lines.map(([s,o],i)=>{const yy=y+i*f*1.2;if(!o.p)return tx(x,yy,s,{a,...o});const w=lw([s,o]);return pillRow(a==='start'?x:a==='end'?x-w:x-w/2,yy+pp,o.p,s)}).join('')};
 /* 넷째 값 1 = 위쪽 자리: 두 줄 라벨은 줄 수만큼 위로 올려서 아이콘을 덮지 않게 */
 const around=(x,y,d)=>[[x+d+5*u,y+f*.35,'start'],[x-d-5*u,y+f*.35,'end'],[x,y-d-5*u,'middle',1],[x,y+d+f+2*u,'middle'],[x+d*.7+4*u,y-d*.7-3*u,'start',1],[x-d*.7-4*u,y-d*.7-3*u,'end',1],[x+d*.7+4*u,y+d*.7+f,'start'],[x-d*.7-4*u,y+d*.7+f,'end']];
 const sh=showAt(T),p=sh?pred(sh):null,row=refAt(TREF,T);let g='',lab='';
 /* 1. 그림 먼저: 공연장 원, 출입문 점·출차 원, 주차·역 아이콘. 자리도 미리 차지 */
 const live=(s,q=pred(s))=>T>=q.inA-60&&T<q.outB,ON=[...(sh?[sh]:[]),...viewShows.filter(s=>s!==sh&&live(s))].filter((s,i,a)=>VEN[s.venue]&&a.findIndex(x=>x.venue===s.venue)===i),onV=new Set(ON.map(s=>s.venue)),VS=[];
 for(const s of ON){const[vx,vy,vr]=VEN[s.venue];if(VS.some(v=>v[0]===vx&&v[1]===vy)){VS.push([vx,vy,vr,s]);continue}VS.push([vx,vy,vr,s]);
  g+=`<circle cx="${vx}" cy="${vy}" r="${vr}" fill="${live(s)?'#0A0A0A':'#FFFFFF'}" stroke="#0A0A0A" stroke-width="${(1.5*u).toFixed(2)}"/>`;box(vx-vr,vy-vr,vx+vr,vy+vr)}
 const GB=[];for(const[n,x,y,k]of GATES){g+=`<circle cx="${x}" cy="${y}" r="${(3*u).toFixed(1)}" fill="#0A0A0A"/>`;box(x-4*u,y-4*u,x+4*u,y+4*u);
  if(k){const v=row[k],r=Math.min(1,v/(GQ[n]?GQ[n][2]:124)),c=gateC(n,v),rr=(7+r*17)*u;GB.push([n,x,y,rr,v]);
   g+=`<circle class="gp" style="animation-delay:-${((Date.now()%1600)/1000).toFixed(2)}s" cx="${x}" cy="${y}" r="${rr.toFixed(1)}" fill="${c}" fill-opacity=".3"/>`}}
 for(const[x,y]of LOTS){g+=gIc('square-parking',x,y,u*.85);box(x-10*u,y-10*u,x+10*u,y+10*u)}
 for(const[n,ls,ss,x,y]of STN){g+=gIc('train-front',x,y,u);box(x-12*u,y-12*u,x+12*u,y+12*u)}
 /* 2. 꼭 보여야 하는 라벨: 지금 공연, 출차 수가 있는 문, 역 */
 /* 좁은 화면(폰)에서 여러 공연장이 함께 열리면, 가장 큰 공연만 공연장 이름까지 쓰고 나머지는 '18:00 CRUSH'처럼 짧게 */
 const slim=VS.length>1&&svg.clientWidth<560;
 const vlab=(k,[vx,vy,vr,s])=>{const st=venueState(pred(s),T),L=slim&&k?[[`${s.t} ${esc(s.short)}`,{w:1}]]:[[`${esc(s.venue)} · ${s.t} ${esc(s.short)}`,{w:1}]];if(st&&!(slim&&k))L.push([st,{}]);lab+=place(L,around(vx,vy,vr),true)};if(VS.length)vlab(0,VS[0]);
 for(const[n,x,y,rr,v]of GB)lab+=place([[`${n} ${Math.round(v)}대`,{w:1}]],around(x,y,Math.max(rr*.55,6*u)),true);
 for(const[n,ls,ss,x,y]of STN)lab+=place(K>=.6?[[n,{w:1}],[ss,{p:ls}]]:[[n,{w:1}]],around(x,y,12*u),true);
 VS.slice(1).forEach((v,k)=>vlab(k+1,v));
 /* 3. 시설: 확대할수록 더. 자리가 없으면 생략 */
 const tierOK=t=>t===0||(t===1&&K>=.3)||(t===2&&K>=.55);
 for(const[n,x,y,d,t,pos]of PL){if(!tierOK(t)||onV.has(n))continue;const c=t===0?'#0A0A0A':'#52525B';
  lab+=place([[n,{c,w:t===0}]],pos==='c'?[[x,y+f*.35,'middle'],[x,y-f*.6,'middle'],[x,y+f*1.3,'middle']]:around(x,y,d),false)}
 if(K>=.33)for(const[n,x,y,k]of GATES)if(!k)lab+=place([[n,{c:'#6B6B74'}]],around(x,y,4*u),false);
 if(K>=.45)for(const[n,x,y]of ROADS)lab+=place([[n,{c:'#A1A1AA'}]],[[x,y,'middle']],false);
 /* 교통약자 모드: 올림픽공원역 3번 출구 엘리베이터에서 공연장까지 계단 없는 길(방문 계획 지도와 같은 점선). 공연이 있으면 그 공연장, 없으면 KSPO DOME */
 let ap='';if(P.acc&&typeof STEPFREE!=='undefined'&&STEPFREE){const R=STEPFREE.routes,vs=[...new Set((sh?[sh]:viewShows).map(s=>s.venue))].filter(v=>R[v]&&R[v]['올림픽공원역']);
  for(const v of(vs.length?vs:['KSPO DOME'])){const r=R[v]['올림픽공원역'];ap+=`<path d="M${r.pts.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' L')}" fill="none" stroke="#0A0A0A" stroke-width="${(3*u).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 ${(8*u).toFixed(2)}"/>`;
   const m=r.pts[Math.floor(r.pts.length/2)];lab+=place([[`계단 없는 길 ${accMin(r.m)}분`,{c:'#52525B'}]],around(m[0],m[1],4*u),false)}
  const e=elvOut('올림픽공원','5호선'),s0=STN.find(s=>s[0]==='올림픽공원역');if(s0)lab+=place([[e&&e.broken?'3번 출구 엘리베이터 보수 중':'3번 출구 엘리베이터',{w:1,c:e&&e.broken?'#B91C1C':'#0A0A0A'}]],around(s0[3],s0[4],12*u),true)}
 dyn.innerHTML=ap+g+lab};
const BB={x:30,y:8,w:950,h:830};let vb={x:0,y:0,w:1000,h:860};
const setVB=()=>{svg.setAttribute('viewBox',`${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`);{const zi=$('#zin'),zo=$('#zout');if(zi)zi.disabled=vb.w<=260.5;if(zo)zo.disabled=vb.w>=2599.5}const r=svg.getBoundingClientRect(),k=r.width?Math.min(r.width/vb.w,r.height/vb.h):0;if(k&&Math.abs(k-K)>.002){K=k;drawMap()}};
const fit=()=>{const m=$('#map'),W=m.clientWidth,H=m.clientHeight;if(!W||!H)return;const pad=12,pt=$('.ptabs'),mr=m.getBoundingClientRect(),top=pt&&pt.offsetWidth?Math.max(0,Math.round(pt.getBoundingClientRect().bottom-mr.top)-pad+4):0,cq=$('.mapctl')?.getBoundingClientRect(),low=!!cq&&cq.top-mr.top>H/2,fw=W-pad*2-(low?0:52),fh=H-pad*2-top-(low?52:0);const s=Math.min(fw/BB.w,fh/BB.h);vb.w=W/s;vb.h=H/s;vb.x=BB.x-pad/s-(fw/s-BB.w)/2;vb.y=BB.y-(pad+top)/s-(fh/s-BB.h)/2;setVB()};
const zoom=f=>{const m=$('#map'),ar=(m.clientHeight/m.clientWidth)||.72,cx=vb.x+vb.w/2,cy=vb.y+vb.h/2;vb.w=Math.max(260,Math.min(2600,vb.w*f));vb.h=vb.w*ar;vb.x=cx-vb.w/2;vb.y=cy-vb.h/2;setVB()};
$('#zin').onclick=()=>zoom(.8);$('#zout').onclick=()=>zoom(1.25);$('#zre').onclick=fit;
new ResizeObserver(fit).observe($('#map'));
{const m=$('#map');let d=null;m.addEventListener('pointerdown',e=>{if(e.button!==0)return;d={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y};m.classList.add('drag');m.setPointerCapture(e.pointerId)});
 m.addEventListener('pointermove',e=>{if(!d)return;const r=svg.getBoundingClientRect(),s=Math.max(vb.w/r.width,vb.h/r.height);vb.x=d.vx-(e.clientX-d.x)*s;vb.y=d.vy-(e.clientY-d.y)*s;setVB()});
 const up=()=>{d=null;m.classList.remove('drag')};m.addEventListener('pointerup',up);m.addEventListener('pointercancel',up)}

/* 지표 */
const NONE={pending:['불러오는 중','서울시 데이터를 기다려요'],fail:['알 수 없어요','서울시 데이터를 불러오지 못했어요'],preview:['예보 전','서울시 예보는 12시간 후까지만 나와요']};
const drawMetrics=()=>{const pp=people(T),row=refAt(TREF,T),sh=showAt(T),p=sh?pred(sh):null,st=venueState(p,T);
 const gs=[['북2문',row[3]],['동2문',row[4]],['남2문',row[5]],['서2문',row[6]]];
 const lbl1=VIEW!==TODAY?`${mdLabel(VIEW)} 미리 보기`:Math.abs(T-nowC())<10?'지금':T<nowC()?'지난 시각':'앞으로';
 let ppl,cong;if(!pp.none){cong=`<p class="v big ${LVC(pp.lvl)}">${pp.lvl}</p><p class="cap">서울시 ${hmT(pp.at)} ${pp.src}</p>`;ppl=`<p class="v">${num(pp.lo)}~<wbr>${num(pp.hi)}명</p><p class="cap">서울시 발표 범위</p>`}
 else{const M=NONE[pp.none]||(pp.none==='before'?['기록 없음',`서울시 실측은 ${hm(pp.at)}부터 있어요`]:['예보 없음',CITY.fcst.length?`서울시 예보는 ${hmT(pp.at)}까지예요`:'서울시가 예보를 내지 않았어요']);cong=`<p class="v big" style="color:var(--ink-2)">${M[0]}</p><p class="cap">${M[1]}</p>`;ppl=`<p class="v">-</p><p class="cap">서울시 값이 없어요</p>`}
 $('#metrics').innerHTML=`<div class="mt wide"><p class="lbl">출구별 출차 (대/10분, 예상) · ${VIEW!==TODAY?mdLabel(VIEW)+' ':''}${hmT(T)}${st?' · '+esc(st):''}</p><div class="gts">${gs.map(([n,v])=>`<div><span>${n}</span><span class="bar"><i style="width:${Math.min(1,v/(GQ[n]?GQ[n][2]:124))*100}%;background:${gateC(n,v)==='#A1A1AA'?'':gateC(n,v)}"></i><b></b></span><span>${Math.round(v)}</span></div>`).join('')}</div></div>`};
const sayT=()=>{const pp=people(T),sh=showAt(T),st=venueState(sh?pred(sh):null,T),row=refAt(TREF,T),AH=VIEW===TODAY?null:aheadOf(VIEW),AT=VIEW===TODAY&&pp.none==='after'?aheadOf(TODAY):null,nw=nowC(),CT=VIEW===TODAY?carToday(nw):null,PN=VIEW===TODAY&&T<=nw?PT.filter(r=>r[0]<=T).pop():null,ix=Math.max(0,Math.min(126,Math.round((T-X0)/10)));
 $('#srT').textContent=`${VIEW!==TODAY?mdLabel(VIEW)+' ':''}${hmT(T)}. `+(st?`${sh.venue} ${st}. `:'')+(AH?`공원 안 ${['여유','보통','약간 혼잡','혼잡'][AHD.lv(AH.ppl[ix])]} 예상. `:AT?`공원 안 ${['여유','보통','약간 혼잡','혼잡'][AHD.lv(AT.ppl[ix])]} 예상. `:pp.none?'':`공원 안 ${num(pp.lo)}에서 ${num(pp.hi)}명, ${pp.lvl}. `)+`주차장 안 차량 약 ${num(AH?AH.car[ix]:PN?PN[1]:CT?CT(T):row[1])}대${PN?'':' 예상'}.`};

/* 시간 막대 */
const tr=$('#tr'),X0=300,X1=1560,pct=m=>(m-X0)/(X1-X0)*100;
const segs=list=>{const out=[];for(const s of list){const l=out[out.length-1];if(l&&l[2]===s[2])l[1]=s[1];else out.push([...s])}return out.map(([a,b,bg])=>`<span style="width:${(b-a)/(X1-X0)*100}%;background:${bg}"></span>`).join('')};
let PKB=[];
const SW=(bg,t)=>`<span><i style="background:${bg}"></i>${t}</span>`;
const MAPLEG='<span>지도 © OpenStreetMap 기여자</span>';
const renderView=reset=>{
 /* 미리 보기 고르기: 오늘 + 이번 주(일요일까지) 공연 날 모두. 이번 주에 없으면 다음 공연 날 하나 */
 const sw=$('#vsw'),wkE=(()=>{const x=new Date(TODAY+'T12:00:00+09:00'),w=x.getUTCDay();x.setUTCDate(x.getUTCDate()+(w?7-w:0));return x.toISOString().slice(0,10)})(),
  PD=[...new Set(SHOWS.filter(s=>s.d>TODAY&&s.d<=wkE).map(s=>s.d))];if(!PD.length&&NEXTD)PD.push(NEXTD);if(VIEW!==TODAY&&!PD.includes(VIEW))PD.push(VIEW);PD.sort();
 const wdS=d=>'일월화수목금토'[new Date(d+'T12:00:00+09:00').getUTCDay()];
 if(PD.length){sw.hidden=false;sw.innerHTML=[[TODAY,'오늘'],...PD.map(d=>[d,PD.length>1?`${mdLabel(d)} (${wdS(d)})`:`${mdLabel(d)} ${SHOWS.some(s=>s.d===d)?'공연 날 ':''}미리 보기`])].map(([d,t])=>`<button type="button" data-v="${d}" aria-pressed="${VIEW===d}"${d!==TODAY&&PD.length>1?` aria-label="${mdLabel(d)} ${wdS(d)}요일 공연 날 미리 보기"`:''}>${t}</button>`).join('')}else sw.hidden=true;
 const st=$('#strip'),AH=VIEW===TODAY?null:aheadOf(VIEW);
 if(VIEW===TODAY){
  /* 1시간 = 1칸. 칸 색 = 그 1시간 안 서울시 값 중 가장 높은 단계 */
  const cells=[],own=[];const AT=STATE==='live'?aheadOf(TODAY):null;for(let h=X0;h<X1;h+=60){let v=-1,aft=false;for(let t=h+5;t<h+60;t+=10){const pp=people(t);if(!pp.none)v=Math.max(v,LVN[pp.lvl]);else if(pp.none==='after')aft=true}
   /* 서울시 예보(12시간 앞까지)가 아직 안 나온 뒤쪽 칸은 하루 전 예상(src/ahead.js)으로 채우고, 예보가 나오면 바꿔요 */
   if(v<0&&aft&&AT){let m=0;for(let t=h+10;t<h+60;t+=10)m=Math.max(m,AT.ppl[(t-X0)/10]);own.push(cells.length);cells.push(AHD.lv(m))}else cells.push(v)}
  const LVK=['여유','보통','약간 혼잡','혼잡'];
  st.className='strip cells';st.innerHTML=cells.map((v,k)=>`<span${v<0?' class="na"':own.includes(k)?` class="pd p${v}"`:` style="background:${LVG[LVK[v]]}"`} title="${hmT(X0+k*60)}–${hm(X0+k*60+60)} ${v<0?'자료 없음':LVK[v]+(own.includes(k)?' (예상)':'')}"></span>`).join('');
  const used=new Set(cells);
  /* 만차 괄호 (주차 2,200대의 90% 이상 = 주차장 칸의 '만차'와 같은 기준)
     실선 = 실측(오늘 5분 기록), 점선·오른쪽 열림 = 예상(carToday) */
  const nw=nowC(),TH=2200*.9,act=PT.filter(r=>r[0]<=nw).concat(PARK?[[nw,PARK.sum]]:[]).sort((a,b)=>a[0]-b[0]),IV=[];let cur=null;
  for(const[m,v]of act)if(v>=TH){if(cur&&m-cur[1]<=20)cur[1]=m;else{cur=[m,m];IV.push(cur)}}
  const CT=carToday(nw);let PI=null;if(CT){let a=PARK.sum>=TH?nw:null,b=a;for(let t=Math.ceil(nw/10)*10;t<X1;t+=10){if(CT(t+10)>=TH){if(a==null)a=t+10;b=t+10}else if(a!=null)break}if(a!=null&&b>a)PI=[a,b]}
  /* 주차 칸: 2,200대 대비 < 50% 여유 · ≥ 50% 보통 · ≥ 70% 약간 혼잡 · ≥ 90% 만차(빨강). 지난 시간 = 실측 최고, 이후 = 예상(점선) */
  const PS=v=>{const r=v/2200;return r>=.9?3:r>=.7?2:r>=.5?1:0},pr={};
  if(CT)for(let t=Math.ceil(nw/10)*10;t<X1;t+=10)pr[t+10]=CT(t+10);
  const PC=[];for(let h=X0;h<X1;h+=60){const a=act.filter(r=>r[0]>=h&&r[0]<h+60);if(a.length){PC.push([PS(Math.max(...a.map(r=>r[1]))),0]);continue}const q=Object.keys(pr).map(Number).filter(t=>t>h&&t<=h+60);PC.push(q.length?[PS(Math.max(...q.map(t=>pr[t]))),1]:[-1,0])}
  const PNM=['여유','보통','약간 혼잡','만차'];
  $('#strip2').innerHTML=PC.map(([v,e],k)=>`<span class="${v<0?'na':e?'pd p'+v:'p'+v}" title="${hmT(X0+k*60)}–${hm(X0+k*60+60)} 주차 ${v<0?'자료 없음':PNM[v]+(e?' (예상)':'')}"></span>`).join('');
  if(PC.some(([v])=>v<0))used.add(-1);
  PKB=IV.filter(([a,b])=>b-a>=10).map(([a,b])=>[a,b,0,`만차 ${hm(a)}–${hm(b)}`]).concat(PI?[[PI[0],PI[1],1,`만차 예상 ${PI[0]<=nw+5?'~':hm(PI[0])+'–'}${hmX(PI[1])}`]]:[]);paintMood();
  $('#sleg').innerHTML=`<span class="lh">인원 및 주차</span>`+SW(LVG['여유'],'여유')+SW(LVG['보통'],'보통')+SW(LVG['약간 혼잡'],'약간 혼잡')+SW(LVG['혼잡'],'혼잡·만차')+(used.has(-1)?'<span><i class="na"></i>자료 없음</span>':'')+'<span><i class="pd"></i>예상</span><span>'+(STATE==='live'?'사람 수: 지금까지 서울시 실측 · 이후는 서울시 예보'+(own.length?` · 그 뒤는 ${domeOn(TODAY)?'최근 공연 날':'지난'} 기록으로 예상`:''):'사람 수: 서울시 자료를 받지 못해 비어 있어요')+'</span>';
  $('#mapleg').innerHTML=MAPLEG}
 else{/* 미리 보기도 오늘과 같은 모양: 1시간 = 1칸, 인원·주차 두 줄, 모두 예상이라 점선 칸.
     인원과 주차 모두 src/ahead.js로 예상(1시간 안 가장 높은 단계). 돔 공연이 하루 두 번인 날만 인원은 자료 없음, 주차는 2025 공연 날 기록 */
  st.className='strip cells';const hi=(a,k)=>{let m=0;for(let t=10;t<60;t+=10)m=Math.max(m,a[k*6+t/10]);return m};
  st.innerHTML=Array.from({length:(X1-X0)/60},(_,k)=>{if(AH){const v=AHD.lv(hi(AH.ppl,k));return`<span class="pd p${v}" title="${hmT(X0+k*60)}–${hm(X0+k*60+60)} ${['여유','보통','약간 혼잡','혼잡'][v]} (예상)"></span>`}return`<span class="na" title="${hmT(X0+k*60)}–${hm(X0+k*60+60)} 자료 없음"></span>`}).join('');
  const occ=t=>AH?AH.car[Math.min(AH.car.length-1,Math.round((t-X0)/10))]:refAt(TREF,t)[1],PS=v=>{const r=v/2200;return r>=.9?3:r>=.7?2:r>=.5?1:0},PNM=['여유','보통','약간 혼잡','만차'];
  const PC=[];for(let h=X0;h<X1;h+=60){let mx=0;for(let t=h+5;t<h+60;t+=10)mx=Math.max(mx,occ(t));PC.push(PS(mx))}
  $('#strip2').innerHTML=PC.map((v,k)=>`<span class="pd p${v}" title="${hmT(X0+k*60)}–${hm(X0+k*60+60)} 주차 ${PNM[v]} (예상)"></span>`).join('');
  /* 만차 예상 괄호(2,200대의 90% 이상) */
  const IV=[];let cur=null;for(let t=X0;t<X1;t+=10){if(occ(t)>=2200*.9){if(cur&&t-cur[1]<=10)cur[1]=t+10;else{cur=[t,t+10];IV.push(cur)}}}
  PKB=IV.filter(([a,b])=>b-a>=20).map(([a,b])=>[a,b,1,`만차 예상 ${hm(a)}–${hmX(b)}`]);
  $('#sleg').innerHTML=`<span class="lh">인원 및 주차</span>`+SW(LVG['여유'],'여유')+SW(LVG['보통'],'보통')+SW(LVG['약간 혼잡'],'약간 혼잡')+SW(LVG['혼잡'],'혼잡·만차')+(AH?`<span><i class="pd"></i>예상</span><span>사람 수·주차: ${domeOn(VIEW)?'최근 공연 날':'지난'} 기록으로 예상</span>`:'<span><i class="na"></i>자료 없음</span><span><i class="pd"></i>예상</span><span>사람 수: 서울시 예보는 오늘 것만 있어요 · 주차: 2025 같은 종류 공연 날 기록</span>');
  $('#mapleg').innerHTML=MAPLEG}
 /* 공연 괄호: 이름 + 시작–끝. 끝 미정이면 오른쪽을 열어 둬요 */
 $('#shows').innerHTML=viewShows.map(s=>{const p=pred(s),b=Math.min(X1,p.end);return`<div class="sb${s.run?'':' open'}" style="left:${pct(p.st)}%;width:${pct(b)-pct(p.st)}%"><b>${esc(s.short||s.name)} ${s.t}${s.run?'–'+hmX(p.end):'~'}</b></div>`}).join('');
 $('#pk').innerHTML=PKB.map(([a,b,e,t])=>`<div class="pb${e?' open':''}" style="left:${pct(Math.max(X0,a))}%;width:${Math.max(.4,pct(Math.min(X1,b))-pct(Math.max(X0,a)))}%"><b>${t}</b></div>`).join('');
 placeShows();placePk();
 drawNow();
 $('#ticks').innerHTML=[360,540,720,900,1080,1260,1440].map(m=>`<span style="left:${pct(m)}%">${m===1440?'24시':m/60+'시'}</span>`).join('');
 tr.setAttribute('aria-label',VIEW===TODAY?'오늘 지도와 지표의 시각':`${mdLabel(VIEW)} 지도와 지표의 시각`);
 if(reset||!userT)T=VIEW===TODAY?nowC():viewShows.length?pred(mainShow(viewShows)).inPk:900;setT(T)};
/* 괄호 이름이 겹치면 한 줄 위로, 오른쪽 끝을 넘으면 안으로 당겨요 */
const placeShows=()=>{const box=$('#shows'),W=box.clientWidth,rows=[];let top=0;
 for(const sb of box.querySelectorAll('.sb')){const b=sb.querySelector('b');b.style.transform='';const x0=sb.offsetLeft,bw=b.offsetWidth,dx=Math.max(0,x0+bw-W);if(dx)b.style.transform=`translateX(${-dx}px)`;
  const a=x0-dx,z=Math.max(x0+bw-dx,x0+sb.offsetWidth);let r=0;while(rows[r]&&rows[r].some(([p,q])=>a<q+12&&z>p-12))r++;(rows[r]=rows[r]||[]).push([a,z]);sb.style.bottom=r*24+'px';top=Math.max(top,r)}
 box.style.height=(24+top*24)+'px'};
new ResizeObserver(()=>placeShows()).observe($('#shows'));
/* 만차 괄호: 막대 아래. 이름이 겹치면 한 줄 아래로. 막대·만차 줄 높이에 맞춰 시각 막대 길이도 바꿔요 */
const placePk=()=>{const box=$('#pk'),W=box.clientWidth,rows=[];let n=0;
 for(const sb of box.querySelectorAll('.pb')){const b=sb.querySelector('b');b.style.transform='';const x0=sb.offsetLeft,bw=b.offsetWidth,dx=Math.max(0,x0+bw-W);if(dx)b.style.transform=`translateX(${-dx}px)`;
  const a=x0-dx,z=Math.max(x0+bw-dx,x0+sb.offsetWidth);let r=0;while(rows[r]&&rows[r].some(([p,q])=>a<q+12&&z>p-12))r++;(rows[r]=rows[r]||[]).push([a,z]);sb.style.top=r*24+'px';n=Math.max(n,r+1)}
 const two=true,base=two?38:14,h=n?base+6+n*24:base,trk=$('.track');trk.style.height=h+'px';box.style.top=(base+6)+'px';$('#nowmk').style.height=(base+6)+'px';tr.style.setProperty('--th',(h+6)+'px');tr.style.setProperty('--tl',(base+6)+'px');/* 줄 이름(인원·주차)은 오늘과 미리 보기 모두 같아요 */$('.rl').style.visibility=''};
new ResizeObserver(()=>placePk()).observe($('#pk'));
const drawNow=()=>{const nm=$('#nowmk'),n=nowC();nm.hidden=VIEW!==TODAY||n<X0||n>X1;nm.style.left=pct(Math.min(X1,Math.max(X0,n)))+'%'};
/* 막대 아래 시각: 지금이면 '지금 15:40', 옮겼으면 그 시각 */
const drawTlab=()=>{const box=$('#tlab'),sp=box.firstElementChild,n=nowC(),at=VIEW===TODAY&&Math.abs(T-n)<10;sp.textContent=at?`지금 ${hm(n)}`:VIEW===TODAY&&n<X0&&T===X0?`${hm(T)} (지금 ${hm(n)})`:`${VIEW!==TODAY?mdLabel(VIEW)+' ':''}${hmT(T)}`;$('#nowmk').classList.toggle('dim',!at);sp.style.left=pct(T)+'%';sp.style.transform='translateX(-50%)';const W=box.clientWidth,x=box.clientWidth*pct(T)/100,w=sp.offsetWidth,dx=x-w/2<0?w/2-x:x+w/2>W?W-x-w/2:0;if(dx)sp.style.transform=`translateX(calc(-50% + ${dx}px))`};
new ResizeObserver(()=>drawTlab()).observe($('#tlab'));
const setT=t=>{T=Math.max(X0,Math.min(X1,Math.round(+t/10)*10));tr.value=T;tr.setAttribute('aria-valuetext',`${VIEW!==TODAY?mdLabel(VIEW)+' ':''}${hmT(T)}`);const tn=$('#tnow'),nw=nowC();if(tn)tn.hidden=!(VIEW===TODAY&&nw>=X0&&nw<=X1&&Math.abs(T-nw)>=10);drawTlab();drawMap();drawMetrics()};
$('#tnow').onclick=()=>{if(timer)stop();userT=false;setT(nowC());sayT()};
tr.addEventListener('input',()=>{userT=true;setT(tr.value)});tr.addEventListener('change',sayT);
$('#vsw').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;setView(b.dataset.v);userT=false;renderView(true);const f=$(`#vsw [data-v="${VIEW}"]`);f&&f.focus();sayT()});
let timer=null;const playIcon=n=>{$('#play').innerHTML=ic(n)+(n==='play'?'하루 재생':'멈춤')};
const stop=()=>{clearInterval(timer);timer=null;playIcon('play');sayT()};
$('#play').onclick=()=>{if(timer)return stop();userT=true;if(T>=X1)setT(X0);playIcon('pause');timer=setInterval(()=>{if(T>=X1)return stop();setT(T+10)},110)};

/* 공연 목록 */
const A0=13*60,A1=25*60,pc=m=>Math.max(0,Math.min(100,(m-A0)/(A1-A0)*100));
const axis=`<div class="tlax" aria-hidden="true">${[15,18,21,24].map(h=>`<span style="left:${pc(h*60)}%">${h}시</span>`).join('')}</div>`;

__TRAVEL__
window.OLLI18N_STNS=new Set(ROUTE.st.map(x=>x[0]));keepNames();
{const f0=TR.find;TR.find=q=>{const r=f0(q);if(r.length||!window.OLLI18N||!/[A-Za-z\u3040-\u30ff\u4e00-\u9fff]/.test(q))return r;return[...new Set(OLLI18N.stnKo(q).flatMap(k=>f0(k)))]}}
const stnTxt=i=>{const s=TR.name(i)+'역';return window.OLLI18N?OLLI18N.t(s):s};
const DEST={'KSPO DOME':[37.5192,127.1272],'올림픽홀':[37.5147,127.1276],'티켓링크 라이브 아레나':[37.5173,127.1264],'우리금융아트홀':[37.516774, 127.125105],'뮤즈라이브':[37.5147,127.1276],'88잔디마당':[37.51897, 127.125002],'park':[37.5185,127.1220]};
/* 노선 표시: 노선색 타원 안에 번호는 크게, '호선'은 작게 (서울시 공식 노선색) */
const lnPill=n=>`<i class="lp" data-l="${n}"><b>${n}</b><small>호선</small></i>`;
/* 노선 이름(가운뎃점 뺀 이름) → 색 키와 짧은 이름(알약 글자). 색은 head.html의 .lp[data-l] */
const LNK={'공항철도':['ar','공항철도'],'경의중앙선':['gj','경의중앙'],'경춘선':['gc','경춘'],'수인분당선':['su','수인분당'],'신분당선':['sb','신분당'],'경강선':['gg','경강'],'서해선':['sh','서해'],'GTX-A':['gtxa','GTX-A'],'인천 1호선':['i1','인천1'],'인천 2호선':['i2','인천2'],'우이신설선':['ui','우이신설'],'신림선':['sl','신림'],'김포골드라인':['gim','김포골드'],'용인경전철':['yi','용인'],'의정부경전철':['uj','의정부'],'인천공항 자기부상철도':['mg','자기부상']};
const lineP=l=>{const m=/^(\d)호선$/.exec(l);if(m)return lnPill(+m[1]);const k=LNK[l];return`<i class="lp"${k?` data-l="${k[0]}"`:''}>${esc(k?k[1]:l.replace(/선$/,''))}</i>`};
const MODE={pt:['지하철','train-front'],car:['자동차','car'],bike:['따릉이','bike'],walk:['도보','footprints'],taxi:['장애인콜택시','acc']};
const OPS=ROUTE.st.findIndex(s=>s[0]==='올림픽공원');
const jong=w=>{const c=w.charCodeAt(w.length-1)-0xAC00;return c>=0&&c<=11171?c%28:0};const iga=w=>w+(jong(w)?'이':'가');const ro=w=>{const j=jong(w);return w+(j&&j!==8?'으로':'로')};
const isHol=d=>d==='none'?false:[0,6].includes(new Date(d+'T12:00:00+09:00').getDay());
const r5=m=>Math.floor(m/5)*5;
const dur=m=>m>=60?`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`:`${m}분`;

/* 플래너 */
let pickOrg=()=>{};
/* 교통약자 모드 길: analysis/access/stepfree.py가 만든 '계단 없는 길'(OSM 계단 5곳 둘레를 피함). 걷는 속도는 서울시·경찰청이 노인·어린이 보호구역 보행신호에 쓰는 0.7m/s */
const SFV=()=>P.acc&&P.what==='show'&&typeof STEPFREE!=='undefined'&&STEPFREE?STEPFREE.routes[SHOWS[P.show].venue==='뮤즈라이브'?'올림픽홀':SHOWS[P.show].venue]||null:null; /* 뮤즈라이브는 올림픽홀 건물 */
/* 역에서 공연장까지 계단 없는 길: 우리 길(stepfree.json)이 있으면 그것, 없는 공연장(우리금융아트홀·88잔디마당)은 카카오 '편안한 길'을 그때그때 받아 계단·육교 안내가 없을 때만 써요.
   엘리베이터가 있는 출구(올림픽공원역 3번, 몽촌토성역 4번)에서만 */
const sfRoute=stn=>{const R=SFV();if(R)return R[stn]||null;if(!P.acc||P.what!=='show')return null;const f={'올림픽공원역':'opk3','몽촌토성역':'mct4'}[stn],t=KWT[SHOWS[P.show].venue];if(!f||!t)return null;const key=`${f}|${t}|accessible`,c=KWC[key];if(!c)kwLoad(key);return c&&c.st==='ok'&&!c.stairs&&c.m?{m:c.m,pts:c.pts}:null};
/* 가장 빠른 길에 계단이 있는 곳(카카오맵 도보 경로 안내, 2026-12-23 확인) */
const STAIR={'우리금융아트홀':['올림픽공원역']};
const stairNote=(v,stn,sw)=>P.acc&&(STAIR[v]||[]).includes(stn)?`<em class="pnote">${sw?'빠른 길에는 계단이 있어서 계단 없는 길로 안내해요':'가는 길에 계단이 있어요'}</em>`:'';
const accMin=m=>Math.max(1,Math.round(m/(STEPFREE.speed_mps||.7)/60));
/* 서울시설공단 장애인콜택시 요금: 5km까지 1,500원, 5~10km 1km마다 280원, 10km 넘으면 1km마다 70원, 시간·지역 할증 없음, 100원 아래 버림 */
const fareOf=km=>Math.floor((1500+280*Math.max(0,Math.min(km,10)-5)+70*Math.max(0,km-10))/100)*100;
const ACC_IC='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1"/><path d="m5 8 3-3 5.5 3-2.36 3.5"/><path d="M4.24 14.5a5 5 0 0 0 6.88 6"/><path d="M13.76 17.5a5 5 0 0 0-6.88-6"/></svg>';
const P={day:null,what:'show',show:0,org:null,mode:null,auto:true,acc:false,open:null}; /* auto: 아직 날짜와 할 일을 고르지 않았어요. acc: 교통약자 모드(휠체어·유아차·어르신) */
try{P.acc=localStorage.getItem('olltime.acc')==='1'}catch(e){}
/* 교통약자 모드: 역 엘리베이터(서울교통공사 가동현황, /api/subway?t=elv). 역 이름 → {st:'wait'|'ok'|'fail', list} */
const ELV={};
/* 서버에 닿지 못할 때만 쓰는 값: 2026-11-28 서울교통공사 자료에서 밖(1층)과 이어진 엘리베이터 출입구. 가동 여부는 모름 */
const ELV0={'몽촌토성':[{line:'',out:true,exit:'4',ok:null}]};
/* 서울교통공사 가동현황에는 올림픽공원역 5호선 것만 있어서(밖과 이어진 건 2번 출구, 양재대로 건너 아파트 쪽) 공원 쪽 3번 출구 엘리베이터가 빠져 있어요.
   국토교통부 철도산업정보센터(KRIC) 교통약자 이동경로(카카오맵 '교통약자' 탭, 2026-11-29 확인): 5·9호선 모두 3번 출입구 근처 엘리베이터 → 지하 1층 대합실 → 승강장 엘리베이터.
   그래서 올림픽공원역은 3번 출구로 안내해요. 이 엘리베이터(9호선 EL-2, 승강기번호 0129912)는 한국승강기안전공단 운행 상태·고장 신고로만 '보수 중'을 표시해요. */
const ELV_FIX={'올림픽공원':{exits:['3'],broken:false}};
const elvLoad=names=>{const need=names.filter(n=>n&&!ELV[n]);if(!need.length)return;need.forEach(n=>ELV[n]={st:'wait',list:[]});
 getJSON(`/api/subway?t=elv&s=${encodeURIComponent(need.join(','))}`,9000).then(j=>{if(!j||!j.ok)throw 0;need.forEach(n=>ELV[n]={st:'ok',list:(j.list||[]).filter(x=>x.stn===n)})}).catch(()=>need.forEach(n=>ELV[n]={st:'fail',list:ELV0[n]||[]})).finally(()=>{renderPass(false);if(P.acc){drawMap();renderTrain()}})};
/* 그 역에서 밖과 이어진 엘리베이터 출입구. 같은 호선 것이 없으면 역 전체에서(올림픽공원 9호선처럼 출입구를 같이 쓰는 역) */
const elvOut=(name,line)=>{if(ELV_FIX[name]){const e=ELV[name],k=e&&e.st==='ok'&&e.list.find(x=>x.src==='kr'&&ELV_FIX[name].exits.includes(x.exit));return{...ELV_FIX[name],broken:!!(k&&k.ok===false)}}const e=ELV[name];if(!e||e.st==='wait')return null;const o=e.list.filter(x=>x.out&&x.exit),m=o.filter(x=>x.line===line);const L=(m.length?m:o);if(!L.length)return null;
 const by={};for(const x of L)(by[x.exit]=by[x.exit]||[]).push(x);const ex=Object.keys(by).sort((a,b)=>a-b),good=ex.filter(k=>by[k].some(x=>x.ok!==false));return{exits:good.length?good:ex,broken:!good.length,known:L.every(x=>x.ok!==null)}};
/* 한국체육산업개발 올림픽공원 누리집 '주차 안내'(목적지별 주차장, 만남의광장 휠체어 진입로)·'공원이용시설'(안내센터 무료 대여)·자주 묻는 질문, 2026-11-29 확인.
   자주 묻는 질문은 공공데이터포털 '한국체육산업개발주식회사_자주 묻는 질문정보'와 같은 내용이에요. */
const KSPO_ACC={lot:{'KSPO DOME':'P5','티켓링크 라이브 아레나':'P6','올림픽홀':'P2·올림픽홀 지하','우리금융아트홀':'P7','뮤즈라이브':'P2·올림픽홀 지하'},
 ramp:'올림픽공원역 쪽 경사로 → 만남의광장',viaMeet:{'KSPO DOME':1,'티켓링크 라이브 아레나':1}}; /* 만남의광장을 지나 가는 공연장(올림픽홀은 동2문에서 남서쪽으로 가요) */
/* 빠른하차정보(서울교통공사): 내리는 역의 엘리베이터와 가까운 문. 역 이름 → {st, list} */
const DOOR={};
const doorLoad=n=>{if(!n||DOOR[n])return;DOOR[n]={st:'wait',list:[]};getJSON(`/api/subway?t=door&s=${encodeURIComponent(n)}`,9000).then(j=>{if(!j||!j.ok)throw 0;DOOR[n]={st:'ok',list:j.list||[]}}).catch(()=>DOOR[n]={st:'fail',list:[]}).finally(()=>renderPass(false))};
/* 그 노선으로 from에서 와서 n에 내릴 때, 가는 방향 앞쪽 역(급행 포함)에 맞는 문 번호 */
const doorTag=(n,line,from)=>{const D=DOOR[n],a=TR.llOf(n),f=TR.llOf(from);if(!D||D.st!=='ok'||!a||!f)return'';const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),ahead=TR.nbOf(n,line).filter(x=>d([x[1],x[2]],f)>d(a,f)).map(x=>x[0]);
 const L=[...new Set(D.list.filter(x=>(!x.line||x.line.includes(line.replace('호선',''))||line.includes(x.line))&&ahead.includes(x.toward)).map(x=>x.door))];return L.length?`<span class="xp acc">엘리베이터 가까운 문 ${esc(L.slice(0,2).join('·'))}</span>`:''};
/* 그 노선으로 from에서 와서 n에 내릴 때 쓰는 승강장 엘리베이터(가는 방향 쪽)가 모두 보수 중이면 그 방향 이름 */
const platBad=(n,line,from)=>{const e=ELV[n],a=TR.llOf(n),f=TR.llOf(from);if(!e||e.st!=='ok'||!a||!f)return null;const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),ahead=TR.nbOf(n,line).filter(x=>d([x[1],x[2]],f)>d(a,f)).map(x=>x[0]);
 const L=e.list.filter(x=>!x.out&&x.toward&&ahead.includes(x.toward)&&(!x.line||x.line===line));return L.length&&L.every(x=>x.ok===false)?L[0].toward:null};
const elvTag=(name,line)=>{const r=elvOut(name,line);if(!r)return'';const t=`엘리베이터 ${r.exits.join('·')}번 출구`;return r.broken?`<span class="xp bad">${t} 보수 중</span>`:`<span class="xp acc">${t}</span>`};
const planDays=()=>{const fut=[...new Set(SHOWS.filter(s=>s.d>TODAY).map(s=>s.d))];return[TODAY,...fut]};
const dayShort=d=>(SHOWS.find(s=>s.d===d)?.day||dayLabel(d)).replace(/요일$/,'');
const renderQ=()=>{const a=document.activeElement,keep=a&&a.tagName==='SELECT'&&a.closest('#pf')?a.id:null;
 if(P.auto){P.day=TODAY;P.what='show'}else if(!P.day||(P.day!=='none'&&P.day<TODAY))P.day=TODAY;
 const dTxt=d=>d==='none'?'다른 날':(d===TODAY?'오늘 · ':'')+dayShort(d);
 $('#qDay').innerHTML=`${P.auto?'<option value="" selected disabled hidden>선택</option>':''}`+planDays().map(d=>{const n=SHOWS.filter(s=>s.d===d).length;return`<option value="${d}"${!P.auto&&P.day===d?' selected':''}>${esc(dTxt(d))} · ${n?`공연 ${n}`:'공연 없음'}</option>`}).join('')+`<option value="none"${P.day==='none'?' selected':''}>다른 날 · 공연 없음</option>`;
 $('#dayTxt').textContent=P.auto?'선택':dTxt(P.day);$('#dayTxt').classList.toggle('pnone',P.auto);$('#whatTxt').classList.toggle('pnone',P.auto);
 const list=SHOWS.map((s,i)=>({s,i})).filter(o=>o.s.d===P.day);
 if(!list.length)P.what='walk';
 if(P.what==='show'&&!list.some(o=>o.i===P.show))P.show=list[0].i;
 $('#qWhat').innerHTML=`${P.auto?'<option value="" selected disabled hidden>선택</option>':''}`+list.map(o=>`<option value="s${o.i}"${!P.auto&&P.what==='show'&&P.show===o.i?' selected':''}>${esc(o.s.name)} · ${o.s.t}</option>`).join('')+`<option value="walk"${!P.auto&&P.what==='walk'?' selected':''}>산책·운동</option>`;
 $('#whatTxt').textContent=P.auto?'선택':P.what==='show'?SHOWS[P.show].name:'산책·운동';
 if(keep){const el=$('#'+keep);el&&el.focus()}};
$('#pf').addEventListener('change',e=>{const t=e.target;if(t.name!=='day'&&t.name!=='what')return;P.auto=false;if(t.name==='day')P.day=t.value;else if(t.value==='walk')P.what='walk';else{P.what='show';P.show=+t.value.slice(1)}P.mode=null;renderQ();renderPass(true)});
$('#pf').addEventListener('submit',e=>e.preventDefault());
/* 출발역 찾기 */
const toPlan=el=>{if(!el||!matchMedia('(max-width:760px)').matches)return;el.scrollIntoView({block:'start',behavior:smooth()})};
{const inp=$('#org'),box=$('#orgList'),msg=$('#omsg'),DEF='';let hits=[],cur=-1;
 const nq=q=>q.replace(/\(.*?(\)|$)/g,'').replace(/\s/g,'').replace(/역$/,'');
 const close=()=>{box.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');cur=-1};
 const draw=()=>{box.innerHTML=hits.map((i,k)=>`<button type="button" tabindex="-1" role="option" id="og${k}" data-i="${i}" aria-selected="${k===cur}"><span>${esc(TR.name(i))}</span><span class="lps">${TR.linesOf(i).map(lineP).join('')}</span></button>`).join('');box.hidden=!hits.length;inp.setAttribute('aria-expanded',String(!!hits.length));if(cur>=0)inp.setAttribute('aria-activedescendant','og'+cur);else inp.removeAttribute('aria-activedescendant')};
 const pick=pickOrg=i=>{P.org=i;P.mode=null;inp.value=stnTxt(i);msg.classList.remove('err');msg.textContent=`출발: ${TR.name(i)}역`;close();renderPass(true);toPlan($('#pass'))};
 const miss=()=>{msg.classList.add('err');msg.textContent=`'${inp.value.trim()}' 없음`;if(P.org!==null){P.org=null;try{renderPass(false)}catch(e){}}};
 inp.addEventListener('input',()=>{hits=TR.find(inp.value).slice(0,6);cur=-1;draw();msg.classList.remove('err');msg.textContent=DEF;if(!inp.value.trim()&&P.org!==null){P.org=null;renderPass(true)}});
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(cur>=0)return pick(hits[cur]);const h=TR.find(inp.value);if(h.length)pick(h[0]);else if(inp.value.trim())miss();return}
  if(box.hidden)return;if(e.key==='ArrowDown'){cur=Math.min(hits.length-1,cur+1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){cur=Math.max(0,cur-1);draw();e.preventDefault()}else if(e.key==='Escape')close()});
 box.addEventListener('mousedown',e=>e.preventDefault());
 addEventListener('olltime:lang',()=>{if(P.org!==null)inp.value=stnTxt(P.org)});
 box.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)pick(+b.dataset.i)});
 inp.addEventListener('blur',()=>{close();const q=inp.value.trim();if(!q||(P.org!==null&&(inp.value===TR.name(P.org)+'역'||inp.value===stnTxt(P.org))))return;const h=TR.find(q),ex=h.find(i=>TR.name(i).replace(/\s/g,'')===nq(q));if(ex!==undefined)pick(ex);else if(!h.length)miss()})}

/* 교통수단 비교 */
const compare=(dest,hour,hol,show,only)=>{const o=P.org;let t=(only&&TR.transit(o,dest,only))||TR.transit(o,dest),alt=null;
 /* 교통약자 모드: 올림픽공원역에서 내리는 쪽 승강장 엘리베이터가 보수 중이면 몽촌토성역(8호선, 4번 출구 엘리베이터)으로 바꿔 안내해요.
    9호선 승강장과 공원 쪽 3번 출구 엘리베이터는 가동 상태를 받을 곳이 없어 바꾸지 못해요 */
 if(P.acc&&t&&TR.name(t.to)==='올림픽공원'&&t.legs.length){elvLoad(['올림픽공원','몽촌토성']);const ll=t.legs[t.legs.length-1],bad=platBad('올림픽공원',ll.line,ll.from);
  if(bad){const t2=TR.transit(o,dest,['몽촌토성']),mo=elvOut('몽촌토성','8호선');if(t2&&TR.name(t2.to)==='몽촌토성'&&!(mo&&mo.broken)){alt={stn:'올림픽공원',toward:bad};t=t2}}}
 const c=TR.car(o,dest,hour,hol),b=TR.bike(o,dest),w=TR.walk(o,dest);
 /* 교통약자 모드: 올림픽공원역에서 내리면 계단 없는 길·느린 걸음으로 걷는 시간을 바꿔 넣고, 따릉이 자리에 장애인콜택시(운전 시간은 자동차와 같고, 문 앞에서 내려 계단 없는 길로 걸음) */
 const SR=SFV(),sr=t&&sfRoute(TR.name(t.to)+'역'),sfx=sr?accMin(sr.m)-t.walk:0;
 const g=SR?Object.entries(SR).filter(([n])=>!n.endsWith('역')).sort((a,b)=>a[1].m-b[1].m)[0]:null,tx=P.acc?{k:'taxi',drive:c.min-8,gate:g?g[0]:'',gm:g?g[1].m:0,wk:g?accMin(g[1].m):0,km:c.km,fare:fareOf(c.km)}:null;
 if(tx){tx.min=tx.drive+tx.wk;tx.ok=true;tx.txt=`${c.km}km · 요금 약 ${num(tx.fare)}원`}
 const badWx=P.day===TODAY&&STATE==='live'&&(N.ptype!=='없음'||N.temp<0);
 const back=show?{pt:t?t.min+15:999,car:EXITP50+c.min-8,bike:b.min,walk:w.min,taxi:c.min-8}:null;
 const late=show&&t?show.end+15+t.min>=1440:false; /* 공연 끝나고 역까지 15분, 자정 넘어 도착하면 막차가 끊겼을 수 있어요 */
 const M=[
  {k:'pt',min:t?t.min+(sfx||0):999,ok:!!t,txt:t?(t.legs.length?t.legs.map(l=>l.line+(l.exp?' 급행':'')).join(' → ')+` → ${TR.name(t.to)}역 + 걷기 ${t.walk}분`:`${TR.name(t.to)}역 + 걷기 ${t.walk}분`)+(t.legs.length>1?` · 환승 ${t.legs.slice(1).map(l=>l.from).join(', ')}`:'')+(late?' · 귀가 자정 넘음':''):'경로 없음'},
  {k:'car',min:c.min,ok:true,txt:`${c.km}km ÷ ${c.v}km/h + 8분(주차·걷기)`+(c.night?' · 18시 속도 적용':'')},
  {k:'bike',min:b.min,ok:b.min<=50&&!badWx,txt:b.min>50?`${b.km}km · 50분 초과`:badWx?'비·눈·영하 · 비추천':`${b.km}km ÷ 13km/h + 6분(대여·반납)`},
  {k:'walk',min:w.min,ok:w.min<=40,txt:w.min>40?`${w.km}km · 40분 초과`:`${w.km}km`}];
 if(tx){M.splice(2,1);M.splice(1,0,tx)}
 const score=m=>m.min+(back?back[m.k]:0);
 /* 장애인콜택시는 가입한 중증보행장애인만 탈 수 있어 먼저 고르지 않아요(유아차·어르신도 이 모드를 써요) */
 const rec=M.filter(m=>m.ok&&m.k!=='taxi').sort((a,b)=>score(a)-score(b))[0]||M[0];
 return{M,rec,t,c,b,w,back,late,alt}};
const modeRows=(M,sel)=>`<div class="pmodes" role="group" aria-label="교통수단">${M.map(m=>{const mm=m.min>=999?(m.k==='walk'?'너무 멀어요':'없음'):dur(m.min);return`<button type="button" class="pmd${m.ok?'':' x'}" data-m="${m.k}" aria-pressed="${m.k===sel}"><span class="pmn">${ic(MODE[m.k][1])}<span>${MODE[m.k][0].replace('장애인','장애인<wbr>')}</span></span><span class="sr">, </span><span class="pmt${m.min>=999?' far':''}">${mm}</span><span class="sr">, ${esc(m.txt)}</span></button>`}).join('')}</div>`;
$('#pass').addEventListener('click',e=>{const b=e.target.closest('.pmd');if(!b)return;P.mode=b.dataset.m;renderPass(true)});

/* 시간표: [시각, 할 일, 덧붙일 말, 종류]. 종류 'wk'는 걷는 구간(발자국 아이콘 + 점선), 덧붙일 말은 산책·운동에서만 보여요 */
const ptl=(rows,caps)=>`<ol class="ptl" tabindex="-1">${rows.map((r,i)=>r[3]==='wk'?`<li class="sg wk">${ic('footprints')}<span>${esc(r[1])}</span></li>`:r[3]==='wkd'?`<li class="sg wk">${ic('footprints')}<details class="wkf"><summary>${esc(r[2])} · <u>세부 경로</u>${ic('chevron-down')}</summary><span class="wkd">${esc(r[1])}</span></details></li>`:`<li class="${[i===rows.length-1?'end':r[3]==='soft'?'soft':'',rows[i+1]&&/^wk/.test(rows[i+1][3])?'pw':''].filter(Boolean).join(' ')}"><span class="t">${hmN(r[0])}</span><span class="l">${r[4]?`<span class="lps">${r[4]}</span>`:''}${esc(r[1])}${r[5]||''}${caps&&r[2]?`<span class="cap">${esc(r[2])}</span>`:''}</span></li>`).join('')}</ol>`;
/* 방문 계획의 작은 지도: 위 지도 바탕에서 주차장 칸을 빼고, 고른 공연장만 검게 */
const PMAP=(()=>{const w=$('#world');if(!w)return null;const at=(e,k)=>e.getAttribute(k),kids=[...w.children];
 const base=kids.filter(e=>!(e.tagName==='path'&&at(e,'fill')==='#F4F4F5'&&at(e,'stroke')==='#D4D4D8')).map(e=>{const c=e.cloneNode(false);c.removeAttribute('id');return c.outerHTML}).join('');
 const vp=kids.find(e=>at(e,'fill')==='#E4E4E7'&&at(e,'stroke')==='#52525B');
 const subs=(vp?at(vp,'d').match(/M[^M]*/g)||[]:[]).map(d=>{let x=0,y=0,sx=0,sy=0,n=0;for(const[,c,as]of d.matchAll(/([MLl])([^MLlzZ]*)/g)){const a=(as.match(/-?\d*\.?\d+/g)||[]).map(Number);for(let i=0;i+1<a.length;i+=2){if(c==='l'||(c==='M'&&i>0)){x+=a[i];y+=a[i+1]}else{x=a[i];y=a[i+1]}sx+=x;sy+=y;n++}}return{d:d.trim(),x:sx/n,y:sy/n}});
 return{base,subs,vb:[380,150,600,660]}})();
/* 작은 지도: 고른 공연장을 검게, 지하철로 오면 내리는 역에서 공연장까지 걷는 길(카카오 도보 경로, 받기 전엔 직선 점선)과 시간을 지도 안에.
   칸 크기에 맞춰 공연장과 역이 다 들어오게 보는 범위를 다시 잡아요 */
let PMS={};
/* 지도 높이 = 공연 제목 위부터 포스터 아래까지 (넓은 화면에서만) */
const fitPmap=()=>{const a=$('#passH'),b=$('#ppos'),m=$('#pmap');if(!m)return;m.style.height=a&&b&&innerWidth>1000?Math.round(b.getBoundingClientRect().bottom-a.getBoundingClientRect().top)+'px':'';const g=$('#plan .pgrid'),w=$('#pshow');if(g&&w){/* 산책: 공연 모드와 같은 섹션 높이(공연 포스터 3:4 + 나머지 341px) */const cs=getComputedStyle(w),lw=w.getBoundingClientRect().width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);g.style.minHeight=w.dataset.k==='walk'&&innerWidth>1000?Math.round(lw*4/3+341)+'px':''}};
addEventListener('resize',fitPmap);
/* 지도 속 걷는 길: 카카오맵 도보 경로(/api/walk, 본 사이트 서버가 그때그때 받아 옴, 저장 안 함)로 역 출구 → 공연장 관람객 출입구 쪽을 그려요(큰길우선).
   교통약자 모드는 지금처럼 우리 계단 없는 길(stepfree.json: 엘리베이터 출구, 만남의광장 경사로, 몽촌토성역 대체 길)을 그려요.
   카카오 '편안한 길'과 맞춰 본 결과는 analysis/access/kakao_walk_check.json(계단 지나는 곳 없음). 받기 전·못 받으면 지금처럼 직선 점선. */
const KWAPI=(location.hostname==='olltime.vercel.app'?'':'https://olltime.vercel.app')+'/api/walk',KWC={};
const KWT={'KSPO DOME':'dome','티켓링크 라이브 아레나':'hand','올림픽홀':'hall','뮤즈라이브':'hall','우리금융아트홀':'art','88잔디마당':'lawn'};
const kwKey=(stn,venue,acc)=>{if(acc)return null;const f={'올림픽공원역':'opk3','몽촌토성역':'mct1','한성백제역':'hsb2'}[stn],t=KWT[venue];return f&&t?`${f}|${t}|broad`:null};
/* 경도·위도 → 지도 좌표(EPSG:5179 지도 변환을 2차식으로 맞춤, 오차 0.0001 칸 아래) */
const M2LL=(x,y)=>{let lo=127.12+(x-397.086)/48564.6,la=37.52+(y-355.128)/-61022.5;for(let i=0;i<5;i++){const[px,py]=LL2M(lo,la);lo+=(x-px)/48564.6;la+=(y-py)/-61022.5}return[+la.toFixed(6),+lo.toFixed(6)]};
const LL2M=(lo,la)=>{const a=lo-127.12,b=la-37.52,v=[a,b,a*a,b*b,a*b,1],X=[48564.6,1.49871,-1.75969,2.76194,-648.136,397.086],Y=[1.19621,-61022.5,-258.334,-5.1679,4.42217,355.128];let x=0,y=0;for(let k=0;k<6;k++){x+=X[k]*v[k];y+=Y[k]*v[k]}return[x,y]};
const kwLoad=key=>{if(KWC[key])return;KWC[key]={st:'wait'};const[f,t,mode]=key.split('|');
 fetch(`${KWAPI}?from=${f}&to=${t}&mode=${mode}`,{signal:AbortSignal.timeout?AbortSignal.timeout(9000):undefined}).then(r=>r.json()).then(j=>{
  if(!j||!j.ok||!Array.isArray(j.path)||j.path.length<2)throw 0;
  KWC[key]={st:'ok',pts:j.path.map(p=>LL2M(p[0],p[1])),min:j.min,m:j.m,stairs:(j.steps||[]).some(x=>/계단|육교/.test(x.text||'')),txt:`도보 ${j.min}분`}}).catch(()=>{KWC[key]={st:'fail'}})
 .finally(()=>{clearTimeout(kwT);kwT=setTimeout(()=>{if(!P.auto&&P.what==='show')renderPass(false);else if(PMS.kw)drawPmap()},60)})};
/* 시간표·출발 시각의 걷는 시간도 같은 카카오 도보 경로 분으로(일반 모드). 아직 못 받았으면 직선 × 1.3 ÷ 4.5km/h로 두고, 받으면 다시 그려요.
   교통약자 모드는 그대로(계단 없는 길, 0.7m/s) */
let kwT=0;
TRWALK=(stn,dest)=>{if(P.acc)return null;const v=Object.keys(VEN).find(k=>DEST[k]===dest),key=v&&kwKey(stn+'역',v,false);if(!key)return null;const c=KWC[key];if(!c)kwLoad(key);return c&&c.st==='ok'?c.min:null};
const drawPmap=()=>{const host=$('#pmap');if(!PMAP||!host)return;const S0=PMS,KC=S0.kw&&KWC[S0.kw];if(S0.kw&&!KC)kwLoad(S0.kw);const S=KC&&KC.st==='ok'?{...S0,path:KC.pts,walk:KC.min,wtxt:KC.txt}:S0,W=host.clientWidth||300,H=host.clientHeight||320,ar=W/H;
 const v=S.venue&&VEN[S.venue],st=S.st;
 const hb=v&&PMAP.subs.map(o=>[Math.hypot(o.x-v[0],o.y-v[1]),o]).sort((a,b)=>a[0]-b[0])[0],hit=hb&&hb[0]<40?hb[1].d:'';
 /* 보는 범위: 공연장·역 둘레 + 이름표 자리(위 70px, 아래 64px, 옆 24px)를 화면 비율에 맞춰 넓힘 */
 let x0,y0,x1,y1;if(v||st){const P_=[v&&[v[0],v[1],v[2]],st&&[st.x,st.y,10],...(S.path||[]).map(q=>[q[0],q[1],6])].filter(Boolean);x0=Math.min(...P_.map(q=>q[0]-q[2]));x1=Math.max(...P_.map(q=>q[0]+q[2]));y0=Math.min(...P_.map(q=>q[1]-q[2]));y1=Math.max(...P_.map(q=>q[1]+q[2]))}else if(S.course){/* 산책: 코스(또는 장소)와 역·주차장(출발점)이 다 들어오게 */const Q=[...S.course,...(S.wst?[[S.wst.x,S.wst.y]]:[])];x0=Math.min(...Q.map(q=>q[0]))-30;x1=Math.max(...Q.map(q=>q[0]))+30;y0=Math.min(...Q.map(q=>q[1]))-30;y1=Math.max(...Q.map(q=>q[1]))+30}else{x0=380;y0=150;x1=980;y1=810}
 const on=!!(v||st),wc=!on&&!!S.course,fit=(a,b,c,d,u)=>{let w=c-a+(on?u*190:wc?u*130:0),h=d-b+(on?u*(st&&st.acc?200:150):wc?u*70:0),cx=(a+c)/2,cy=(b+d)/2-(on?u*4:0);w=Math.max(w,460);h=Math.max(h,360);if(w/h<ar)w=h*ar;else h=w/ar;return[cx-w/2,cy-h/2,w,h]};
 let vb=fit(x0,y0,x1,y1,0);for(let k=0;k<3;k++)vb=fit(x0,y0,x1,y1,vb[2]/W);
 const[vx,vy,vw,vh]=vb,pc=(x,y)=>`left:${((x-vx)/vw*100).toFixed(2)}%;top:${((y-vy)/vh*100).toFixed(2)}%`;
 let walk='';if(v&&st&&S.path&&S.path.length>1){const q=S.path,seg=q.slice(1).map((b,n)=>Math.hypot(b[0]-q[n][0],b[1]-q[n][1])),half=seg.reduce((a,b)=>a+b,0)/2;
  walk=`<path class="pmr" d="M${q.map(p=>p[0]+' '+p[1]).join('L')}"/>`;let acc=0;S.mid=q[0];for(let n=0;n<seg.length;n++){if(acc+seg[n]>=half){const f=(half-acc)/seg[n];S.mid=[q[n][0]+(q[n+1][0]-q[n][0])*f,q[n][1]+(q[n+1][1]-q[n][1])*f];break}acc+=seg[n]}}
 else if(v&&st){const dx=v[0]-st.x,dy=v[1]-st.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,a=[st.x+ux*8,st.y+uy*8],b=[v[0]-ux*(v[2]+6),v[1]-uy*(v[2]+6)];
  walk=`<path class="pmr" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}"/>`;S.mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]}
 if(S.course){const q=S.course;walk=(S.wst?`<path class="pmr" d="M${S.wst.x} ${S.wst.y}L${q[0][0]} ${q[0][1]}"/>`:'')+(q.length>1?`<path class="pmc" d="M${q.map(p=>p[0]+' '+p[1]).join('L')}"/>`:'')+`<circle class="pmcs" cx="${q[0][0]}" cy="${q[0][1]}" r="6"/>`}
 const flip=!!(v&&st&&st.y<v[1]),near=!!(v&&st&&Math.hypot(v[0]-st.x,v[1]-st.y)/vw*W<130);
 host.innerHTML=`<div class="pmw" role="img" aria-label="${v?esc(S.venue)+' 위치':'올림픽공원 지도'}${st&&v?`, ${esc(st.name)}에서 걸어서 약 ${S.walk}분`:''} (지도 자료: OpenStreetMap)"><svg viewBox="${vb.map(n=>n.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="pmb">${PMAP.base}</g>${hit?`<path class="pmh" d="${hit}"/><path class="pmf" d="${hit}"/>`:''}${walk}</svg>`
  +(st&&v?`${near?'':`<span class="pwk" style="${pc(S.mid[0],S.mid[1])}">${ic('footprints')}${esc(S.wtxt||`도보 약 ${S.walk}분`)}</span>`}<span class="pst" style="${pc(st.x,st.y)}"></span><div class="pstl${flip?' up':''}" style="${pc(st.x,st.y)}"><b>${esc(st.name)}</b><span>${st.lines.map(lnPill).join('')}${st.exit&&!st.acc?`<em>${esc(st.exit)}</em>`:''}</span>${st.exit&&st.acc?`<em class="acc${/보수/.test(st.exit)?' bad':''}">${esc(st.exit)}</em>`:''}${near?`<i class="wkt">공연장까지 ${esc(S.wtxt||`도보 약 ${S.walk}분`)}</i>`:''}</div>`:'')
  +(v?`<div class="pml${flip?' dn':''}" style="${pc(v[0],flip?v[1]+v[2]:v[1]-v[2])}"><b>${esc(S.venue)}</b><span>${esc(S.sub||'')}</span></div>`:'')+(S.course?(()=>{/* 역·주차장이 출발점보다 위면 그 이름표는 위로, 출발 이름표는 아래로 */const up=!!S.wst&&S.wst.y<S.course[0][1];return`<span class="pwk" style="${pc(S.course[0][0],S.course[0][1]+(up?24:-22))}">${ic('footprints')}${esc(S.ctxt)}</span>`+(S.wst?`<span class="pst" style="${pc(S.wst.x,S.wst.y)}"></span><div class="pstl${up?' up':''}" style="${pc(S.wst.x,S.wst.y)}"><b>${esc(S.wst.name)}</b></div>`:'')})():'')+`<span class="pmo">© OpenStreetMap</span></div>`};
const stnOf=(name,venue)=>{const o=STN.find(x=>x[0]===name+'역');return o?{name:o[0],lines:o[1],x:o[3],y:o[4],exit:o[0]==='올림픽공원역'&&venue==='KSPO DOME'?'3번 출구':''}:null};
{let raf=0;const ro=window.ResizeObserver&&new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(drawPmap)});const h=$('#pmap');if(ro&&h)ro.observe(h)}
/* 공연 포스터: KOPIS 공연 목록에서 같은 날·같은 공연장 공연을 찾아 받아 와요. 못 찾으면 공연장 이름만 보여요.
   일정 목록에 보이는 날들(오늘~7일 뒤)은 한 번에 받아 같이 써요(공연 기간이 그날을 품는 것만) */
const POSTER={},KROWS={};
const kopisRows=(a,b)=>{const k=a+'|'+b;return KROWS[k]||(KROWS[k]=getJSON(`/api/kopis?t=list&from=${a}&to=${b}&q=${encodeURIComponent('올림픽공원')}`,6000).then(j=>j&&j.ok?j.rows||[]:[]).catch(()=>{delete KROWS[k];return[]}))};
const LISTR={a:null,b:null};
/* KOPIS 공연목록의 시설 이름은 '올림픽공원'까지만 와요(공연장 이름 없음). 그래서 공연 이름으로 먼저 맞추고,
   이름으로 못 찾으면 시설 이름에 공연장이 적힌 것이 하나뿐일 때만 그걸 써요 */
const pickPoster=(rows,s,row)=>{const VK={'KSPO DOME':['KSPO','체조'],'올림픽홀':['올림픽홀'],'티켓링크 라이브 아레나':['핸드볼','티켓링크'],'우리금융아트홀':['우리금융','역도'],'뮤즈라이브':['뮤즈'],'88잔디마당':['잔디마당']},nz=x=>String(x||'').toLowerCase().replace(/[^0-9a-z가-힣]/g,''),dd=s.d.replace(/-/g,'.');const C=(rows||[]).filter(r=>r.poster&&/^https?:\/\/(www\.)?kopis\.or\.kr\//.test(r.poster)&&/올림픽공원|KSPO|체조|핸드볼|올림픽홀|티켓링크|우리금융|뮤즈/.test(r.fcltynm||'')&&(!r.prfpdfrom||(r.prfpdfrom<=dd&&dd<=(r.prfpdto||r.prfpdfrom))));const b=nz(s.short),c=nz(s.name),hit=C.find(r=>{const a=nz(r.prfnm);return a&&((b.length>=2&&a.includes(b))||(c.length>=2&&(a.includes(c)||c.includes(a))))});if(hit)return row?hit:hit.poster.replace(/^http:/,'https:');const v=C.filter(r=>(VK[s.venue]||[]).some(k=>String(r.fcltynm||'').includes(k)));return v.length===1?(row?v[0]:v[0].poster.replace(/^http:/,'https:')):(row?null:'')};
/* 같은 공연을 받는 중에 목록이 다시 그려져도 같은 결과를 기다리게, 값이 아니라 기다리는 약속을 담아 둬요 */
const posterOf=s=>{const key=`${s.d}|${s.venue}|${s.t}`;return POSTER[key]||(POSTER[key]=(async()=>{try{const d8=s.d.replace(/-/g,''),inR=LISTR.a&&d8>=LISTR.a&&d8<=LISTR.b;return pickPoster(await kopisRows(inR?LISTR.a:d8,inR?LISTR.b:d8),s)}catch(e){return''}})())};
const BOOK={},bookOf=s=>{const key=`${s.d}|${s.venue}|${s.t}`;return BOOK[key]||(BOOK[key]=(async()=>{try{const d8=s.d.replace(/-/g,''),inR=LISTR.a&&d8>=LISTR.a&&d8<=LISTR.b,r=pickPoster(await kopisRows(inR?LISTR.a:d8,inR?LISTR.b:d8),s,true);if(!r||!/^PF\d{4,9}$/.test(r.mt20id||''))return'';const j=await getJSON(`/api/kopis?t=detail&id=${r.mt20id}`,6000),m=j&&j.ok&&j.rows&&j.rows[0]&&String(j.rows[0].relates||'').match(/<relateurl>\s*(https?:\/\/[^<\s]+)\s*<\/relateurl>/);return m?m[1].replace(/&amp;/g,'&'):''}catch(e){return''}})())};
/* 오늘이면 t분 무렵 올림픽공원 혼잡 단계(서울시 실측·예보에서 가장 가까운 값), 아니면 null */
const showHead=s=>{const m=s.short&&s.short!==s.name&&s.name.startsWith(s.short)?/^[〈《\[「『<]\s*(.+?)\s*[〉》\]」』>]$/.exec(s.name.slice(s.short.length).trim()):null;return m?[m[1],s.short]:[s.name,s.short&&s.short!==s.name?s.short:'']};

/* 일정을 아직 안 골랐을 때 왼쪽 칸: 일주일 안의 공연을 날짜 순으로 + 산책·운동 */
const schedList=()=>{const x=new Date(TODAY+'T12:00:00+09:00');x.setUTCDate(x.getUTCDate()+7);const end=x.toISOString().slice(0,10);LISTR.a=TODAY.replace(/-/g,'');LISTR.b=end.replace(/-/g,'');
 const dT=d=>(d===TODAY?'오늘 · ':'')+dayShort(d),row=(d,w,i,a,b)=>`<li><button type="button" class="pei${w==='show'?' th':''}" data-d="${d}" data-w="${w}" data-i="${i}">${w==='show'?'<span class="pth" aria-hidden="true"></span>':''}<b>${esc(a)}</b><span>${esc(b)}</span></button></li>`;
 const days=[...new Set([TODAY,...SHOWS.filter(s=>s.d>=TODAY&&s.d<=end).map(s=>s.d)])];
 const op=P.open&&P.open.some(d=>days.includes(d))?P.open:[days.find(d=>SHOWS.some(s=>s.d===d))||TODAY];
 return days.map((d,k)=>{const o=op.includes(d);return`<h4 class="ped"><button type="button" class="pdt" data-d="${d}" aria-expanded="${o}" aria-controls="pel${k}">${esc(dT(d))}${ic('chevron-down')}</button></h4><ul class="pel" id="pel${k}"${o?'':' hidden'}>${SHOWS.map((s,i)=>s.d===d?row(d,'show',i,s.name,`${s.venue} · ${s.t}`):'').join('')}${d===TODAY?row(d,'walk',-1,'산책·운동','올림픽공원'):''}</ul>`}).join('')};
{const b=$('#accBtn');if(b){b.insertAdjacentHTML('afterbegin',ACC_IC);b.setAttribute('aria-pressed',String(P.acc));b.addEventListener('click',()=>{P.acc=!P.acc;b.setAttribute('aria-pressed',String(P.acc));try{localStorage.setItem('olltime.acc',P.acc?'1':'0')}catch(e){}renderPass(true);drawMap();renderTrain();if(P.acc){const r=$('#srPass');r.textContent='교통약자 모드. 엘리베이터 길로 안내해요. '+r.textContent}})}}
ICONS.acc=ACC_IC.replace(' class="ic"','').replace(' aria-hidden="true"','');
$('#pshow').addEventListener('click',e=>{const b=e.target.closest('.pdt');if(!b)return;const o=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(o));$('#'+b.getAttribute('aria-controls')).hidden=!o;P.open=$$('#pshow .pdt[aria-expanded="true"]').map(x=>x.dataset.d);const el=$('#pshow .psi');el&&el.dispatchEvent(new Event('scroll'))});
$('#pshow').addEventListener('click',e=>{const b=e.target.closest('.pei');if(!b)return;P.auto=false;P.day=b.dataset.d;P.what=b.dataset.w;if(P.what==='show')P.show=+b.dataset.i;P.mode=null;renderQ();renderPass(true);toPlan($('#plan .ptop'))});
/* 일정 목록 포스터(KOPIS): 받은 것만 칸에 넣고, 하나라도 있으면 목록 아래에 출처를 적어요 */
const fillThumbs=()=>{const box=$('#pshow'),bs=$$('#pshow .pei.th');
 Promise.all(bs.map(b=>{const s=SHOWS[+b.dataset.i];return s?posterOf(s).then(u=>{const t=b.querySelector('.pth');if(!u||!t||!t.isConnected||t.firstChild)return!!u;const im=new Image();im.alt='';im.referrerPolicy='no-referrer';im.decoding='async';im.onload=()=>{if(!t.isConnected)return;t.appendChild(im);if(!box.querySelector('.pkc')){const sl=box.querySelector('.psl');sl&&sl.insertAdjacentHTML('afterend','<p class="cap pkc">포스터: 공연예술통합전산망(KOPIS)</p>')}};im.src=u;return true}):false}))
 /* 하나도 못 찾으면(KOPIS 연결 안 됨 등) 빈 칸을 없애 글자만 남겨요 */
 .then(r=>{if(!r.some(Boolean))bs.forEach(b=>{if(!b.isConnected)return;b.classList.remove('th');const t=b.querySelector('.pth');t&&t.remove()})})};
/* 출발역을 아직 안 넣었을 때 가운데 칸: 역 찾기 */
const orgHits=q=>TR.find(q).slice(0,6).map(i=>`<button type="button" data-o="${i}"><span>${esc(TR.name(i))}역</span><span class="lps">${TR.linesOf(i).map(lineP).join('')}</span></button>`).join('');
$('#pass').addEventListener('input',e=>{if(e.target.id==='org2')$('#org2List').innerHTML=orgHits(e.target.value)});
$('#pass').addEventListener('keydown',e=>{if(e.target.id==='org2'&&e.key==='Enter'){e.preventDefault();const h=TR.find(e.target.value);if(h.length)pickOrg(h[0])}});
$('#pass').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(b)pickOrg(+b.dataset.o)});
/* 도착 정보 타임라인: 섹션 높이를 넘으면 안에서 스크롤. 아래에 더 있으면 흐리게(.sc), 끝까지 내리면 지움(.end) */
const ptlFade=()=>{const o=$('#pass .ptl');if(!o)return;const f=()=>o.classList.toggle('end',o.scrollTop+o.clientHeight>=o.scrollHeight-2);o.classList.toggle('sc',o.scrollHeight>o.clientHeight+2);o.tabIndex=o.classList.contains('sc')?0:-1;f();o.onscroll=f};
$('#pass').addEventListener('toggle',()=>ptlFade(),true);addEventListener('resize',()=>ptlFade());
/* 카카오맵 길찾기 주소. 컴퓨터: map.kakao.com/link/by/수단/출발,위도,경도/도착,위도,경도(이름이 그대로 나와요).
   폰: 이 주소는 카카오맵 앱·모바일 웹에서 경로가 빠진 채 지도만 열려서, 카카오맵 모바일 길찾기 주소(m.map.kakao.com/scheme/route)로 바꿔요 */
const KBY={pt:'traffic',car:'car',taxi:'car',walk:'walk',bike:'bicycle'};
const kakaoFix=u=>{if(!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||''))return u;const m=String(u).match(/\/link\/by\/(\w+)\/[^/]*?,(-?[\d.]+),(-?[\d.]+)\/[^/]*?,(-?[\d.]+),(-?[\d.]+)/);if(!m)return u;
 return`https://m.map.kakao.com/scheme/route?sp=${m[2]},${m[3]}&ep=${m[4]},${m[5]}&by=${({traffic:'PUBLICTRANSIT',car:'CAR',walk:'FOOT',bicycle:'BICYCLE'})[m[1]]||'PUBLICTRANSIT'}`};
const renderPass=say=>{let kmode='pt',wxH='',wArr=null,wC=null,wM=null,wDep=null,cap,title,sub,bigT,bigS,bigH='',msg='',msgH='',why='',rows=[],destName='올림픽공원',dest=DEST.park,cmpHtml='',modeTxt='',src='',route='',sh=null,pst=null,pwk=0,ppath=null,pwt='';
 const org=P.org!==null?TR.name(P.org)+'역':null,hol=isHol(P.day);
 if(P.what==='show'){const s=SHOWS[P.show],p=pred(s);sh=s;destName=s.venue;dest=DEST[s.venue]||DEST.park;title=s.name;sub=`${s.day} · ${s.venue} · ${s.t}`;cap='예상 · 2025 공연 날 기록 · 서울시 교통';
  if(org){const C=compare(dest,(p.st-120)/60,hol,p),m=C.M.find(x=>x.k===(P.mode||C.rec.k))||C.rec,k=m.k;kmode=k;
   const arr=k==='car'||k==='taxi'?p.st-120:p.st-45,dep=r5(arr-(k==='taxi'?m.drive:m.min));bigT=hm(dep);wxH=wxAt(s.d,arr);bigS='';msg='에 나서면 혼잡하지 않아요';msgH='<span>에 나서면</span> <span>혼잡하지 않아요</span>';modeTxt=`${MODE[k][0]} ${dur(m.min)}`;src=cap;cap='';
   route=k==='pt'?'':esc(m.txt);
   cmpHtml=modeRows(C.M,k);
   if(k==='car'){const lot=P.acc&&KSPO_ACC.lot[s.venue];rows=[[dep,`${org} 출발`,'',''],[p.st-120,lot?`${lot} 주차장 도착`:VEN[s.venue]?`${nearLot(VEN[s.venue][0],VEN[s.venue][1]).gate} 쪽 주차장 도착`:'주차장 도착','','']];if(lot)route+=' · 장애인 차량 주차요금 50% 할인'}
   else if(k==='taxi'){const G=m.gate&&GATES.find(x=>x[0]===m.gate),R_=SFV();
    rows=[[dep,`${org} 출발`,'',''],[arr,m.gate==='동2문'&&KSPO_ACC.viaMeet[s.venue]?'동2문으로 들어와 그래피티의 벽 주차장에서 내리기':m.gate?`${m.gate} 앞에서 내리기`:`${destName} 근처에서 내리기`,'','soft'],...(m.gate?[[null,`${m.gate==='동2문'&&KSPO_ACC.viaMeet[s.venue]?KSPO_ACC.ramp+' · ':'계단 없는 길 '}약 ${num(Math.round(m.gm/10)*10)}m · ${m.wk}분`,'','wk']]:[]),[arr+m.wk,`${destName} 도착`,'','']];
    if(G){pst={name:`${m.gate} 내리는 곳`,lines:[],x:G[1],y:G[2],acc:true,exit:''};ppath=R_[m.gate].pts;pwk=m.wk;pwt=`계단 없는 길 ${m.wk}분`}}
   else{
    if(k==='pt'){const t=C.t,L=t.legs,pl=l=>lineP(l.line),xp=l=>l.exp?'<span class="xp">급행</span>':'';pst=stnOf(TR.name(t.to),s.venue);pwk=t.walk;const sw=sfRoute(TR.name(t.to)+'역');
     const oN=TR.name(P.org),tN=TR.name(t.to),lL=L.length?L[L.length-1].line:'';if(P.acc){elvLoad([oN,tN]);doorLoad(tN);const r=elvOut(tN,lL);if(pst){pst.acc=true;pst.exit=r?`엘리베이터 ${r.exits.join('·')}번 출구${r.broken?' 보수 중':''}`:''}}
     rows=[[dep,`${org} 출발`,'','',L[0]?pl(L[0]):'',(L[0]?xp(L[0]):'')+(P.acc&&L[0]?elvTag(oN,L[0].line):'')],...L.slice(1).map((l,n)=>[dep+L[n].t1,`${l.from}역 환승`,'','soft',pl(l),xp(l)]),[dep+t.min-t.walk,`${tN}역 도착`,'','soft','',P.acc?elvTag(tN,lL)+(L.length?doorTag(tN,lL,L[L.length-1].from):'')+(C.alt?`<em class="pnote">${esc(C.alt.stn)}역 ${esc(C.alt.toward)} 방면 승강장 엘리베이터가 보수 중이라 ${esc(tN)}역으로 안내해요</em>`:'')+stairNote(s.venue,tN+'역',sw):''],[null,sw?`${tN==='올림픽공원'&&KSPO_ACC.viaMeet[s.venue]?'만남의광장 지나 ':''}계단 없는 길 약 ${num(Math.round(sw.m/10)*10)}m · ${accMin(sw.m)}분`:`도보 약 ${t.walk}분`,'','wk'],[p.st-45,`${destName} 도착`,'','']];
     if(sw){ppath=sw.pts;pwk=accMin(sw.m);pwt=`계단 없는 길 ${pwk}분`}}
    else rows=[[dep,`${org} 출발`,'',''],[p.st-45,`${destName} 도착`,'','']]}}
  else{const kwm=TRWALK('올림픽공원',dest),sw=P.acc&&!SFV()?sfRoute('올림픽공원역'):null,wk=sw?accMin(sw.m):kwm!=null?kwm:s.venue==='KSPO DOME'?8:Math.max(5,(TR.transit(OPS,dest)||{walk:8}).walk);if(sw){ppath=sw.pts;pwt=`계단 없는 길 ${wk}분`}pst=stnOf('올림픽공원',s.venue);pwk=wk;bigT=hm(p.st-45);bigS=`${s.venue} 도착`;why='';src=cap;cap='';
   bigH=`<span>${esc(s.venue)} 도착</span>`;msg='출발역을 넣으면 언제 나서야 하는지 알려 드려요';
   rows=[[p.st-45-wk,'올림픽공원역 도착','','soft',lnPill(5)+lnPill(9),(s.venue==='KSPO DOME'?'<span class="xp">3번 출구</span>':'')+stairNote(s.venue,'올림픽공원역',sw)],[null,sw?`계단 없는 길 약 ${num(Math.round(sw.m/10)*10)}m · ${wk}분`:`도보 약 ${wk}분`,'','wk'],[p.st-45,`${s.venue} 도착`,'','']]}}
 else{const shows=SHOWS.filter(s=>s.d===P.day&&!s.small);title='산책·운동';let target=null,hour=14;
  const useF=P.day===TODAY&&STATE==='live'&&CITY.fcst.length>0;
  if(useF){cap='서울시 예보';sub='오늘 · '+dayLabel(TODAY);const day_=m=>(m%1440)>=PARK_IN('pt')&&(m%1440)<PARK_OUT,NC=nowC();const calm=CITY.fcst.filter(f=>f[3]==='여유'&&f[0]>NC&&day_(f[0]));
   if(N.lvl==='여유'&&day_(NC)){target='now';hour=NC/60}else if(calm.length){target=calm[0][0];hour=target/60}
   const R=[];for(const f of CITY.fcst.filter(f=>f[0]>NC&&f[0]<=NC+540)){const l=R[R.length-1];if(l&&l.lvl===f[3]){l.to=f[0];l.lo=Math.min(l.lo,f[1]);l.hi=Math.max(l.hi,f[2])}else R.push({at:f[0],to:f[0],lvl:f[3],lo:f[1],hi:f[2]})}
   rows=R.map(r=>[r.at,`${r.lvl} · ${num(r.lo)}~${num(r.hi)}명`,r.to>r.at?`~ ${hmT(r.to)}`:'',r.lvl==='여유'?'':'soft'])}
  else if(shows.length){cap='예상 · 2025 공연 날 기록';sub=shows[0].day;const e=Math.min(...shows.map(s=>pred(s).inA)),l=Math.max(...shows.map(s=>pred(s).outB));target=e-180;hour=target/60;
   rows=[[e-180,'산책 추천','= 관객 입차 − 3시간',''],[e,'관객 입차 증가',shows.map(s=>`${s.t} ${s.short}`).join(', '),'soft'],[l,'한산','= 출차 몰림 끝','']]}
  else{cap='2025 평일 주차 기록';sub=P.day===TODAY?'오늘 · 공연 없음':'공연 없음';rows=[[480,'입차 최대','평일 08시','soft'],[1080,'출차 증가','평일 18시','']]}
  const later=useF?'부터 한산':'전후 한산';
  let wNear=null;{walkPick();const w=walkDest();if(w){dest=w.dest;destName=w.name;wNear=w.near}}
  if(org){const C=compare(dest,hour,hol,false,wNear),m=C.M.find(x=>x.k===(P.mode||C.rec.k))||C.rec;kmode=m.k;cmpHtml=modeRows(C.M,m.k);route=esc(m.txt);modeTxt=`${MODE[m.k][0]} ${dur(m.min)}`;why=`최단 ${MODE[C.rec.k][0]}`+(C.rec.k==='car'&&P.day===TODAY&&PARK&&PARK.sum/PCAP0>=.9?` · 주차장 ${Math.round(PARK.sum/PCAP0*100)}%`:'');
   /* 공원에 닿는 시각이 출입 시각(걸어서 5시, 차 6시)보다 이르면 그 시각으로 */
   {const op=PARK_IN(m.k),N5=Math.ceil(nowC()/5)*5;if(target==='now'&&(N5+m.min)%1440<op)target=N5-N5%1440+op;else if(typeof target==='number'&&target%1440<op)target+=op-target%1440}
   if(target==='now'){const d=Math.ceil(nowC()/5)*5;bigT=hm(d);bigS=`${org} 출발 · 한산`;rows.unshift([d,`${org} 출발`,`${MODE[m.k][0]} ${dur(m.min)}`,''])}
   else if(target!==null){const dep=r5(target-m.min);bigT=hm(dep);bigS=`${org} 출발`;rows.unshift([dep,`${org} 출발`,`${MODE[m.k][0]} ${dur(m.min)} → ${hm(target)}${later}`,''])}
   else{bigT='언제든';bigS='공연 없음'}wArr=target==='now'?Math.ceil(nowC()/5)*5+m.min:target!==null?r5(target-m.min)+m.min:null;wC=C;wM=m;wDep=target==='now'?Math.ceil(nowC()/5)*5:target!==null?r5(target-m.min):null;}
  else{why='';
   if(target==='now'){bigT=hm(Math.ceil(nowC()/5)*5);bigS='지금 한산'}else if(target!==null){bigT=hm(target);bigS=later}else{bigT='언제든';bigS='공연 없음'}}}
 /* 고른 이동 수단으로 출발역 → 도착 길찾기. 폰에서는 카카오맵 앱·모바일 웹이 열리는 길찾기 주소로(kakaoFix) */
 /* 자동차면 화면에 적은 주차장(○문 쪽 주차장)까지 길찾기. 지도 좌표는 LL2M을 거꾸로 풀어 위경도로 */
 let kd=dest,kn=destName;if(kmode==='car'){const L=P.what==='show'?(sh&&VEN[sh.venue]&&!(P.acc&&KSPO_ACC.lot[sh.venue])?nearLot(VEN[sh.venue][0],VEN[sh.venue][1]):null):WSTART&&/ 쪽 주차장$/.test(WSTART.name)?{lot:[WSTART.x,WSTART.y],gate:WSTART.name.replace(/ 쪽 주차장$/,'')}:null;if(L){kd=M2LL(L.lot[0],L.lot[1]);kn=`${L.gate} 쪽 주차장`}}
 const kakao=org?kakaoFix(`https://map.kakao.com/link/by/${KBY[kmode]||'traffic'}/${encodeURIComponent(org)},${TR.ll(P.org).join(',')}/${encodeURIComponent(kn)},${kd.join(',')}`):`https://map.kakao.com/link/search/${encodeURIComponent(destName)}`;
 const a=document.activeElement,km=a&&a.closest&&a.closest('#pass .pmd')?a.dataset.m:null;
 $('#pass').innerHTML=`${cap?`<p class="cap">${cap}</p>`:''}<p class="psec" role="heading" aria-level="3">도착 정보</p><div class="pbig"><div class="pbl${/^1/.test(bigT)?' d1':''}"><b>${bigT}</b>${msg?`<p class="pmsg${org?'':' hint'}">${msgH||esc(msg)}</p>`:''}</div>${bigH||bigS?`<span class="rt">${bigH||`<span>${esc(bigS)}</span>`}</span>`:wxH}</div>${cmpHtml}${route?`<p class="prt">${route}</p>`:''}${ptl(rows,!sh)}${P.acc?`<div class="pcall"><p>${ACC_IC}<span>장애인콜택시</span><a href="tel:1588-4388">1588-4388</a></p><p>${ACC_IC}<span>휠체어 무료 대여 <small>만남의광장 안내센터 · 09~19시 · 신분증 · 3시간</small></span><a href="tel:02-2180-3566">02-2180-3566</a></p></div>`:''}`;
 if(!org)$('#pass').innerHTML=`<p class="psec" role="heading" aria-level="3">도착 정보</p><p class="pmsg pask">출발지를 정해 주세요</p><label class="psearch pfind"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input id="org2" type="text" placeholder="역 이름 (예: 개봉)" autocomplete="off" aria-label="출발역 찾기"></label><div class="pfl" id="org2List"></div>`;
 else if(P.auto)$('#pass').innerHTML=`<p class="psec" role="heading" aria-level="3">도착 정보</p><p class="pmsg pask">일정을 정해 주세요</p>`;
 if(km){const el=$(`#pass .pmd[data-m="${km}"]`);el&&el.focus()}
 /* 왼쪽: 공연 정보 */
 $('#pshow').dataset.k=P.auto?'pick':sh?'show':'walk';
 if(P.auto){$('#pshow').innerHTML=`<p class="psec" role="heading" aria-level="3">공연 정보</p><div class="psl"><div class="psi">${schedList()}</div></div>`;{const el=$('#pshow .psi'),f=()=>el.parentNode.classList.toggle('end',el.scrollHeight-el.scrollTop-el.clientHeight<4);el.addEventListener('scroll',f,{passive:true});f()}fillThumbs();fitPmap()}else{const p=sh&&pred(sh),[ti,by]=sh?showHead(sh):[title,sub],key=sh?`${sh.d}|${sh.venue}|${sh.t}`:'';
  const dl=sh?[['공연 날짜',sh.day.replace(/\s?(.)요일$/,' ($1)')],['공연 시각',p.assumed?`${sh.t} ~`:`${sh.t} ~ ${hm(p.end)}`],['장소',sh.venue]]:[['날짜',P.day==='none'?'공연 없는 날':dayShort(P.day).replace(/\s(.)$/,' ($1)')],['장소','올림픽공원']];
  if(!sh){$('#pshow').innerHTML=walkLeft();wcatFit()}else
  $('#pshow').innerHTML=`<p class="psec" role="heading" aria-level="3">공연 정보</p><h3 id="passH" tabindex="-1">${esc(ti)}</h3>${by?`<p class="pby" translate="no">${esc(by)}</p>`:''}<div class="ppos" id="ppos" data-k="${esc(key)}"><span>${esc(destName)}</span></div>${sh?`<p class="pbk" id="pbk" data-k="${esc(key)}" hidden></p>`:''}<dl class="pdl">${dl.map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>`;fitPmap();
  if(sh)posterOf(sh).then(u=>{const b=$('#ppos');if(!u||!b||b.dataset.k!==key)return;const im=new Image();im.alt=`${sh.name} 포스터`;im.referrerPolicy='no-referrer';im.onload=()=>{if(b.isConnected&&b.dataset.k===key){b.textContent='';b.appendChild(im);b.classList.add('has')}};im.src=u});
  if(sh)bookOf(sh).then(u=>{const b=$('#pbk');if(!u||!b||b.dataset.k!==key)return;b.innerHTML=`<a href="${esc(u)}" target="_blank" rel="noopener">예매하기${ic('chevron-right')}</a>`;b.hidden=false})}
 /* 오른쪽: 공연장 지도와 길찾기 */
 WSAY=null;
 if(!sh&&!P.auto&&P.course==null&&P.place==null){$('#pass').innerHTML=`<p class="psec" role="heading" aria-level="3">도착 정보</p><p class="pmsg pask">이 조건에 맞는 곳이 없어요</p>`;WSAY='이 조건에 맞는 곳이 없어요.'}
 else if(!sh&&!P.auto&&org&&wM&&(wDep!=null||P.place!=null))$('#pass').innerHTML=walkPass({org,C:wC,m:wM,dep:wDep});
 PMS=P.auto?{}:{venue:sh?sh.venue:'',sub:sh?`${sh.t} ${sh.short}`:'',st:pst,walk:pwk,path:ppath,wtxt:pwt,kw:pst&&sh?kwKey(pst.name,sh.venue,P.acc):null};if(!sh&&!P.auto)walkMap(PMS);drawPmap();fitPmap();ptlFade();
 $('#pkakao').href=kakao;
 if(say)$('#srPass').textContent=P.auto?(org?'일정을 정해 주세요.':'출발지를 정해 주세요.'):WSAY?`${title}. ${WSAY}`:`${title}. ${bigT}${/^(에|까지|부터|전후|이면)/.test(msg||bigS)?'':' '}${msg||bigS}.${modeTxt?' '+modeTxt+'.':''}`};

/* 그래프 */
const mk=(id,label,fn)=>{const s=$(id);s.setAttribute('aria-label',label);const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(W)s.innerHTML=fn(W,H)};new ResizeObserver(draw).observe(s)};
const base=REF.base.rows,sat=REF.sat.rows;
const eve=r=>r[0]>=960&&r[0]<1200;
const satEve=Math.max(...sat.filter(eve).map(r=>r[1])),baseEve=Math.max(...base.filter(eve).map(r=>r[1]));
$('#i1').textContent=`${(satEve/baseEve).toFixed(1)}배`;
$('#i1t').textContent=`16~20시에 가장 많을 때 공연 날 ${num(satEve)}대, 평일 ${num(baseEve)}대예요.`;
const ln=(pts,o={})=>`<path d="${pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join('')}" fill="none" stroke="${o.c||'#0A0A0A'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${o.dash?' stroke-dasharray="6 4"':''}/>`;
const yax=(ticks,L,R,W,Y,fmt)=>ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E5E5E5"/><text x="${L-8}" y="${Y(v)+4.5}" text-anchor="end">${fmt(v)}</text>`).join('');
const xax=(ticks,X,H,B,fmt)=>ticks.map(t=>`<text x="${X(t)}" y="${H-B+22}" text-anchor="middle">${fmt(t)}</text>`).join('');
const unit=(W,R,t)=>`<text x="${W-R}" y="-10" text-anchor="end">${t}</text>`;
const pk1=sat.filter(r=>r[0]>=360&&r[0]<=1440).reduce((m,r)=>r[1]>m[1]?r:m);
mk('#f1',`공연 날 주차장 안 차량은 ${hm(pk1[0])}에 ${num(pk1[1])}대로 가장 많았어요. 공연 없는 평일은 저녁에 가장 많을 때 ${num(baseEve)}대였어요.`,(W,H)=>{const L=48,R=8,T=8,B=30,x0=360,x1=1440,ym=3600,X=t=>L+(t-x0)/(x1-x0)*(W-L-R),Y=v=>T+(1-v/ym)*(H-T-B);
 const a=sat.filter(r=>r[0]>=x0&&r[0]<=x1),b=base.filter(r=>r[0]>=x0&&r[0]<=x1),pk=pk1;
 return unit(W,R,'단위: 대')+yax([0,1000,2000,3000],L,R,W,Y,v=>v.toLocaleString('ko-KR'))+`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#D4D4D8"/>`+ln(b.map(r=>[X(r[0]),Y(r[1])]),{c:'#6B6B74',dash:1})+ln(a.map(r=>[X(r[0]),Y(r[1])]))+`<circle cx="${X(pk[0])}" cy="${Y(pk[1])}" r="4" fill="#0A0A0A"/><text class="v" x="${X(pk[0])-10}" y="${Y(pk[1])+4}" text-anchor="end" style="${halo}">${hm(pk[0])} ${num(pk[1])}대</text>`+xax(W<520?[480,960,1440]:[480,720,960,1200,1440],X,H,B,t=>(t%1440)/60+'시')});
mk('#f2','12월 6일 공연 날 10분 동안 들어오고 나간 차량 수. 공연 시작 2시간 전부터 들어오는 차가 많았고, 공연 중에는 10분에 20~30대로 줄었고, 끝나고 80분 뒤 나가는 차가 가장 많았어요.',(W,H)=>{const L=40,R=8,T=8,B=30,x0=840,x1=1440,ym=340,X=t=>L+(t-x0)/(x1-x0)*(W-L-R),Y=v=>T+(1-v/ym)*(H-T-B);
 const a=sat.filter(r=>r[0]>=x0&&r[0]<=x1);
 return unit(W,R,'단위: 대')+`<rect x="${X(1080)}" y="${T}" width="${X(1230)-X(1080)}" height="${Y(0)-T}" fill="#F4F4F5"/>`+yax([0,100,200,300],L,R,W,Y,v=>v)+`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#D4D4D8"/>`+ln(a.map(r=>[X(r[0]),Y(r[3]+r[4]+r[5]+r[6]+r[7])]),{c:'#A1A1AA'})+ln(a.map(r=>[X(r[0]),Y(r[2])]))+xax(W<520?[900,1140,1380]:[900,1020,1140,1260,1380],X,H,B,t=>hm(t))});
const f3rows=[['남2문',124],['북2문',99],['동2문',93],['서2문',Math.max(...sat.map(r=>r[6]))]];
mk('#f3',`공연 뒤 10분 동안 출구별로 나간 가장 많은 차량 수. ${f3rows.map(([n,v])=>`${n} ${v}대`).join(', ')}.`,(W,H)=>{const L=64,R=56,gap=36,T=6;
 return f3rows.map(([n,v],i)=>{const y=T+i*gap,w=(W-L-R)*v/130;return`<text x="${L-12}" y="${y+10}" text-anchor="end" style="font-size:14px">${n}</text><rect x="${L}" y="${y}" width="${W-L-R}" height="12" rx="2" fill="#F4F4F5"/><rect x="${L}" y="${y}" width="${w}" height="12" rx="2" fill="${i===0?'#0A0A0A':'#A1A1AA'}"/><text class="v" x="${L+w+8}" y="${y+10}" style="font-size:14px">${v}대</text>`}).join('')});
const hb=HOURLY['평일 평균'],hs=HOURLY['12/4 목 저녁 눈'];
mk('#f4',`한 시간 동안 들어온 차량 수. 눈이 온 2025년 12월 4일 저녁 7시에는 ${hs[19]}대로, 공연 없는 평일 평균 ${hb[19]}대보다 62% 적었어요.`,(W,H)=>{const L=48,R=8,T=8,B=30,x0=6,x1=23,ym=1600,X=h=>L+(h-x0)/(x1-x0)*(W-L-R),Y=v=>T+(1-v/ym)*(H-T-B);
 const Pp=a=>a.map((v,h)=>[h,v]).filter(p=>p[0]>=x0&&p[0]<=x1).map(p=>[X(p[0]),Y(p[1])]);
 return unit(W,R,'단위: 대')+`<rect x="${X(18.5)}" y="${T}" width="${X(23)-X(18.5)}" height="${Y(0)-T}" fill="#F4F4F5"/>`+yax([0,500,1000,1500],L,R,W,Y,v=>v.toLocaleString('ko-KR'))+`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#D4D4D8"/>`+ln(Pp(hb),{c:'#6B6B74',dash:1})+ln(Pp(hs))+`<line x1="${X(19)}" x2="${X(19)}" y1="${T+44}" y2="${Y(hs[19])-6}" stroke="#A1A1AA"/><circle cx="${X(19)}" cy="${Y(hs[19])}" r="4" fill="#0A0A0A"/><text x="${W-R}" y="${T+16}" text-anchor="end">눈 온 저녁</text><text class="v" x="${W-R}" y="${T+36}" text-anchor="end" style="${halo}">19시 ${hs[19]}대, 평소 ${hb[19]}대</text>`+xax(W<520?[6,12,18]:[6,9,12,15,18,21],X,H,B,h=>h+'시')});

/* 출구별로 출차 80%가 끝난 시각 (작년 12월 6일) */
{const st=REF.sat.start,end=st+150,G=[['북2문',3],['동2문',4],['남2문',5]].map(([n,g])=>{const post=sat.filter(r=>r[0]>=end),tot=post.reduce((a,r)=>a+r[g],0);let c=0,t80=null;for(const r of post){c+=r[g];if(t80===null&&c>=.8*tot)t80=r[0]}return[n,t80]});
 const by=G.reduce((m,[n,t])=>{(m[t]=m[t]||[]).push(n);return m},{}),ks=Object.keys(by).map(Number).sort((a,b)=>a-b);
 $('#i3t').textContent=ks.map(t=>`${by[t].join('·')} ${hm(t)}`).join(' · ')}

/* 주차장 예측 정확도: 2025년 입출차 1년치, 한 달씩 빼 두고 예측하는 검증 (2026-11-24 계산) */
{const LAD=[['시간대만',79.8,'하루 중 시각',''],['요일',83.7,'월~목, 금, 토, 일','우연일 가능성 1% 미만'],['공휴일과 명절',86.0,'공휴일, 평일에 낀 공휴일, 설·추석','우연일 가능성 1% 미만'],['공연 정보',86.7,'공연이 있는지, 관객이 얼마나 되는지 (한국체육산업개발)','우연일 가능성 1% 미만'],['지난주 실측',87.7,'바로 앞 7일 실제 값','0.9포인트 올랐지만 우연과 구별되지 않아요'],['2시간 전 실제 값',92.3,'2시간 전 실제 값(실시간 주차현황)으로 고침','우연일 가능성 1% 미만']];
 $('#lad').innerHTML=LAD.map(([n,v,d,j],i)=>`<li><span class="n">${i?'+ ':''}${n}<span class="cap">${d}${j?`<br>${j}`:''}</span></span><span class="bar"><i style="width:${v}%${i>=4?';background:var(--ink)':''}"></i></span><b>${v.toFixed(1)}%</b></li>`).join('');
 $('#lad').setAttribute('aria-label',LAD.map(([n,v])=>`${n} ${v}%`).join(', '))}

const ACCP=getJSON('/api/acc',7000).catch(()=>null);
/* 정확도: analyze_accuracy.py가 만든 숫자 */
if(ACC){const H=ACC.horizon,h3=H.find(x=>x.h===3)||H[0],nF=H.reduce((a,x)=>a+x.n,0),pd=ACC.period;
 const fd=s=>`${+s.slice(5,7)}월 ${+s.slice(8,10)}일 ${+s.slice(11,13)}시`;
 const man=v=>v>=10000?(v/10000).toFixed(v%10000?1:0)+'만':v>=1000?(v/1000)+'천':String(v);
 $('#accLead').textContent=`주차장은 2025년 입출차 기록으로, 혼잡 시간과 예보는 서울시 실시간 자료(5분 간격)로 확인했어요.`;
 const S=ACC.show;
 if(S&&S.days){const R=S.detail.flatMap(d=>d.rows),n=R.length,both=R.filter(r=>r.ok_seoul&&r.ok_ours).length,fix=R.filter(r=>!r.ok_seoul&&r.ok_ours),worse=R.filter(r=>r.ok_seoul&&!r.ok_ours).length,miss=n-both-fix.length-worse,pc=v=>Math.round(100*v/n);
  $('#a1').textContent=`${S.seoul}% → ${S.ours}%`;
  $('#a1t').innerHTML=`<dl class="kv"><div><dt>대상</dt><dd>${S.detail.map(d=>mdLabel(d.date)).join(', ')} 14~23시 정시 ${n}번</dd></div><div><dt>서울시 예보 (3시간 전)</dt><dd>${S.seoul}%</dd></div><div><dt>+ 공연 30분 전 ~ 끝나고 30분을 혼잡으로 고침</dt><dd>${S.ours}%${fix.length?` (${fix.map(r=>+r.t.slice(0,2)+'시').join(', ')}를 고침)`:''}</dd></div><div><dt>공연일 수</dt><dd>${S.days}</dd></div></dl>`;
  const seg=[[both,'#0A0A0A',`예보 적중 ${pc(both)}%`],[fix.length,'#6B6B74',`공연 시간으로 고쳐 맞힘 ${pc(fix.length)}%`],[worse,'#FCA5A5',`고쳐서 틀림 ${pc(worse)}%`],[miss,'#E5E5E5',`못 맞힘 ${pc(miss)}%`]].filter(x=>x[0]);
  $('#a1b').innerHTML=seg.map(([v,c])=>`<span style="flex:${v};background:${c}"></span>`).join('');$('#a1b').setAttribute('aria-label',seg.map(x=>x[2]).join(', '));
  $('#a1l').innerHTML=seg.map(([v,c,t])=>`<span><i style="width:12px;height:12px;border:0;background:${c}"></i>${t}</span>`).join('')}
 const C=ACC.case;
 if(C){const sh=C.shows[0],st=toM(sh.t),w0=st-30,w1=st+(sh.run||150)+30,mid=r=>(r[1]+r[2])/2;
  $('#a1c').textContent=`${mdLabel(C.date)} ${sh.name} 공연 날 공원 인구 (명) · 예보는 ${C.issued} 발표 · 실측은 5분 값 3개의 중앙값`;
  const pk=C.fcst.reduce((m,r)=>r[2]>m[2]?r:m,C.fcst[0]),apk=C.actual.reduce((m,r)=>r[2]>m[2]?r:m,C.actual[0]);
  mk('#a1f',`예보 최대 ${hm(pk[0])} ${num(pk[1])}~${num(pk[2])}명 (발표 ${C.issued}) · 실측 최대 ${hm(apk[0])} ${num(apk[1])}~${num(apk[2])}명`,(W,Hh)=>{const L=48,R=8,T=8,B=30,x0=720,x1=1410,ym=20000,X=t=>L+(t-x0)/(x1-x0)*(W-L-R),Y=v=>T+(1-v/ym)*(Hh-T-B);
   const a0=C.actual.filter(r=>r[0]>=x0&&r[0]<=x1),a=a0.map((r,i)=>{const v=[a0[i-1]||r,r,a0[i+1]||r].map(mid).sort((p,q)=>p-q)[1];return[r[0],v,v]}); /* 한 번 튀는 값은 앞뒤 3개의 중앙값으로 걸러요 */
   return unit(W,R,'단위: 명')+`<rect x="${X(w0)}" y="${T}" width="${X(Math.min(w1,x1))-X(w0)}" height="${Y(0)-T}" fill="#EEEEF0"/><text x="${X(w0)+6}" y="${T+16}" style="fill:#0A0A0A">${esc(sh.name)} ${sh.t} 공연</text>`+yax([0,5000,10000,15000,20000],L,R,W,Y,man)+`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#D4D4D8"/>`+ln(C.fcst.map(r=>[X(r[0]),Y(mid(r))]),{c:'#6B6B74',dash:1})+ln(a.map(r=>[X(r[0]),Y(mid(r))]))+xax(W<520?[780,1020,1260]:[780,900,1020,1140,1260,1380],X,Hh,B,t=>t/60+'시')})}
 const sel=[1,3,6,12],per0=`${+pd[0].slice(5,7)}/${+pd[0].slice(8,10)}–${+pd[1].slice(5,7)}/${+pd[1].slice(8,10)}`;let A2H=H;
 const a2draw=(W,Hh)=>{const H=A2H,L=40,R=8,T=20,B=30,n=H.length,bw=(W-L-R)/n,Y=v=>T+(1-v/100)*(Hh-T-B);
  return yax([0,50,100],L,R,W,Y,v=>v+'%')+H.map((x,i)=>{const xx=L+i*bw+bw*.2,w=bw*.6;return`<rect x="${xx}" y="${Y(x.level)}" width="${w}" height="${Y(0)-Y(x.level)}" rx="2" fill="${x.h===3?'#0A0A0A':'#A1A1AA'}"/>`+(sel.includes(x.h)?`<text class="v" x="${xx+w/2}" y="${Y(x.level)-6}" text-anchor="middle">${x.level}%</text><text x="${xx+w/2}" y="${Hh-B+22}" text-anchor="middle">${x.h}시간</text>`:'')}).join('')};
 const A2=(Hx,per)=>{A2H=Hx;const h3=Hx.find(x=>x.h===3)||Hx[0],nF=Hx.reduce((a,x)=>a+x.n,0);
  $('#a2').textContent=`${Math.min(...Hx.map(x=>x.level))}–${Math.max(...Hx.map(x=>x.level))}%`;
  $('#a2t').innerHTML=`<dl class="kv"><div><dt>비교</dt><dd>1~12시간 전에 발표한 예보 ${num(nF)}건 (${per})</dd></div><div><dt>3시간 전 예보</dt><dd>${h3.level}%</dd></div><div><dt>인원 범위가 맞은 비율 (${per0})</dt><dd>${Math.min(...H.map(x=>x.band))}–${Math.max(...H.map(x=>x.band))}%</dd></div><div><dt>인원 평균 차이 (${per0})</dt><dd>${num(Math.min(...H.map(x=>x.err)))}–${num(Math.max(...H.map(x=>x.err)))}명</dd></div></dl>`;
  const sv=$('#a2f');sv.setAttribute('aria-label',Hx.map(x=>`${x.h}시간 후 ${x.level}%`).join(', '));if(sv.clientWidth)sv.innerHTML=a2draw(sv.clientWidth,sv.clientHeight)};
 mk('#a2f','',a2draw);A2(H,per0);
 ACCP.then(j=>{if(j&&j.ok&&Array.isArray(j.horizon)&&j.horizon.length>=6)A2(j.horizon,Array.isArray(j.period)&&j.period.length===2?`${+j.period[0].slice(5,7)}/${+j.period[0].slice(8,10)}–${+j.period[1].slice(5,7)}/${+j.period[1].slice(8,10)}`:`최근 ${j.days}일`)});
 const M=ACC.share;
 if(M&&M.subway_pct!==null){const tot=M.subway+M.bus;
  $('#a3').textContent=`대중교통 중 지하철 ${M.subway_pct}%`;
  $('#a3t').innerHTML=`<dl class="kv"><div><dt>대상</dt><dd>금요일 KSPO DOME 공연일 ${M.days.map(d=>mdLabel(d)).join(', ')}</dd></div><div><dt>더 내린 사람</dt><dd>평소보다 ${num(tot)}명 더 내렸어요. 지하철 ${num(M.subway)}명, 버스 ${num(M.bus)}명이에요.</dd></div><div><dt>넣지 않은 것</dt><dd>자동차, 택시, 걸어온 사람</dd></div></dl><p class="cap">출처: 서울시 교통카드 승하차</p>`;
  mk('#a3f',`지하철 ${num(M.subway)}명, ${M.subway_pct}%. 버스 ${num(M.bus)}명, ${100-M.subway_pct}%.`,(W,Hh)=>{const L=0,R=0,w=W-L-R,a=w*M.subway/tot;
   return`<rect x="${L}" y="20" width="${a-1}" height="28" rx="2" fill="#0A0A0A"/><rect x="${L+a+1}" y="20" width="${w-a-1}" height="28" rx="2" fill="#A1A1AA"/><text class="v" x="${L}" y="72">지하철 ${M.subway_pct}%</text><text x="${L}" y="92">${num(M.subway)}명</text><text class="v" x="${W}" y="72" text-anchor="end">버스 ${100-M.subway_pct}%</text><text x="${W}" y="92" text-anchor="end">${num(M.bus)}명</text>`})}}

/* 정확도만 보여 줄 때는 여기까지: 실시간 데이터, 열차, 분실물은 부르지 않아요 */
if(ONLY)return;
/* 분실물 */
const icon=n=>/지갑/.test(n)?'wallet':/키/.test(n)?'key-round':/여행용/.test(n)?'luggage':/가방|쇼핑백|파우치/.test(n)?'shopping-bag':/이어폰/.test(n)?'headphones':/워치/.test(n)?'watch':/휴대폰/.test(n)?'smartphone':/카메라/.test(n)?'camera':/선글라스/.test(n)?'glasses':/모자|외투/.test(n)?'shirt':/수첩/.test(n)?'notebook-pen':/킥보드/.test(n)?'bike':'toy-brick';
let lf='전체';
const stc=s=>s==='보관 중'?'s-keep':s==='경찰서 이관'?'s-pol':'s-back';
const drawLf=()=>{$('#lf').innerHTML=['전체','보관 중','경찰서 이관','반환 완료'].map(f=>`<button type="button" data-f="${f}" aria-pressed="${f===lf}"><span>${f}</span><span class="n">${f==='전체'?LOST.length:LOST.filter(r=>r.st===f).length}</span></button>`).join('')};drawLf();
const STOP=/^(근처|부근|주변|잃어버렸어요|잃어버렸어|잃어버림|찾아요|찾고|있어요)$/;
const renderLost=()=>{const q=$('#lq').value.trim(),syn=[];
 const words=q.toLowerCase().split(/\s+/).map(w=>{const b=w.replace(/(을|를|에서|에|은|는|이|가|도)$/,''),m=SYN[w]||SYN[b];if(m&&m!==b)syn.push([b,m]);return m||b}).filter(w=>w.length>0&&!STOP.test(w));
 const dm=q.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/),dkey=dm?`-${String(dm[1]).padStart(2,'0')}-${String(dm[2]).padStart(2,'0')}`:null;
 let rows=LOST.filter(r=>lf==='전체'||r.st===lf);
 if(dkey){rows=rows.filter(r=>r.d.endsWith(dkey))}else if(words.length){const hay=r=>(r.item+r.place).replace(/\s/g,'').toLowerCase(),all=words.join(''),ph=words.length>1&&rows.some(r=>hay(r).includes(all));
  /* '만남의 광장', '차 키'처럼 띄어 쓴 말은 붙인 말이 들어 있는 줄만(없을 때만 낱말마다 찾기) */
  if(ph)rows=rows.filter(r=>hay(r).includes(all));else{const sc=r=>words.filter(w=>hay(r).includes(w)).length+(words.includes(r.item.replace(/\s/g,'').toLowerCase())?.5:0);rows=rows.filter(r=>sc(r)>0).sort((a,b)=>sc(b)-sc(a))}}
 const total=rows.length;
 $('#items').innerHTML=rows.map(r=>`<div class="lr" tabindex="-1">${ic(icon(r.item))}<div><h3>${esc(r.item)}</h3><p class="pl">${esc(r.place)}</p></div><span class="d num">${+r.d.slice(5,7)}월 ${+r.d.slice(8)}일</span><span class="c">${r.center}</span>${r.st==='경찰서 이관'?`<a class="s ${stc(r.st)}" href="https://www.lost112.go.kr" target="_blank" rel="noopener" aria-label="경찰서 이관, lost112에서 찾기, 새 창">${r.st}${ic('external-link')}</a>`:`<span class="s ${stc(r.st)}">${r.st}</span>`}</div>`).join('')||`<p class="lbl" style="padding:16px 0">0건 · 1개월 경과 → <a href="https://www.lost112.go.kr" target="_blank" rel="noopener">lost112.go.kr<span class="sr">, 새 창</span></a></p>`;
 {const b=$('#lsc');b.scrollTop=0;b.classList.toggle('end',b.scrollHeight-b.clientHeight<4)}
 $('#lm').textContent=!words.length&&!dkey&&lf!=='전체'?`${lf} ${total}건`:words.length||dkey?`${total}건`+syn.map(([a,b])=>` · ${a} = ${b}`).join(''):(()=>{const ds=LOST.map(r=>r.d).sort(),f=d=>`${+d.slice(5,7)}/${+d.slice(8)}`;return`공고 ${LOST.length}건 · ${f(ds[0])}–${f(ds[ds.length-1])} · 보관 중 ${LOST.filter(r=>r.st==='보관 중').length}`})()};
$('#lf').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;lf=b.dataset.f;$$('#lf button').forEach(x=>x.setAttribute('aria-pressed',x===b));renderLost()});
$('#lq').addEventListener('input',renderLost);
/* 누리집 유실물센터 게시판에서 새 목록을 받아요(/api/shows?view=lost, 1시간마다 새로). 못 받으면 넣어 둔 목록을 그대로 써요 */
getJSON('/api/shows?view=lost',9000).then(j=>{if(!(j&&j.ok&&Array.isArray(j.list)&&j.list.length))return;LOST.length=0;j.list.forEach((r,i)=>LOST.push({i,d:r[0],item:r[1],place:r[2],center:r[3]==='평화'?'평화의광장':'만남의광장',st:r[4]}));drawLf();renderLost()}).catch(()=>{});
$('#lsc').addEventListener('scroll',e=>{const b=e.currentTarget;b.classList.toggle('end',b.scrollHeight-b.scrollTop-b.clientHeight<4)},{passive:true});

/* 지도 영역 탭: 주차·출입문 / 걷는 길 혼잡 / 오늘 추이. 끼워 넣은 화면은 처음 열 때 불러오고 높이를 내용에 맞춰요 */
{const fit=f=>{try{const d=f.contentDocument;if(d&&d.body)f.style.height=Math.ceil(d.documentElement.offsetHeight+2)+'px'}catch(e){}};
 const tabs=$$('.ptabs [role=tab]');
 const pick=id=>{tabs.forEach(t=>{const on=t.id===id,pv=document.getElementById(t.getAttribute('aria-controls'));t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;pv.hidden=!on;
   if(on){const f=pv.querySelector('iframe[data-src]');if(f&&!f.src){f.addEventListener('load',()=>{fit(f);try{new ResizeObserver(()=>fit(f)).observe(f.contentDocument.body)}catch(e){}});f.src=f.dataset.src}else if(f)fit(f)}})};
 $('.ptabs').addEventListener('click',e=>{const t=e.target.closest('[role=tab]');if(t)pick(t.id)});
 $('.ptabs').addEventListener('keydown',e=>{const k=e.key;if(k!=='ArrowRight'&&k!=='ArrowLeft'&&k!=='Home'&&k!=='End')return;const i=tabs.indexOf(document.activeElement);if(i<0)return;const n=k==='Home'?tabs[0]:k==='End'?tabs[tabs.length-1]:tabs[(i+(k==='ArrowRight'?1:tabs.length-1))%tabs.length];pick(n.id);n.focus();e.preventDefault()});
 pick('pt-map');
 /* 근처 주차장 칸: 화면 가까이 오면 불러와요 */
 {const f=$('#nearf');if(f){const go=()=>{if(f.src)return;f.addEventListener('load',()=>{fit(f);try{new ResizeObserver(()=>fit(f)).observe(f.contentDocument.body)}catch(e){}});f.src=f.dataset.src};
  if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go()}},{rootMargin:'800px 0px'});io.observe(f)}else go()}}
 /* 방문 계획에서 고른 날과 시각을 위 지도로 */
 $('#toMap').onclick=()=>{const d=!P.day||P.day==='none'?TODAY:P.day,sh=P.what==='show'?SHOWS[P.show]:null,t=sh?pred(sh).inPk:d===TODAY?nowC():900;
  if(timer)stop();pick('pt-map');setView(d);userT=true;renderView(true);setT(t);sayT();$('#now').scrollIntoView({behavior:smooth()});$('#tr').focus({preventScroll:true})}}

/* 탭 위치 */
{const secs=['now','plan','lost'].map(id=>document.getElementById(id));const tabs=$$('.tabs a');
 const spy=()=>{const y=window.scrollY+window.innerHeight*.3;let cur=secs[0];for(const s of secs)if(s.offsetTop<=y)cur=s;tabs.forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+cur.id))};
 addEventListener('scroll',spy,{passive:true});spy()}

/* 처음 그리기: 서울시 데이터 없이 먼저 그리고, 들어오면 다시 그려요 */
CITY=blankCity();derive();renderHero();renderView(true);renderQ();renderPass(false);renderLost();
/* 대체 모드: 서울시 인구를 못 받으면 한국체육산업개발 자료(주차·공연 일정)로 낸 상태(/api/agency)로 넘어가요 */
const loadAG=async()=>{try{const j=await getJSON('/api/agency',7000);AG=j&&j.ok?j:null}catch(e){AG=null}};
const load=async()=>{STATE='pending';renderHero();
 const[cr,pr]=await Promise.allSettled([getJSON('/api/now',7000),getJSON('/api/parking',7000)]);
 const ok=cr.status==='fulfilled'&&cr.value&&cr.value.now&&cr.value.now.time&&cr.value.now.lo!=null;
 if(!ok)await loadAG();
 PARK=pr.status==='fulfilled'&&pr.value&&pr.value.ok?pr.value:AG&&AG.park&&AG.park.sum!=null?{ok:true,sum:AG.park.sum,at:AG.at}:null;STATE=ok?'live':'fail';CITY=ok?cr.value:blankCity();derive();
 const hadF=document.activeElement===$('#retry');
 renderHero();renderView(false);renderQ();renderPass(false);renderW30();
 if(hadF)(STATE==='fail'?$('#retry'):$('#heroH')).focus()};
/* 올림픽공원역 다음 열차: 서울시가 정보를 만든 시각(recptnDt)에서 지난 시간만큼 당겨서 보여줘요 */
let TRAIN=null;
const LINE=id=>{const n=+id-1000;return n>=1&&n<=9?`${n}호선`:''};
const kstMs=s=>Date.parse(String(s).replace(' ','T')+'+09:00');
const etaOf=(t,now)=>{if(t.cd==='2')return null;
 const el=Math.max(0,(now-kstMs(t.at))/1000)||0,mins=s=>s<-30?null:s<=40?{s:0,x:'곧 도착'}:{s,x:`${Math.ceil(s/60)}분`};
 if(t.cd==='0'||t.cd==='1')return el<90?{s:0,x:'곧 도착'}:null;
 if(t.sec>0)return mins(t.sec-el);
 let m=t.msg.match(/\[(\d+)\]번째 전역/);if(m)return el<60?{s:+m[1]*120,x:`${m[1]}정거장 전`}:mins(+m[1]*120-el);
 if(/전역 (도착|출발|진입)/.test(t.msg))return el<60?{s:90,x:'1정거장 전'}:mins(90-el);
 m=t.msg.match(/(\d+)분\s*(?:(\d+)초)?\s*후/);if(m)return mins(+m[1]*60+(+m[2]||0)-el);
 return null};
/* 밤(01:00~05:30)에는 열차가 다니지 않으니, 서울시 자료에 열차가 남아 있어도 미운행으로 보여줘요. 늦은 밤(23시~)에 자료에 열차가 하나도 없을 때도 미운행 */
const OFF=[[5,'둔촌동 방면'],[5,'방이 방면'],[9,'둔촌오륜 방면'],[9,'한성백제 방면']];
const trainOff=(box,src)=>{box.hidden=false;box.innerHTML=`<h2 class="h-sub">올림픽공원역 다음 열차</h2><ul class="shl trl">${OFF.map(([n,w])=>`<li class="off"><span class="t">${lnPill(n)}</span><span>${w}</span><span class="eta">미운행</span></li>`).join('')}</ul>${src?'<p class="cap">출처: 서울시</p>':''}`};
const renderTrain=()=>{const box=$('#train'),km=Math.floor((Date.now()+9*36e5)%864e5/6e4),night=km>=60&&km<330,late=km>=1380||km<330;
 if(night)return trainOff(box,!!(TRAIN&&TRAIN.ok));
 if(!TRAIN||!TRAIN.ok||Date.now()-Date.parse(TRAIN.fetchedAt)>600000){box.hidden=true;return}
 const now=Date.now(),G=new Map();
 for(const t of TRAIN.list){const ln=LINE(t.id),e=ln&&etaOf(t,now);if(!e)continue;
  const way=((t.line.split(' - ')[1]||'').replace(/\s*\(.*$/,'').replace(/방면$/,' 방면').trim())||t.updn,k=t.id+'|'+t.updn;
  if(!G.has(k))G.set(k,{ln,id:t.id,way,ts:[]});G.get(k).ts.push({...e,d:`${t.dest}행${t.exp?' 급행':''}${t.last?' 막차':''}`})}
 const rows=[...G.values()].sort((a,b)=>a.id.localeCompare(b.id)||a.way.localeCompare(b.way)).map(g=>{const ts=g.ts.sort((a,b)=>a.s-b.s).slice(0,2);
  return`<li><span class="t">${lnPill(+g.id-1000)}</span><span>${esc(g.way)}<span class="cap">${[...new Set(ts.map(x=>x.d))].map(esc).join(', ')}</span></span><span class="eta">${ts.map((x,i)=>i?`<span>${x.x}</span>`:`<b>${x.x}</b>`).join('')}</span></li>`}).join('');
 const at=TRAIN.list.map(t=>t.at).sort().pop()||'';
 if(!rows){if(late)return trainOff(box,true);box.hidden=true;return}
 /* 교통약자 모드: 공원 둘레 세 역의 밖과 이어진 엘리베이터 출구(서울교통공사 가동현황·한국승강기안전공단 운행 상태) */
 let acc='';if(P.acc){elvLoad(['올림픽공원','몽촌토성','한성백제']);acc=[['올림픽공원','5호선'],['몽촌토성','8호선'],['한성백제','9호선']].map(([n,l])=>{const r=elvOut(n,l);return r?`${n}역 ${r.exits.join('·')}번 출구${r.broken?' <b class="bad">보수 중</b>':''}`:''}).filter(Boolean).join(' · ');if(acc)acc=`<p class="cap acc">${ACC_IC}<span>엘리베이터 · ${acc}</span></p>`}
 box.hidden=false;box.innerHTML=`<h2 class="h-sub">올림픽공원역 다음 열차</h2><ul class="shl trl">${rows}</ul>${acc}<p class="cap">출처: 서울시${at?` · ${esc(at.slice(11,16))}`:''}</p>`};
/* 걷는 길 앞으로 30분 (KSPO DOME 공연 날)
   걷는 인원(10분) = 방향별 공연 뒤 합 × 10분 몫(2025 공연 날 60일, 출차가 몰리기 시작한 때 기준)
   기준 시각: 종료 감지(주차 10분 6.5% 감소, 시작+60분·예정 끝−45분 뒤) − 15분. 감지 전 = 시작 + 예정 시간 + 25분
   검증: 2025 공연 날 51일 올림픽공원역 시간별 승차 몫 일치 78.4%(감지 기준) vs 60.8%(일정만). 남·북은 아직 검증 전 */
const W30={ker:[21,25,18.8,12.9,8.4,5.3,3.3,2.1,1.3,.8,.5,.3],th:[50,150,250],lv:['여유','보통','약간 혼잡','혼잡'],
 dirs:[['동쪽 · 올림픽공원역',k=>3770*(W30.ker[k]||0)/100],
  ['남쪽 · 남2문·방이동',k=>k<6?340/6:k<12?430/6:0],
  ['북쪽 · 북2문·성내동',k=>k<6?100/6:0]]};
/* 출차 혼잡 알림: 10분 동안 78대 넘게 줄어든 읽기가 5분 간격으로 두 번 이어지면 울림(2026 parking_sum 단위, 2025 120대 × 0.649).
 예전 '10분 6.5% 감소'는 2025 주차 대수(1,600대 안팎)로 정한 비율이라 2026 값(2,900대 안팎)에서는 190대가 되어 늦게 울렸어요(11/27 21:50).
 2025 71저녁(투어 통째로 빼고): 놓침·이른 울림 2/71(예전 10/71), 혼잡 시작 ±20분 79%(예전 73%). analysis/exit_alarm_2025.json */
const w30Fire=(st,run)=>{const e0=st+Math.max(60,run-45),P=PT.filter(r=>r[0]>=st&&r[1]!=null);let c=0;for(const[m,v]of P){const pv=P.find(r=>r[0]>=m-12&&r[0]<=m-8),hit=!!pv&&pv[1]-v>=78;if(m<e0){c=0;continue}c=hit?c+1:0;if(c>=2)return m}return null};
const renderW30=()=>{const box=$('#w30');if(!box)return;const sh=todayShows.find(s=>s.venue==='KSPO DOME');if(!sh||STATE!=='live'){box.hidden=true;return}
 const st=toM(sh.t),run=sh.run||150,fire=w30Fire(st,run),an=fire!=null?fire-20:st+run+25,n=nowC(),t0=Math.floor(n/10)*10;
 if(n<an-60||n>an+120){box.hidden=true;return}
 const cols=[0,10,20,30].map(d=>t0+d),lvl=v=>v>=W30.th[2]?3:v>=W30.th[1]?2:v>=W30.th[0]?1:0;
 box.hidden=false;box.innerHTML=`<h3 class="h-sub">앞으로 30분 · 걷는 길</h3>
 <p class="cap">평소보다 늘어난 걷는 사람 (10분, 예상)</p>
 <table class="w30t"><thead><tr><th scope="col"><span class="sr">방향</span></th>${cols.map((c,i)=>`<th scope="col">${i?'+'+i*10+'분':'지금'}<span>${hm(c)}</span></th>`).join('')}</tr></thead><tbody>${W30.dirs.map(([nm,f])=>`<tr><th scope="row">${nm}</th>${cols.map(c=>{const k=Math.floor((c-an)/10),v=k<0?0:Math.round(f(k)),l=lvl(v);return`<td><i style="background:${LVG[W30.lv[l]]}"></i>${num(v)}<span>${W30.lv[l]}</span></td>`}).join('')}</tr>`).join('')}</tbody></table>`};
const loadTrain=async()=>{try{TRAIN=await getJSON('/api/subway',7000)}catch(e){}renderTrain()};
loadTrain();
setInterval(()=>{if(document.visibilityState==='visible')loadTrain();else renderTrain()},30000);
setInterval(()=>{if(document.visibilityState==='visible')renderW30()},60000);
$('#retry').onclick=()=>{$('#retry').dataset.busy='1';load()};
/* 열어 둔 채로 있어도 최신으로: 1분마다 '지금' 표시, 5분마다 서울시 데이터를 조용히 다시 받아요 */
setInterval(()=>{if(VIEW===TODAY)drawNow();renderTrain()},60000);
/* 5분마다: 오늘 기록, 서울시 인구, 주차를 함께 다시 받아요. 서울시 값이 그대로여도 주차는 바뀌므로 다시 그려요 */
let LASTR=Date.now();
const refresh=async()=>{if(STATE==='pending')return;LASTR=Date.now();loadTrend();
 try{const[c,p]=await Promise.all([getJSON('/api/now',7000).catch(()=>null),getJSON('/api/parking',7000).catch(()=>null)]);let ch=false;
  if(p&&p.ok){PARK=p;ch=true}
  if(c&&c.now&&c.now.lo!=null&&!(STATE==='live'&&c.now.time===N.time)){STATE='live';CITY=c;derive();ch=true}
  if(ch&&STATE==='live'){renderHero();renderView(false);renderPass(false)}
  else if(STATE==='fail'){await loadAG();renderHero()}}catch(e){}};
setInterval(()=>{if(document.visibilityState==='visible')refresh()},300000);
/* 휴대폰에서 다른 앱을 보다 돌아오면 타이머가 멈춰 있었을 수 있어요: 1분 넘게 지났으면 바로 다시 받아요 */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-LASTR>60000)refresh()});
addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.olltimeH>200){const f=document.getElementById('secf');if(f)f.style.height=e.data.olltimeH+'px'}});
/* 오늘 5분 기록(주차·인원): 처음 한 번만이 아니라 5분마다, 그리고 화면으로 돌아올 때 다시 받아요.
   한 번만 받으면 열어 둔 사이 지나간 시간 칸이 '자료 없음'이 되거나 연 시각 값에 멈춰요 */
const loadTrend=()=>getJSON('/api/trend',7000).then(j=>{if(j&&j.ok){RAW=j.list;RAWD=j.day||TODAY}else if(!RAWD)RAWD=TODAY;PT=(j&&j.ok?j.list:[]).filter(r=>r[1]!=null).map(r=>[r[0],r[1]]);
 /* 지난 시간 인원: 서울시가 측정한 시각 기준 (예전 기록은 저장 시각 − 30분) */
 {const seen=new Set();PP=(j&&j.ok?j.list:[]).filter(r=>r[2]!=null&&r[4]).map(r=>[r[5]!=null?r[5]:r[0]-30,r[2],r[3],NLV(r[4])]).filter(r=>!seen.has(r[0])&&seen.add(r[0])).sort((a,b)=>a[0]-b[0])}if(STATE!=='pending')renderView(false);renderW30();const v=(j&&j.ok?j.list:[]).filter(r=>r[1]!=null&&r[0]>=120&&r[0]<=300).map(r=>r[1]).sort((a,b)=>a-b);if(v.length>=6){FLOORP=v[Math.floor(v.length/2)];FLOORD=true;if(STATE==='live')renderHero()}}).catch(()=>{if(!RAWD){RAWD=TODAY;if(STATE!=='pending')renderView(false)}});
loadTrend();
$('#heroH').setAttribute('tabindex','-1');
/* 늦게 들어온 야외 행사: 보던 날과 고르던 공연은 그대로 두고 다시 그려요 */
if(!ONLY&&!FESTOK)FESTP.then(j=>{if(!(j&&j.ok&&Array.isArray(j.list)))return;const cur=P.what==='show'?SHOWS[P.show]:null,v=VIEW;if(!mergeFest(j.list))return;if(cur)P.show=SHOWS.indexOf(cur);derive();if(v>TODAY)setView(v);renderHero();renderView(false);renderQ();renderPass(false)}).catch(()=>{});
await load();
})();
</script>
</body>
</html>

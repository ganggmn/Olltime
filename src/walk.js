/* ── 방문 계획 '산책·운동' 시안(?wv=a) ──────────────────────────────────────────
   src/assemble.py가 app.js의 정해 둔 자리(WALK 표시)에 이 파일을 넣어요. 산책·운동 화면과 첫 화면 큰 문구 제목은 모두에게 보여요.
   - 산책 코스: src/data/walkcourse.json(analysis/access/walkcourse.py, OpenStreetMap 보행로)
   - 공원 안 장소·운영 시간: src/data/walkplaces.json(누리집에서 확인한 날짜와 출처를 같이 둬요. 바뀌면 그 파일만 고쳐요)
   - 공휴일: /api/shows?view=hol(공공데이터포털 특일 정보)을 먼저 쓰고, 못 받으면 walkplaces.json의 예비 목록을 써요
   - 체감온도: feelNow() 한 곳에서만 구해요(첫 화면 문구와 방문 계획이 같은 값을 써요) */
const WPLACE=WALKP.places;
let HOLS=new Set(WALKP.hol.list),HOLAPI=false,MOODK=null,WSTART=null,WSAY=null,KWX=null;
const loadHols=()=>{if(loadHols.p)return;loadHols.p=getJSON('/api/shows?view=hol',6000).then(j=>{if(!(j&&j.ok&&Array.isArray(j.list)&&j.list.length))return;HOLS=new Set(j.list.map(x=>x.d));HOLAPI=true;renderHero();if(P.what!=='show'&&!P.auto)renderPass(false)}).catch(()=>{})};

/* 시각 */
const t2m=t=>+t.slice(0,2)*60+ +t.slice(3,5);
const tTxt=m=>m%60?`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`:`${m/60}시`;
const spanTxt=([o,c])=>o%60||c%60?`${tTxt(o).replace(/시$/,':00')}~${tTxt(c).replace(/시$/,':00')}`:`${o/60}~${c/60}시`;
const wdayOf=d=>d==='none'||!d?TODAY:d;
const dowOf=d=>new Date(d+'T12:00:00+09:00').getDay();
const restDay=d=>HOLS.has(d)||[0,6].includes(dowOf(d));
/* 공원 출입 시간: 걸어서·자전거(지하철·버스로 와서 걷는 경우 포함) 5시, 차 6시부터. 22시 이후엔 공원 안쪽 출입 금지(광장은 24시) */
const PARK_IN=k=>k==='car'||k==='taxi'?360:300,PARK_OUT=1320,PT_FIRST=330; /* 지하철·버스는 첫차(05:30쯤) 전에는 출발하지 않아요 */
/* 출발 시각을 공원 시간에 맞춰요. ride = 공원(역·주차장)까지, w = 공원 안 걷기, stay = 코스 시간(피크닉 60분, 실내 장소 0).
   너무 이르면 들어갈 수 있는 시각으로 늦추고, 22시를 넘기면 그만큼 앞당겨요(지금보다 앞이면 못 감). nowD = 오늘이면 지금, 아니면 null */
const parkFit=(dep,ride,w,stay,k,nowD)=>{const day0=dep-((dep%1440)+1440)%1440,pin=PARK_IN(k);let moved=false;
 if(k==='pt'&&dep-day0<PT_FIRST)dep=day0+PT_FIRST;
 if(dep+ride-day0<pin)dep=Math.ceil((day0+pin-ride)/5)*5;
 const late=dep+ride+w+stay-(day0+PARK_OUT);
 if(late>0){const nd=Math.floor((dep-late)/5)*5;if((nowD==null||nd>=nowD)&&nd+ride-day0>=pin&&!(k==='pt'&&nd-day0<PT_FIRST)){dep=nd;moved=true}else return{off:true,dep}}
 return{dep,moved}};
const SUMMER=d=>{const m=+wdayOf(d).slice(5,7);return m>=5&&m<=9};

/* 공원 안 장소: 그날 여는 시간. {off: 이유} = 쉬는 날, {h: null} = 시간 제한 없음(피크닉장), s = 회차 시작 시각들 */
const placeDay=(p,d)=>{d=wdayOf(d);if(p.k!=='indoor')return{h:null};
 const cd=p.closedDates||[];if(cd.includes(d)||cd.includes(d.slice(5)))return{off:'휴관일'};
 if(p.closedMon&&dowOf(d)===1&&!HOLS.has(d))return{off:'월요일 휴관'};
 if(p.sessions){const s=p.sessions.map(t2m);return{h:[s[0],s[s.length-1]+(p.sessionMin||60)],s}}
 const r=p.restOpen&&restDay(d)&&(!p.restMonths||p.restMonths.includes(+d.slice(5,7)));
 return{h:(r?p.restOpen:p.open).map(t2m)}};
/* arr(분)에 닿으면: go = 그대로 들어가요, at = 이 시각까지 닿게 맞춰요(문 여는 시각, 회차 10분 전), off = 못 들어가요.
   닫기 1시간 전부터는 들어가지 않는 것으로 봐요. arr가 없으면(다른 날) 여는 시각에 맞춰요. */
const placeAt=(p,d,arr)=>{const D=placeDay(p,d);if(D.off)return{off:D.off};if(!D.h)return{go:true};
 if(D.s){const n=D.s.find(t=>arr==null||t>=arr+10);return n!=null?{at:n-10,txt:`${tTxt(n)} 회차에 맞춰 도착해요`}:{off:'오늘 회차가 끝났어요'}}
 const[o,c]=D.h;if(arr==null||arr<o)return{at:o,txt:`문 여는 ${tTxt(o)}에 도착해요`};if(arr<=c-60)return{go:true};return{off:'오늘은 문을 닫았어요'}};
/* 왼쪽 목록 한 줄: st = 오른쪽 짧은 상태, sub = 아래 줄(시간·안내), ord = 늘어놓는 순서(여는 곳 먼저) */
const placeNow=(p,d0)=>{const d=wdayOf(d0),D=placeDay(p,d),today=d0===TODAY&&STATE==='live',tm=today?nowC()%1440:null;
 if(D.off)return{st:'휴관',sub:p.note||'',ord:2};
 if(!D.h)return{st:'',sub:p.note||'',ord:0};
 const hrs=D.s?`${tTxt(D.s[0])}부터 하루 ${D.s.length}회`:spanTxt(D.h),sub=[hrs,p.note].filter(Boolean).join(' · ');
 if(!today)return{st:D.s?`${tTxt(D.s[0])} 첫 회차`:spanTxt(D.h),sub:p.note||'',ord:0};
 if(D.s){const n=D.s.find(t=>t>=tm+10);return n!=null?{st:`다음 회차 ${tTxt(n)}`,sub,ord:0}:{st:'오늘 끝남',sub,ord:1}}
 const[o,c]=D.h;return tm<o?{st:`${tTxt(o)}에 열어요`,sub,ord:0}:tm<=c-60?{st:`${tTxt(c)}까지`,sub,ord:0}:{st:'오늘 끝남',sub,ord:1}};

/* 체감온도(기상청 식): 여름(5~9월) 습구온도 바탕, 겨울(10~4월) 기온 10도 이하·바람 1.3m/s 이상일 때만 */
const feelKMA=(t,rh,v,mon)=>{if(t==null)return null;if(mon>=5&&mon<=9){if(rh==null)return null;const tw=t*Math.atan(.151977*Math.sqrt(rh+8.313659))+Math.atan(t+rh)-Math.atan(rh-1.67633)+.00391838*Math.pow(rh,1.5)*Math.atan(.023101*rh)-4.686035;return -.2442+.55399*tw+.45535*t-.0022*tw*tw+.00278*tw*t+3}
 if(v==null||t>10||v<1.3)return null;const k=Math.pow(v*3.6,.16);return 13.12+.6215*t-11.37*k+.3965*k*t};
/* 서울시가 체감온도를 주면 그 값, 없으면 기상청 식 */
const feelNow=()=>!N||N.temp==null?null:N.feel!=null?N.feel:feelKMA(N.temp,N.hum??null,N.wind??null,+TODAY.slice(5,7));
/* 산책 판단: 비·눈이 오거나 체감 경고 이상 = stop, 주의 = 짧은 길, 여름 관심 = 그늘 먼저 */
const wjudge=()=>{const mon=+TODAY.slice(5,7),f=feelNow(),sum=mon>=5&&mon<=9,lv=f==null?'':sum?(f>=38?'위험':f>=35?'경고':f>=33?'주의':f>=31?'관심':''):(f<-45?'위험':f<-25?'경고':f<-10?'주의':'관심');
 const rain=!!N.ptype&&N.ptype!=='없음',k=rain||lv==='위험'||lv==='경고'?'stop':lv==='주의'?'short':lv==='관심'?(sum?'shade':'short'):'all';return{f,lv,sum,rain,k}};

/* 첫 화면 큰 제목(시안): 오늘 문구. 맞는 문구가 없으면 원래 제목 '지금 ○○'을 그대로 둬요. t의 | 자리에서 줄을 바꿔요.
   - 나들이를 권하는 문구(산책·실내 구경·피크닉·잠깐 걷기)는 5~21시에만(공원은 걸어서 5시부터 들어갈 수 있어요)
   - 눈 소식이 있으면 '커피 한 잔 어때요?'(가볍게 권하는 말), 다른 문구가 맞지 않는 주말·공휴일은 '맘껏 휴식'
   k = '계획 짜기'를 누르면 펼칠 오늘 산책·운동 목록(all·short·indoor·picnic, 없으면 버튼은 원래대로) */
const moodLine=()=>{const busyL=l=>LVN[l]>=2,soon=CITY.fcst.filter(f=>f[0]>NOWM&&f[0]<=NOWM+120),busy=busyL(N.lvl)||soon.some(f=>busyL(f[3]));
 const big=todayShows.filter(s=>!s.small),lastEnd=Math.max(-1,...big.map(s=>pred(s).end)),showOn=big.length>0&&NOWM<lastEnd+30; /* 작은 공연장 공연만으로는 혼잡하다고 말하지 않아요 */
 if(showOn&&(busy||N.lvl!=='여유'))return{t:'오늘은 공연 일정으로|혼잡해요',k:null};
 if(busy)return{t:'오늘은 혼잡하니|안전에 유의하세요',k:null};
 const key=TODAY.replace(/-/g,''),w2=(N.wfc||[]).filter(f=>{const m=(f[0].slice(0,8)===key?0:1440)+(+f[0].slice(8,10))*60+(+f[0].slice(10,12));return f[0].slice(0,8)>=key&&m>NOWM&&m<=NOWM+120});
 const pts=[N.ptype||'',...w2.map(f=>f[2])],snow=pts.some(p=>/눈/.test(p)&&!/비|빗/.test(p)),wet=pts.some(p=>p&&p!=='없음');
 const rest=()=>restDay(TODAY)?{t:'오늘은 맘껏|휴식을 즐겨봐요',k:'all'}:null;
 if(snow)return{t:'오늘은 눈이 내려요|커피 한 잔 어때요?',k:'indoor'};
 if(NOWM<300||NOWM>=1260)return rest();
 if(wet)return WPLACE.some(p=>p.k==='indoor'&&placeAt(p,TODAY,NOWM).go)?{t:'오늘은 실내 구경하기|좋은 날이에요',k:'indoor'}:rest();
 /* 체감 영하 10도 아래: 실내 구경할 곳이 열려 있으면 실내, 아니면 휴식 문구(비 올 때와 같게) */
 {const fc=feelNow()??N.temp;if(fc!=null&&fc<=-10)return WPLACE.some(p=>p.k==='indoor'&&placeAt(p,TODAY,NOWM).go)?{t:'오늘은 많이 추워요|실내 구경 어때요?',k:'indoor'}:rest()}
 if(showOn)return{t:'오늘은 잠깐|걷는 거 어때요?',k:'short'};
 const J=wjudge(),air=!N.air||N.air==='좋음'||N.air==='보통',mo=+TODAY.slice(5,7),f=feelNow()??N.temp,ts=[f,...w2.map(x=>x[1])].filter(t=>t!=null),mild=ts.length>0&&ts.every(t=>t>=15&&t<=24);
 if(!air)return WPLACE.some(p=>p.k==='indoor'&&placeAt(p,TODAY,NOWM).go)?{t:'오늘은 미세먼지가 나빠요|실내 구경 어때요?',k:'indoor'}:{t:'오늘은 미세먼지가 나빠요|산책은 짧게 다녀오세요',k:'short'};
 if(HOLS.has(TODAY)&&mo>=3&&mo<=8&&air&&mild)return{t:'오늘은 공휴일이에요|피크닉 어때요?',k:'picnic'};
 if(N.lvl==='여유'&&air&&J.k!=='stop'){const pf=PKB.some(b=>b[2]===1&&b[0]<=NOWM+120&&b[1]>NOWM)||(PARK&&PARK.sum>=PCAP0*.9);
  return{t:pf?'산책하기 좋은 날이에요|주차장은 만차가 예상돼요':'오늘은 여유롭게|산책하기 좋은 날이에요',k:J.k==='short'?'short':'all'}}
 return rest()};
/* 첫 화면에 그리기. 주차 만차 예상(PKB)을 그린 뒤에도 한 번 더 불러요 */
const paintMood=()=>{if(STATE!=='live')return;const md=moodLine();MOODK=md?md.k:null;if(md)$('#heroH').innerHTML=md.t.split('|').map(esc).join('<br>');$('#heroLead').hidden=true;loadHols()};

/* 산책 코스: off가 있는 코스(몽촌둘레길·역사문화길·토성언덕길)는 거리·시간·난이도를 올림픽공원 보행정보안내 값(서울시 UD 가이드북 2022)으로 써요.
   교통약자 모드에는 안내판 난이도가 '쉬움'만인 코스만 보여요. 그늘 = 7월 한낮(11~16시) 나무 그림자에 드는 길 비율(%, Meta·WRI 나무 높이 지도) */
const WCOURSE=(typeof WALKC!=='undefined'&&WALKC?WALKC.courses:[]).map(c=>{const o=c.off;return{...c,from:c.frm,mr:c.m,m:o?o.m:c.m,min:o?o.min:Math.round(c.m/67),sf:!!o&&Math.max(...o.lv)===1&&!c.steps}});
const m2ll=(x,y)=>[4.023183991e-10*x-1.6387396096e-05*y+37.52581919507,2.059083523e-05*x+5.0316639e-10*y+127.11182349174];
const nearLot=(x,y)=>{const d=(q,a,b)=>Math.hypot(q[0]-a,q[1]-b),L=LOTS.slice().sort((a,b)=>d(a,x,y)-d(b,x,y))[0],G=GATES.filter(g=>g[3]).sort((a,b)=>d([a[1],a[2]],L[0],L[1])-d([b[1],b[2]],L[0],L[1]))[0];return{lot:L,gate:G[0]}};
const DIR8=['북','북동','동','남동','남','남서','서','북서'];
const r10=m=>Math.max(10,Math.round(m/10)*10).toLocaleString('ko-KR');
/* 코스 길 안내: 갈림길에서 꺾는 쪽·방향(8방위)·거리, 가까운 이름(지도 이름표·출입문) */
const wguide=c=>{const near=q=>{let best=null,bd=50;for(const o of c.stops||[]){const dd=Math.hypot(o[1]-q[0],o[2]-q[1]);if(dd<bd){bd=dd;best=o[0]}}if(best)return best;bd=70;for(const o of [...PL.map(x=>[x[0],x[1],x[2]]),...GATES.map(x=>[x[0],x[1],x[2]])]){const dd=Math.hypot(o[1]-q[0],o[2]-q[1]);if(dd<bd){bd=dd;best=o[0]}}return best};
 const k=c.m/c.mr,f=c.min/(c.mr/67);let t=0;return c.g.map(([tn,d,m0,x,y])=>{const m=m0*k,pre=`${tn<0?'왼쪽으로 꺾어 ':tn>0?'오른쪽으로 꺾어 ':''}${DIR8[d]}쪽으로 `,r={t,m,pre,txt:`${pre}약 ${r10(m)}m`,lm:near([x,y])};t+=m0/67*f;r.te=t;return r})};

/* 왼쪽 칸: 산책 코스 / 공원 안 장소 */
const CATS=d=>[['all','전체'],['short','짧은 길'],...(SUMMER(d)?[['shade','그늘길']]:[]),['water','호숫길'],['flat','계단 없는 길'],['indoor','실내 구경'],['picnic','피크닉']];
const isPlaceCat=k=>k==='indoor'||k==='picnic';
const inCat=(c,k)=>k==='all'||(k==='short'?c.m<=1000:k==='shade'?c.shade>=50:k==='flat'?!c.steps:c.water>=30);
const courseList=()=>{const K=P.day===TODAY&&STATE==='live'&&N&&N.temp!=null?wjudge().k:'all';
 const L=WCOURSE.map((c,i)=>({c,i})).filter(o=>!P.acc||o.c.sf),sc=o=>(K==='shade'?-o.c.shade*1000:0)+(K==='short'||K==='stop'?o.c.m:0)+(K==='all'?-o.c.m/10:0),R=L.slice().sort((a,b)=>sc(a)-sc(b));
 let V=R.filter(o=>inCat(o.c,P.wcat));if(P.wsort==='near')V=V.slice().sort((a,b)=>a.c.m-b.c.m);else if(P.wsort==='far')V=V.slice().sort((a,b)=>b.c.m-a.c.m);return V};
/* 실내 구경·피크닉: 닫힌 곳도 빼지 않고 상태와 함께 보여요(여는 곳 먼저) */
const placeList=()=>WPLACE.map((p,i)=>({p,i,s:placeNow(p,P.day)})).filter(o=>o.p.k===P.wcat).sort((a,b)=>a.s.ord-b.s.ord);
/* 그리기 전에 고른 코스·장소를 먼저 정해요(목록에 없으면 첫 번째). 그래서 화면을 두 번 그릴 일이 없어요 */
const walkPick=()=>{P.wcat=P.wcat||'all';P.wsort=P.wsort||'rec';if(!CATS(P.day).some(([k])=>k===P.wcat))P.wcat='all';
 if(isPlaceCat(P.wcat)){const L=placeList();P.course=null;if(!L.some(o=>o.i===P.place))P.place=L[0]?L[0].i:null}
 else{const V=courseList();P.place=null;if(!V.some(o=>o.i===P.course))P.course=V[0]?V[0].i:null}};
const walkDest=()=>{const q=P.place!=null?[WPLACE[P.place].x,WPLACE[P.place].y]:P.course!=null&&WCOURSE[P.course]?WCOURSE[P.course].pts[0]:null;if(!q)return null;
 const near=STN.slice().sort((a,b)=>Math.hypot(a[3]-q[0],a[4]-q[1])-Math.hypot(b[3]-q[0],b[4]-q[1]))[0][0].replace(/역$/,'');
 return{dest:m2ll(q[0],q[1]),name:P.place!=null?WPLACE[P.place].n:WCOURSE[P.course].from,near:[near]}};
const walkLeft=()=>{const head=`<p class="psec" role="heading" aria-level="3">산책 코스</p><div class="wcat" role="group" aria-label="코스 종류">${CATS(P.day).map(([k,n])=>`<button type="button" data-wc="${k}" aria-pressed="${P.wcat===k}">${n}</button>`).join('')}</div>`;
 if(isPlaceCat(P.wcat)){const L=placeList(),ck=WALKP.checked;
  return head+`<div class="wsort"><span>${L.length}곳</span></div><ul class="wcl">${L.map(o=>`<li><button type="button" class="wc${o.i===P.place?' on':''}" data-p="${o.i}" aria-pressed="${o.i===P.place}"><span class="wcn">${esc(o.p.n)}</span><span class="wcm">${esc(o.s.st)}</span>${o.s.sub?`<span class="wcs">${esc(o.s.sub)}</span>`:''}</button></li>`).join('')}</ul><p class="wsrc">운영 정보 출처(${ck.slice(0,4)}년 ${+ck.slice(5,7)}월 ${+ck.slice(8,10)}일 확인): ${L.map(o=>`<a href="${o.p.src}" target="_blank" rel="noopener">${esc(o.p.n)}</a>`).join(' · ')}</p>`}
 const V=courseList(),badge=P.wsort==='rec'&&P.wcat==='all';
 return head+`<div class="wsort"><span>${V.length}개</span><label><select id="wsort" aria-label="정렬">${[['rec','추천순'],['near','짧은 순'],['far','긴 순']].map(([k,n])=>`<option value="${k}"${P.wsort===k?' selected':''}>${n}</option>`).join('')}</select>${ic('chevron-down')}</label></div><ul class="wcl">${V.map((o,k)=>`<li><button type="button" class="wc${o.i===P.course?' on':''}" data-c="${o.i}" aria-pressed="${o.i===P.course}"><span class="wcn">${esc(o.c.n)}${badge&&!k?'<em>추천</em>':''}</span><span class="wcm">${(o.c.m/1000).toFixed(1)}km · 약 ${o.c.min}분</span></button></li>`).join('')||'<li class="lbl" style="padding:16px 0">이 조건에 맞는 코스 없음</li>'}</ul>${WCOURSE.some(c=>c.off)?`<p class="wsrc">${WCOURSE.filter(c=>c.off).map(c=>esc(c.n)).join('·')}의 거리·시간·난이도 출처: 서울특별시 「<a href="https://news.seoul.go.kr/culture/archives/525100" target="_blank" rel="noopener">보행정보 안내환경 유니버설디자인 가이드북</a>」(2022), 공공누리 제4유형</p>`:''}`};

/* 가운데 칸: 도착 정보. dep = 서울시 예보로 정한 출발 시각(다른 날이면 없음).
   장소는 운영 시간에 맞춰 출발 시각을 다시 정해요(문 열기 전이면 여는 시각, 회차면 회차 10분 전에 닿게) */
const walkPass=({org,C,m,dep})=>{const PLc=P.place!=null?WPLACE[P.place]:null,c=PLc?{pts:[[PLc.x,PLc.y]],from:PLc.n,n:PLc.n}:WCOURSE[P.course],k=m.k,st0=c.pts[0],pl=l=>lineP(l.line),xp=l=>l.exp?'<span class="xp">급행</span>':'';
 const wkTo=(x,y)=>Math.max(2,Math.round(Math.hypot(x-st0[0],y-st0[1])*3.5/67));
 /* 공원까지(ride) + 공원 안 걷기(w) */
 let ride,w,arrTxt,S_=null,NL=null;
 if(k==='pt'&&C.t){const t=C.t,tN=TR.name(t.to);S_=STN.find(x=>x[0]===tN+'역');w=S_?wkTo(S_[3],S_[4]):t.walk;ride=t.min-t.walk;arrTxt=`${tN}역 도착`}
 else{NL=k==='car'?nearLot(st0[0],st0[1]):null;w=NL?wkTo(NL.lot[0],NL.lot[1]):5;ride=m.min;arrTxt=k==='car'?`${NL.gate} 쪽 주차장 도착`:'올림픽공원 도착'}
 WSTART=S_?{name:S_[0],x:S_[3],y:S_[4]}:NL?{name:`${NL.gate} 쪽 주차장`,x:NL.lot[0],y:NL.lot[1]}:null;
 const today=P.day===TODAY&&STATE==='live',nowD=Math.ceil(nowC()/5)*5;let msg='혼잡하지 않아요',off=null;
 if(PLc){const base=dep!=null?dep:today?nowD:null,A=placeAt(PLc,P.day,base!=null?(base+ride+w)%1440:null);
  if(A.off)off=A.off;else if(A.at!=null){dep=r5(A.at-ride-w);if(today&&dep<nowD)dep=nowD;msg=A.txt}else if(dep==null&&today)dep=nowD}
 /* 오늘인데 출발 시각이 이미 지났으면 지금 출발로 */
 if(today&&dep!=null&&dep<nowD)dep=nowD;
 /* 공원 출입 시간에 맞추기 */
 if(!off&&dep!=null){const F=parkFit(dep,ride,w,PLc?(PLc.k==='picnic'?60:0):c.min,k,today?nowD:null);if(F.off)off='공원 안쪽은 22시까지 들어갈 수 있어요';else{/* 첫차·출입 시각 때문에 늦춰졌으면 문구도 실제 도착 시각으로 */if(F.dep>dep&&PLc&&msg!=='혼잡하지 않아요')msg=`${hm(F.dep+ride+w)}에 도착해요`;dep=F.dep;if(F.moved&&!PLc)msg='22시 전에 코스를 마쳐요'}}
 const wx=today&&N.temp!=null?(()=>{const J=wjudge(),rain=J.rain;return`<div class="wx1">${ic(rain?'umbrella':'thermometer')}<span><b>${num1(N.temp)}°</b><i>${rain?esc(N.ptype):'비 없음'}${J.f!=null?` · 체감 ${num1(J.f)}°`:''}</i></span></div>`})():'';
 const offT=off==='월요일 휴관'?'월요일은 문을 닫아요':off==='휴관일'?'이날은 문을 닫아요':off||'시간 제한 없이 이용할 수 있어요';
 /* 화면 읽기 프로그램용 요약: 화면에 보이는 출발 시각·문구와 같게 */
 WSAY=off||dep==null?`${c.n}. ${offT}.`:`${c.n}. ${hm(dep)} ${org} 출발${msg==='혼잡하지 않아요'?'':', '+msg}. ${MODE[k][0]} ${dur(m.min)}.`;
 if(off||dep==null)return`<p class="psec" role="heading" aria-level="3">도착 정보</p><div class="pbig"><div class="pbl"><b class="pof">${off?(/휴관/.test(off)?'휴관':'마감'):'언제든'}</b><p class="pmsg">${esc(offT)}</p></div>${wx}</div>${modeRows(C.M,k)}${off?`<p class="prt">${PLc?'다른 날짜나 다른 곳을 골라 주세요':/22시/.test(off)?'더 짧은 코스나 다른 이동수단, 다른 날짜를 골라 주세요':'더 짧은 코스나 다른 날짜를 골라 주세요'}</p>`:''}`;
 const t0=dep+ride+w;let R_;
 if(k==='pt'&&C.t){const t=C.t,L=t.legs;R_=[[dep,`${org} 출발`,'','',L[0]?pl(L[0]):'',L[0]?xp(L[0]):''],...L.slice(1).map((l,n)=>[dep+L[n].t1,`${l.from}역 환승`,'','soft',pl(l),xp(l)]),[dep+ride,arrTxt,'','soft'],[null,`도보 약 ${w}분`,'','wk']]}
 else R_=[[dep,`${org} 출발`,`${MODE[k][0]} ${dur(m.min)}`,''],[dep+ride,arrTxt,'','soft'],[null,`도보 약 ${w}분`,'','wk']];
 if(PLc){const D=placeDay(PLc,P.day),hrs=D.s?'':D.h?spanTxt(D.h):'';R_.push([t0,`${c.n} 도착`,[PLc.desc,hrs,PLc.note].filter(Boolean).join(' · '),''])}
 else{const G=wguide(c);R_.push([t0,`${c.from}에서 ${c.n} 시작`,'','']);let buf=[],bm=0,last=c.from;const fl=()=>{if(buf.length)R_.push([null,buf.join(' → '),`약 ${r10(bm)}m 걷기`,'wkd']);buf=[];bm=0};
  if(c.sp){const kk=c.m/c.mr,SP=c.sp.map(([n,d])=>[n,d*kk]);let cum=0,j=0;G.forEach(g=>{let used=0;const end=cum+g.m;
    while(j<SP.length&&SP[j][1]<end){const d=SP[j][1]-cum-used;if(d>=15){buf.push(used?`이어서 약 ${r10(d)}m`:`${g.pre}약 ${r10(d)}m`);bm+=d;used+=d}fl();R_.push([t0+Math.round(SP[j][1]*c.min/c.m),`${SP[j][0]} 근처`,'','soft']);j++}
    const rest=g.m-used;if(!used)buf.push(g.txt),bm+=g.m;else if(rest>=15)buf.push(`이어서 약 ${r10(rest)}m`),bm+=rest;cum=end});fl()}
  else G.forEach((g,n)=>{buf.push(g.txt);bm+=g.m;const end=n===G.length-1;if(end||(g.lm&&g.lm!==last)){fl();if(!end){R_.push([t0+Math.round(g.te),`${g.lm} 근처`,'','soft']);last=g.lm}}});
  R_.push([t0+c.min,`${c.to||c.from} 도착`,`${c.to?'편도':'한 바퀴'} ${(c.m/1000).toFixed(1)}km`,''])}
 const[m1,m2]=msg==='혼잡하지 않아요'?['에 나서면','혼잡하지 않아요']:['에 나서면',msg];
 return`<p class="psec" role="heading" aria-level="3">도착 정보</p><div class="pbig"><div class="pbl${/^1/.test(hm(dep))?' d1':''}"><b>${hm(dep)}</b><p class="pmsg"><span>${m1}</span> <span>${esc(m2)}</span></p></div>${wx}</div>${modeRows(C.M,k)}${m.txt&&k!=='pt'?`<p class="prt">${esc(m.txt)}</p>`:''}${ptl(R_,true)}${PLc&&PLc.links?`<p class="plk">${PLc.links.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}${ic('external-link')}</a>`).join('')}</p>`:''}`};
const num1=v=>(Math.round(v*10)/10).toLocaleString('ko-KR');
/* 공연 날 날씨: 공연장 쪽 도착 시각의 예보. 서울시 예보(앞으로 24시간)에 없으면 기상청 단기예보(오늘부터 닷새, /api/shows?view=wx).
   둘 다 없고 오늘 1시간 안이면 지금 날씨 */
const loadKwx=()=>{if(loadKwx.p)return;loadKwx.p=getJSON('/api/shows?view=wx',8000).then(j=>{if(!(j&&j.ok&&Array.isArray(j.list)&&j.list.length))return;KWX=j.list;if(STATE==='fail')renderHero();if(P.what==='show'&&!P.auto)renderPass(false)}).catch(()=>{})};
const wxAt=(day,min)=>{const key=day.replace(/-/g,''),near=(L,lim)=>{const F=(L||[]).filter(f=>f[0].slice(0,8)===key&&f[1]!=null).map(f=>[Math.abs((+f[0].slice(8,10))*60+(+f[0].slice(10,12))-min),f]).sort((a,b)=>a[0]-b[0])[0];return F&&F[0]<=lim?F[1]:null};
 const f=near(N.wfc,60)||near(KWX,90);if(!f&&!KWX)loadKwx();
 let t,pt,lab='';if(f){t=f[1];pt=f[2];lab=`${+f[0].slice(8,10)}시 예보 · `}else if(day===TODAY&&STATE==='live'&&N.temp!=null&&Math.abs(min-NOWM)<=60){t=N.temp;pt=N.ptype}else return'';
 const rain=!!pt&&pt!=='없음';return`<div class="wx1">${ic(rain?'umbrella':'thermometer')}<span><b>${num1(t)}°</b><i>${lab}${rain?esc(pt):'비 없음'}</i></span></div>`};
/* 대체 모드(서울시 자료 없음)의 날씨 칸: 지금 시각에 가장 가까운 기상청 단기예보(90분 안). 없으면 받아 오고 그동안은 '연결 안 됨' */
const fbWx=()=>{if(!KWX){loadKwx();return''}const key=TODAY.replace(/-/g,''),f=KWX.filter(x=>x[0].slice(0,8)===key&&x[1]!=null).map(x=>[Math.abs((+x[0].slice(8,10))*60+(+x[0].slice(10,12))-NOWM),x]).sort((a,b)=>a[0]-b[0])[0];
 if(!f||f[0]>90)return'';const[w,t,pt]=f[1];return[`${num1(t)}도`,pt&&pt!=='없음'?pt:'',`${+w.slice(8,10)}시 예보`].filter(Boolean).map(x=>`<span class="nw">${esc(x)}</span>`).join(' · ')};
/* 오른쪽 지도: 코스(또는 장소)와, 역·주차장에서 코스 시작점까지 */
const walkMap=S=>{if(P.place!=null){const q=WPLACE[P.place];S.course=[[q.x,q.y]];S.ctxt=q.n}else if(P.course!=null&&WCOURSE[P.course]){const c=WCOURSE[P.course];S.course=c.pts;S.ctxt=`${c.n} 출발`}S.wst=S.course&&P.org!==null?WSTART:null};

/* 종류 탭: 한 줄로 두고 옆으로 밀어 봐요(터치·트랙패드는 그대로, 마우스는 끌기). 양끝에 더 있으면 흐리게 */
const wcatFade=w=>{const more=w.scrollWidth>w.clientWidth+2;w.classList.toggle('mv',more);w.classList.toggle('fl',more&&w.scrollLeft>2);w.classList.toggle('fr',more&&w.scrollLeft+w.clientWidth<w.scrollWidth-2)};
const wcatFit=()=>{const w=$('#pshow .wcat');if(!w)return;const b=w.querySelector('[aria-pressed=true]');if(b)w.scrollLeft=Math.max(0,b.offsetLeft-(w.clientWidth-b.offsetWidth)/2);wcatFade(w)};
{let dg=null;
 $('#pshow').addEventListener('pointerdown',e=>{const w=e.target.closest('.wcat');if(!w||e.pointerType!=='mouse'||e.button!==0||w.scrollWidth<=w.clientWidth)return;dg={w,x:e.clientX,s:w.scrollLeft,moved:false}});
 addEventListener('pointermove',e=>{if(!dg)return;const dx=e.clientX-dg.x;if(!dg.moved&&Math.abs(dx)>4){dg.moved=true;dg.w.classList.add('dr')}if(dg.moved){dg.w.scrollLeft=dg.s-dx;wcatFade(dg.w)}});
 addEventListener('pointerup',()=>{if(!dg)return;const moved=dg.moved;dg.w.classList.remove('dr');dg=null;if(moved){const stop=ev=>{ev.stopPropagation();ev.preventDefault()};addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>removeEventListener('click',stop,true),0)}});
 $('#pshow').addEventListener('scroll',e=>{if(e.target.classList&&e.target.classList.contains('wcat'))wcatFade(e.target)},true);
 addEventListener('resize',()=>{const w=$('#pshow .wcat');if(w)wcatFade(w)})}

/* 누르기 */
$('.h-t .acts a.btn').addEventListener('click',()=>{if(!(STATE==='live'&&MOODK))return;P.auto=false;P.day=TODAY;P.what='walk';P.mode=null;P.course=null;P.place=null;
 P.wcat=MOODK;renderQ();renderPass(false)});
$('#pshow').addEventListener('click',e=>{const k=e.target.closest('[data-wc]');if(k){P.wcat=k.dataset.wc;P.course=null;P.place=null;renderPass(false);return}
 const b=e.target.closest('.wc');if(!b)return;if(b.dataset.p!=null)P.place=+b.dataset.p;else P.course=+b.dataset.c;renderPass(true)});
$('#pshow').addEventListener('change',e=>{if(e.target.id==='wsort'){P.wsort=e.target.value;P.course=null;renderPass(false)}});

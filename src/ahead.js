/* ── 공연 날 미리 보기 예상 ──────────────────────────────────────────
   src/assemble.py가 app.js의 정해 둔 자리(AHEAD 표시)에 이 파일을 넣어요. 표는 data/ahead.json(analysis/ahead_preview.mjs가 만들어요).
   예상 = 새벽 바닥 + 공연 없는 같은 종류 날의 모양(bg) + KSPO DOME 공연 몫 + 작은 공연 몫(둘 다 시작 시각에 맞춘 모양)
   작은 공연 몫(T.small): 올림픽홀·티켓링크 라이브 아레나 표 1,000장마다 늘어나는 양(2025년에 배움, analysis/small_shows_2025.py) × 그 공연장의 평소 판매.
   우리금융아트홀·뮤즈라이브는 2025년 기록에서 따로 늘어나는 양이 보이지 않아 더하지 않아요.
   축제 몫(T.fest): 88잔디마당 야외 행사. 가장 최근에 열린 같은 축제의 같은 요일에 늘어난 사람 수(없으면 여러 축제의 평균)를 시각 그대로 더해요.
   주차는 2025년 축제들의 평균. 둘째 날부터는 전날 실제로 늘어난 몫과 반반(analysis/outdoor_events.mjs). 축제 날 돔 공연 몫은 평균만 써요.
   돔 공연 몫: 끝난 같은 공연 날이 있으면 '최근 공연들의 평균(판매 매수를 알면 그 크기로)'과 '그 공연 날의 실제 곡선'을 반반,
   없으면(첫날) 최근 공연들의 평균만 써요. 날 종류: wk 월~목, fri 금, hol 토·일·공휴일. 시간 단위는 분, 곡선은 20분 간격 */
const AHD=(()=>{const N=72,TN=36,med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n?n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2:null};
 /* 20분 간격 표를 이어 읽기. 하루를 넘기면 다음 날 새벽 모양 */
 const bgAt=(a,m)=>{const x=((m%1440)+1440)%1440/20,i=Math.floor(x),f=x-i;return a[i]*(1-f)+a[(i+1)%N]*f};
 /* 저장된 5분 기록 → [분, 값]. 사람 수는 서울시가 측정한 시각과 범위의 가운데 값 */
 const cars=l=>l.filter(r=>r[1]!=null).map(r=>[r[0],r[1]]);
 const ppl=l=>{const s=new Set();return l.filter(r=>r[2]!=null).map(r=>[r[5]!=null?r[5]:r[0]-30,(r[2]+r[3])/2]).filter(r=>!s.has(r[0])&&s.add(r[0]))};
 /* 새벽 바닥(02:00~04:30): 주차는 '실제 − 모양'의 가운데 값, 사람 수는 실제의 가운데 값. 3개가 안 되면 null */
 const floor=(l,k,T)=>{const dawn=p=>p.filter(r=>r[0]>=120&&r[0]<=270),c=dawn(cars(l)),p=dawn(ppl(l));return{car:c.length>=3?med(c.map(([m,v])=>v-bgAt(T.bg[k].car,m))):null,ppl:p.length>=3?med(p.map(r=>r[1])):null}};
 const curve=(a,x)=>{const i=x/20+TN;if(!(i>=0&&i<=TN*2))return 0;const j=Math.min(TN*2-1,Math.floor(i));return a[j]+(a[j+1]-a[j])*(i-j)};
 /* 작은 공연 몫: S = [{v:공연장, st:시작 분}] */
 const small=(T,q,S,m)=>(S||[]).reduce((a,s)=>a+(T.small&&T.small.size[s.v]||0)*(T.small?curve(T.small[q],m-s.st):0),0);
 /* 돔 공연 때문에 늘어난 몫: 시작 시각 앞뒤 12시간, 20분 간격. 작은 공연 몫은 빼고, 기록이 없는 칸은 null */
 const excess=(l,k,st,T,q,fl,S)=>{const P=q==='car'?cars(l):ppl(l),g=[];if(fl==null)return null;
  for(let i=0;i<N;i++){const t=i*20,v=P.filter(r=>Math.abs(r[0]-t)<=10).map(r=>r[1]);if(v.length)g.push([t,med(v)-fl-T.bg[k][q][i]-small(T,q,S,t)])}
  if(g.length<2)return null;
  return Array.from({length:TN*2+1},(_,j)=>{const x=st+(j-TN)*20;if(x<g[0][0]||x>g[g.length-1][0])return null;let i=1;while(i<g.length-1&&g[i][0]<x)i++;const[a,u]=g[i-1],[b,w]=g[i];return u+(w-u)*(x-a)/(b-a)})};
 /* 축제 몫: 5시 30분부터 한 시간마다 19칸. 전날 기록에서는 새벽 바닥·평소 모양·돔 평균·작은 공연을 뺀 나머지 */
 const FN=19,hrAt=(a,m)=>{const x=Math.max(0,Math.min(FN-1,(m-330)/60)),i=Math.min(FN-2,Math.floor(x));return a[i]+(a[i+1]-a[i])*(x-i)};
 const festEx=(p,T,q)=>{const fl=floor(p.list,p.k,T)[q],P=q==='car'?cars(p.list):ppl(p.list);if(fl==null)return null;
  return Array.from({length:FN},(_,i)=>{const t=330+i*60,v=P.filter(r=>Math.abs(r[0]-t)<=15).map(r=>r[1]);return v.length?med(v)-fl-bgAt(T.bg[p.k][q],t)-(p.st==null?0:curve(T[q].m,t-p.st))-small(T,q,p.small,t):null})};
 const festOf=(T,n)=>(T.fest?T.fest.ev:[]).find(e=>new RegExp(e.re,'i').test(n||''))||null;
 const fest=(f,T,q)=>{const e=festOf(T,f.name),a=q==='ppl'&&e&&e.ppl[f.wd]||T.fest[q],y=f.prev?festEx(f.prev,T,q):null;return y?a.map((v,i)=>y[i]==null?v:(v+y[i])/2):a};
 /* o: {k,st(돔 공연이 없으면 null),floor:{car,ppl},prev:{list,k,st,small}|null,sales,small,fest:{name,wd(요일),prev:{list,k,st,small}|null}|null}. 05:00부터 다음 날 02:00까지 10분 간격 */
 const run=(o0,T)=>{const o=o0.fest&&T.fest?{...o0,prev:null,sales:null}:{...o0,fest:null},out={},pf=o.prev?floor(o.prev.list,o.prev.k,T):null;
  for(const q of['car','ppl']){const Q=T[q],sz=o.prev&&o.sales?Math.max(T.sales[0],Math.min(T.sales[2],o.sales))-T.sales[1]:0,avg=Q.m.map((v,i)=>v+Q.b[i]*sz/1000);
   const y=o.prev?excess(o.prev.list,o.prev.k,o.prev.st,T,q,pf[q],o.prev.small):null,e=y?avg.map((v,i)=>(v+(y[i]==null?Q.m[i]:y[i]))/2):Q.m;
   const fs=o.fest?fest(o.fest,T,q):null,ex=t=>(o.st==null?0:curve(e,t-o.st))+small(T,q,o.small,t)+(fs?hrAt(fs,t):0),fl=o.floor&&o.floor[q]!=null?o.floor[q]:T.floor[q],last=ex(1420);
   out[q]=[];for(let t=300;t<=1560;t+=10)out[q].push(Math.max(0,Math.round(fl+bgAt(T.bg[o.k][q],t)+(t>1420?last*Math.max(0,1-(t-1420)/100):ex(t)))))}
  return out};
 /* 서울시 인구 → 단계. 2026년 11월 22일~12월 22일 서울시가 함께 낸 범위와 단계에서 읽은 경계 */
 const lv=v=>v>=14000?3:v>=13000?2:v>=12000?1:0;
 return{bgAt,floor,excess,small,festEx,festOf,run,lv,med}})();

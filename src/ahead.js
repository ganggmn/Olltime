/* ── 공연 날 미리 보기 예상 ──────────────────────────────────────────
   src/assemble.py가 app.js의 정해 둔 자리(AHEAD 표시)에 이 파일을 넣어요. 표는 data/ahead.json(analysis/ahead_preview.mjs가 만들어요).
   예상 = 새벽 바닥 + 공연 없는 같은 종류 날의 모양(bg) + 공연 때문에 늘어나는 몫(시작 시각에 맞춘 모양)
   늘어나는 몫: 끝난 같은 공연 날이 있으면 '최근 공연들의 평균(판매 매수를 알면 그 크기로)'과 '그 공연 날의 실제 곡선'을 반반,
   없으면(첫날) 최근 공연들의 평균만 써요. 날 종류: wk 월~목, fri 금, hol 토·일·공휴일. 시간 단위는 분, 곡선은 20분 간격 */
const AHD=(()=>{const N=72,TN=36,med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n?n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2:null};
 /* 20분 간격 표를 이어 읽기. 하루를 넘기면 다음 날 새벽 모양 */
 const bgAt=(a,m)=>{const x=((m%1440)+1440)%1440/20,i=Math.floor(x),f=x-i;return a[i]*(1-f)+a[(i+1)%N]*f};
 /* 저장된 5분 기록 → [분, 값]. 사람 수는 서울시가 측정한 시각과 범위의 가운데 값 */
 const cars=l=>l.filter(r=>r[1]!=null).map(r=>[r[0],r[1]]);
 const ppl=l=>{const s=new Set();return l.filter(r=>r[2]!=null).map(r=>[r[5]!=null?r[5]:r[0]-30,(r[2]+r[3])/2]).filter(r=>!s.has(r[0])&&s.add(r[0]))};
 /* 새벽 바닥(02:00~04:30): 주차는 '실제 − 모양'의 가운데 값, 사람 수는 실제의 가운데 값. 3개가 안 되면 null */
 const floor=(l,k,T)=>{const dawn=p=>p.filter(r=>r[0]>=120&&r[0]<=270),c=dawn(cars(l)),p=dawn(ppl(l));return{car:c.length>=3?med(c.map(([m,v])=>v-bgAt(T.bg[k].car,m))):null,ppl:p.length>=3?med(p.map(r=>r[1])):null}};
 /* 공연 때문에 늘어난 몫: 시작 시각 앞뒤 12시간, 20분 간격. 기록이 없는 칸은 null */
 const excess=(l,k,st,T,q,fl)=>{const P=q==='car'?cars(l):ppl(l),g=[];if(fl==null)return null;
  for(let i=0;i<N;i++){const t=i*20,v=P.filter(r=>Math.abs(r[0]-t)<=10).map(r=>r[1]);if(v.length)g.push([t,med(v)-fl-T.bg[k][q][i]])}
  if(g.length<2)return null;
  return Array.from({length:TN*2+1},(_,j)=>{const x=st+(j-TN)*20;if(x<g[0][0]||x>g[g.length-1][0])return null;let i=1;while(i<g.length-1&&g[i][0]<x)i++;const[a,u]=g[i-1],[b,w]=g[i];return u+(w-u)*(x-a)/(b-a)})};
 /* o: {k,st,floor:{car,ppl},prev:{list,k,st}|null,sales}. 05:00부터 다음 날 02:00까지 10분 간격 */
 const run=(o,T)=>{const out={},pf=o.prev?floor(o.prev.list,o.prev.k,T):null;
  for(const q of['car','ppl']){const Q=T[q],sz=o.prev&&o.sales?Math.max(T.sales[0],Math.min(T.sales[2],o.sales))-T.sales[1]:0,avg=Q.m.map((v,i)=>v+Q.b[i]*sz/1000);
   const y=o.prev?excess(o.prev.list,o.prev.k,o.prev.st,T,q,pf[q]):null,e=y?avg.map((v,i)=>(v+(y[i]==null?Q.m[i]:y[i]))/2):Q.m;
   const ex=t=>{const x=(t-o.st)/20+TN;if(x<0||x>TN*2)return 0;const i=Math.min(TN*2-1,Math.floor(x));return e[i]+(e[i+1]-e[i])*(x-i)},fl=o.floor&&o.floor[q]!=null?o.floor[q]:T.floor[q],last=ex(1420);
   out[q]=[];for(let t=300;t<=1560;t+=10)out[q].push(Math.max(0,Math.round(fl+bgAt(T.bg[o.k][q],t)+(t>1420?last*Math.max(0,1-(t-1420)/100):ex(t)))))}
  return out};
 /* 서울시 인구 → 단계. 2026년 11월 22일~12월 22일 서울시가 함께 낸 범위와 단계에서 읽은 경계 */
 const lv=v=>v>=14000?3:v>=13000?2:v>=12000?1:0;
 return{bgAt,floor,excess,run,lv,med}})();

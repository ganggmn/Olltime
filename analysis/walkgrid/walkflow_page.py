"""walkflow.json → /walkflow.html(시안). 지도 바탕은 walkdome.html의 SVG를 그대로 써요."""
import json, re

R = json.load(open('walkflow.json', encoding='utf-8'))
base = open('../../walkdome.html', encoding='utf-8').read()
svg = base[base.find('<svg id="svg"'):base.find('</svg>') + 6]
head = base[:base.find('</style>')]
head = re.sub(r'<title>.*?</title>', '<title>보행 구간 인원 추정 · 시안 | 올타임</title>', head)
ORG = list(R['origins'])
cells = [[c['X'], c['Y'], c['w'], c['in']['q'], c['in']['qlo'], c['in']['qhi'], c['out']['q'], c['out']['qlo'], c['out']['qhi'],
          [ORG.index(n) for n in c['in']['via']], [ORG.index(n) for n in c['out']['via']]] for c in R['cells']]
D = dict(org=ORG, ox=[[R['origins'][n]['X'], R['origins'][n]['Y']] for n in ORG],
         sin=[round(R['shares_in'][n] * 100, 1) for n in ORG], sout=[round(R['shares_out'][n] * 100, 1) for n in ORG],
         rin=[R['route_m']['in'][n][0] for n in ORG], rout=[R['route_m']['out'][n][0] for n in ORG],
         slots_in=R['slots_in'], slots_out=R['slots_out'], aud=R['audience'], cells=cells,
         po={k: dict(base=[R['per_origin'][k]['base'][n] for n in ORG], all=[[c[n] for n in ORG] for c in R['per_origin'][k]['all']]) for k in ('in', 'out')},
         wid=R['wid'])
css = '''
main{max-width:1280px}
.top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid var(--ink)}
.seg{display:flex;gap:20px;flex-wrap:wrap;margin:16px 0 0;align-items:center;font-size:15px}
.seg b{font-weight:600;margin-right:2px}
.seg button{all:unset;cursor:pointer;height:36px;padding:0 2px;color:var(--ink-2);border-bottom:2px solid transparent;font-variant-numeric:tabular-nums}
.seg button[aria-pressed=true]{color:var(--ink);font-weight:600;border-bottom-color:var(--ink)}
.seg button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.seg .sep{width:1px;height:16px;background:var(--line)}
.grid2{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:32px;margin-top:8px}
.box{height:74vh;margin:8px 0 8px}
.pane{padding-top:12px}
.pane h2{font-size:15px;font-weight:600;margin:0 0 6px}
.big{font-size:40px;font-weight:600;letter-spacing:-.02em;line-height:1.1;font-variant-numeric:tabular-nums}
.big small{font-size:15px;font-weight:400;color:var(--ink-2);margin-left:6px}
.kv{margin:10px 0 0;border-top:1px solid var(--line-weak)}
.kv div{display:grid;grid-template-columns:120px 1fr;gap:10px;padding:8px 0;border-bottom:1px solid var(--line-weak);font-size:14px}
.kv dt{color:var(--ink-2)}.kv dd{margin:0;font-variant-numeric:tabular-nums}
table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums;margin-top:6px}
th,td{text-align:left;padding:7px 0;border-bottom:1px solid var(--line-weak)}th{font-weight:600;font-size:13px;color:var(--ink-2);border-bottom-color:var(--line)}
td.n,th.n{text-align:right}
.hint{font-size:13px;color:var(--ink-2);margin-top:8px;min-height:40px}
.dth{display:flex;align-items:center;gap:8px;color:var(--ink-2)}.dth b{color:var(--ink)}
.dth input{width:84px;height:32px;padding:0 8px;border:1px solid var(--line);border-radius:6px;font:inherit;font-size:14px;font-variant-numeric:tabular-nums;color:var(--ink);background:#fff}
.dth input:focus-visible{outline:2px solid var(--ink);outline-offset:1px}
@media(max-width:1000px){.grid2{grid-template-columns:1fr}.box{height:62vh}}
'''
page = head + css + '''</style></head><body><main>
<div class="top"><div><h1>보행 구간 인원 추정 · 시안</h1>
<p class="sub">있는 자료로 나눠 실은 추정이에요(측정 아님). KSPO DOME 만석 공연, 관객 15,000명을 가정했어요 · 분석용 미리보기</p></div></div>
<div class="seg" role="group" aria-label="시간대"><b>입장</b><span id="sIn"></span><span class="sep"></span><b>퇴장</b><span id="sOut"></span><span class="sep"></span><b>값</b><button type="button" id="vB" aria-pressed="true">기준값</button><button type="button" id="vH" aria-pressed="false">많이 잡은 값</button><span class="sep"></span><b>길</b><button type="button" id="rO" aria-pressed="true">우리 길</button><button type="button" id="rK" aria-pressed="false">카카오 길</button><span class="sep"></span><label class="dth"><b>밀도 기준</b><input type="number" inputmode="decimal" min="0.1" max="6" step="0.1" id="dth" placeholder="빈칸 = 안 씀"><span>명/m² 넘는 칸 표시</span></label></div>
<div class="grid2"><div>
<div class="box" id="box"><div class="ctl"><button type="button" id="zin" aria-label="확대">+</button><button type="button" id="zout" aria-label="축소">−</button><button type="button" id="zr" aria-label="처음 크기" style="font-size:13px">전체</button></div>
''' + svg + '''</div>
<p class="lg"><span id="kLg" hidden><i class="g"></i>카카오 길</span><span><i style="background:#fff;border:1.5px solid #B91C1C"></i>밀도 기준 넘는 칸</span><span><i style="background:linear-gradient(90deg,#E4E4E7,#71717A)"></i>여유(A·B), 진할수록 많이 지나감</span><span><i style="background:#27272A"></i>보통(C)</span><span><i style="background:#FFD64D"></i>약간 혼잡(D)</span><span><i style="background:#E76767"></i>혼잡(E·F)</span><span><i style="background:#F4F4F5;border:1px solid #D4D4D8"></i>이 시간에 지나가는 사람 없음</span></p>
</div><div class="pane">
<h2 id="pT"></h2><div class="big" id="pB"></div>
<dl class="kv" id="pK"></dl>
<p class="hint" id="hint">지도에서 칸에 마우스를 올리면 그 칸 값이 보여요.</p>
<h2 style="margin-top:18px">출발점별 몫</h2>
<table><thead><tr><th>출발점</th><th class="n">입장</th><th class="n">퇴장</th><th class="n">돔까지</th></tr></thead><tbody id="tO"></tbody></table>
<p class="hint" id="kNote" hidden></p>
</div></div>
<dl>
<div><dt>무엇</dt><dd>역 출구·주차장 문에서 KSPO DOME까지 사람을 길에 나눠 싣고, 5m 칸마다 1m 폭당 분당 지나가는 사람 수를 셈했어요. 단계는 Fruin 보행로 기준이에요(A ≤23, B ≤33, C ≤49, D ≤66, E ≤82, F >82명/m/분)</dd></div>
<div><dt>카카오 길</dt><dd>출발점 7곳 ↔ KSPO DOME 카카오맵 도보 길(페이지를 열 때 불러오고 저장하지 않음) 하나씩에 우리 길과 같은 사람 몫을 모두 실어요. 폭은 우리 5m 칸 폭이고, 카카오 길에서 7.5m 안에 걷는 칸이 없는 구간은 폭을 몰라 셈하지 않아요</dd></div>
<div><dt>밀도</dt><dd>명/m/분 → 명/m²: Fruin 단계 경계 23·33·49·66·82명/m/분 = 0.30·0.43·0.71·1.11·2.0명/m² 사이를 이어서 바꿔요(82 넘으면 2.0 이상). 밀도 기준은 운영자 화면의 기준과 같이 저장돼요(빈칸 = 안 씀)</dd></div>
<div><dt>길</dt><dd>앞서 만든 5m 걷는 칸(돔 둘레는 검증용 층, 울타리·난간은 못 넘음). 돔 둘레 15m 안 칸에 닿으면 도착이에요. 4번에 나눠 실으면서 붐비는 칸은 비용을 올려 다른 길로 흩어지게 했어요. 폭은 칸 둘레 반지름 12.5m 안 보행 면적으로 어림했어요(±2~5m)</dd></div>
<div><dt>몇 명이 어디서</dt><dd>교통수단 몫은 2025 생활이동 공연 82일 중앙값이에요. 지하철 39%(10~90% 31~47), 차량 29%(22~38), 도보 21%, 버스 3%, 기타 7%예요. 지하철은 공연 뒤 늘어난 승차로 역을 나눴어요(올림픽공원 97%). 차량·기타는 2025 큰 공연 76저녁의 문별 입차·출차 몫으로 나눴고(대수를 사람 수로 바꾸지 않음), 도보는 네 문에 똑같이 나눴어요</dd></div>
<div><dt>언제</dt><dd>입장 30분 칸은 2026 서울시 '올림픽공원' 5분 실측 세 저녁(11/22·27·28)의 증가 몫이에요. 퇴장 15분 칸은 2025 공연 뒤 출차 64저녁의 누적을 사람은 2배 빠르게 줄인 모양이에요(주차 출차 시작 = 0). 많이 잡은 값은 교통수단 몫(10%·중앙·90%) × 시간 모양(입장: 세 저녁 각각과 2024·25 행정동, 퇴장: 출차 모양과 서울시 5분 두 저녁) 중 가장 큰 값이에요</dd></div>
<div><dt>한계</dt><dd>30분·15분 평균이라 5분 정점은 더 높아요. 가상 세계 시험에서 이런 방식의 10분 구간 정확도는 약 50%, 정점 밀도는 실제의 절반쯤이었어요. 모두 가장 짧은 길 근처로만 가고, 매표소·화장실 줄과 역 개찰구 줄은 넣지 않았어요. 구간 값은 검증하지 못했어요</dd></div>
</dl>
<p class="sub" style="margin-top:14px">지도 © OpenStreetMap 기여자 · 카카오 길: 카카오맵 도보 경로 조회 · 생활인구·생활이동: 서울특별시 공공데이터(서울특별시·KT) · 입출차: 한국체육산업개발(주) · 추정 값은 공식 자료가 아니에요</p>
</main>
<script src="/gp.js"></script>
<script src="/model.js"></script>
<script>
const D=''' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ''',A=[[0.5495701,-0.0022064,440.8232244],[-0.0022082,-0.5500227,389.6031694]];
const P=(X,Y)=>[A[0][0]*(X-966500)+A[0][1]*(Y-1946750)+A[0][2],A[1][0]*(X-966500)+A[1][1]*(Y-1946750)+A[1][2]];
const f=v=>Math.round(v*100)/100,NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id);
const svg=$('svg'),V0=[20,90,950,660];let V=V0.slice();const setV=()=>svg.setAttribute('viewBox',V.map(f).join(' '));
const LV=[[33,'여유','#71717A'],[49,'보통','#27272A'],[66,'약간 혼잡','#FFD64D'],[1e9,'혼잡','#E76767']];
const FR=q=>q<=23?'A':q<=33?'B':q<=49?'C':q<=66?'D':q<=82?'E':'F';
const lvOf=q=>LV.find(l=>q<=l[0]);
let K='in',S=2,HI=false;
const [ax,ay]=[A[0][0]*5,A[1][0]*5],[bx,by]=[A[0][1]*5,A[1][1]*5];
const g=$('cells'),cellEl=[],kg=document.createElementNS(NS,'g'),kl=document.createElementNS(NS,'g');g.after(kg,kl);kg.style.display=kl.style.display='none';
D.cells.forEach((c,k)=>{const[x,y]=P(c[0]-2.5,c[1]-2.5);const p=document.createElementNS(NS,'path');p.setAttribute('d',`M${f(x)} ${f(y)}l${f(ax)} ${f(ay)} ${f(bx)} ${f(by)} ${f(-ax)} ${f(-ay)}z`);p.dataset.k=k;g.appendChild(p);cellEl.push(p)});
const lb=$('lbl');D.org.forEach((n,k)=>{const[x,y]=P(...D.ox[k]);const c=document.createElementNS(NS,'circle');c.setAttribute('cx',f(x));c.setAttribute('cy',f(y));c.setAttribute('r','3.2');c.setAttribute('fill','#0A0A0A');lb.appendChild(c);const t=document.createElementNS(NS,'text');t.setAttribute('x',f(x+5));t.setAttribute('y',f(y-4));t.setAttribute('font-size','11');t.setAttribute('font-weight','600');t.setAttribute('font-family','Pretendard,system-ui,sans-serif');t.setAttribute('paint-order','stroke');t.setAttribute('stroke','#fff');t.setAttribute('stroke-width','3');t.textContent=n;lb.appendChild(t)});
{const[x,y]=P(967080,1946725);const t=document.createElementNS(NS,'text');t.setAttribute('x',f(x));t.setAttribute('y',f(y+4));t.setAttribute('font-size','12');t.setAttribute('font-weight','600');t.setAttribute('text-anchor','middle');t.setAttribute('font-family','Pretendard,system-ui,sans-serif');t.setAttribute('paint-order','stroke');t.setAttribute('stroke','#fff');t.setAttribute('stroke-width','3');t.textContent='KSPO DOME';lb.appendChild(t)}
const IX=K=>K==='in'?[3,4,5,9]:[6,7,8,10];
const val=c=>{const x=IX(K);return c[HI?x[2]:x[0]][S]};
/* 밀도(명/m²) = model.js densOf(명/m/분). 기준은 운영자 화면과 같은 저장값(olltime_rules.dens)을 써요 */
const KD=pm=>OLL.densOf(pm).k,RG=()=>{try{return JSON.parse(localStorage.getItem('olltime_rules')||'{}')}catch(e){return{}}};
let TH=OLL.cleanRules(RG()).dens;
/* 카카오 길: 출발점 3곳씩 DOME을 경유지로 끼워 한 번에(입장·퇴장 각 3번). 같은 사람 몫(D.po)을 카카오 길이 지나는 우리 칸에 실어요 */
const KC={'올림픽공원역':'opk','한성백제역':'hsb','몽촌토성역':'mct','북2문':'n2','동2문':'e2','남2문':'s2','서2문':'w2'},KG=[['opk','hsb','mct'],['n2','e2','s2'],['w2']];
/* 위도·경도 → EPSG:5179(2차식, 공원 둘레에서 pyproj와 0.0001m 안 차이) */
const LLX=[88367.000172,448.140828,-1.334297,5.130958,-1179.298804,-79.331732],LLY=[-356.945679,110943.655841,469.673612,9.37417,-3.350273,62.997425];
const ll5179=(lon,lat)=>{const a=lon-127.12,b=lat-37.52,t=[a,b,a*a,b*b,a*b,1];return[966500+t.reduce((s,v,i)=>s+v*LLX[i],0),1946750+t.reduce((s,v,i)=>s+v*LLY[i],0)]};
let ROUTE='o',KR=null,CS=D.cells,CE=cellEl,WG=null;
const KAPI=['/api/walk','https://olltime.vercel.app/api/walk'];
async function kget(q){for(const b of KAPI){try{const r=await fetch(b+'?'+q);if(r.ok){const j=await r.json();if(j.ok)return j}}catch(e){}}throw new Error('카카오 길 없음')}
async function wgrid(){if(WG)return WG;const b=Uint8Array.from(atob(D.wid.b64.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));WG=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());return WG}
const snap=(X,Y)=>{const{W,H,X0,Y0}=D.wid,i=Math.floor((X-X0)/5),j=Math.floor((Y-Y0)/5);let best=-1,bd=1e9;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const jj=j+dj,ii=i+di;if(jj<0||jj>=H||ii<0||ii>=W||!WG[jj*W+ii])continue;const d=Math.hypot(X0+ii*5+2.5-X,Y0+jj*5+2.5-Y);if(d<bd){bd=d;best=jj*W+ii}}return bd<=7.5?best:-1};
const sumO=(arr,V)=>{const o=Array(arr[0].length).fill(0);V.forEach(v=>arr[v].forEach((x,s)=>{o[s]+=x}));return o};
const flowsOf=(k,V)=>{const P=D.po[k],b=sumO(P.base,V),A=P.all.map(c=>sumO(c,V));return[b.map(Math.round),b.map((_,s)=>Math.round(Math.min(...A.map(a=>a[s])))),b.map((_,s)=>Math.round(Math.max(...A.map(a=>a[s]))))]};
async function loadK(){await wgrid();const res=await Promise.all(['in','out'].flatMap(d=>KG.map(g=>kget(`org=${g.join(',')}&dir=${d}`).then(j=>[d,j.routes]))));
 const R={in:{},out:{}},M=new Map(),off={in:{},out:{}},m={in:{},out:{}};res.forEach(([d,rs])=>rs.forEach(r=>{R[d][r.code]=r}));
 for(const d of ['in','out'])for(const[n,code]of Object.entries(KC)){const r=R[d][code];if(!r)continue;const oi=D.org.indexOf(n),pts=r.path.map(p=>ll5179(p[0],p[1]));let om=0;m[d][n]=r.m;
  const pl=document.createElementNS(NS,'polyline');pl.setAttribute('points',pts.map(p=>P(...p).map(f).join(',')).join(' '));pl.setAttribute('fill','none');pl.setAttribute('stroke','#0A0A0A');pl.setAttribute('stroke-width','1.1');pl.setAttribute('stroke-dasharray','0 3.2');pl.setAttribute('stroke-linecap','round');pl.dataset.d=d;kl.appendChild(pl);
  for(let s=1;s<pts.length;s++){const[x0,y0]=pts[s-1],[x1,y1]=pts[s],L=Math.hypot(x1-x0,y1-y0),k=Math.max(1,Math.ceil(L/2));for(let t=0;t<k;t++){const c=snap(x0+(x1-x0)*(t+.5)/k,y0+(y1-y0)*(t+.5)/k);if(c<0){om+=L/k;continue}if(!M.has(c))M.set(c,{in:new Set(),out:new Set()});M.get(c)[d].add(oi)}}
  off[d][n]=Math.round(om)}
 const{W,X0,Y0}=D.wid,cells=[],el=[];
 for(const[c,v]of M){const j=Math.floor(c/W),i=c%W,X=X0+i*5+2.5,Y=Y0+j*5+2.5;cells.push([X,Y,Math.round(WG[c]*D.wid.unit*10)/10,...flowsOf('in',v.in),...flowsOf('out',v.out),[...v.in],[...v.out]])}
 cells.forEach((c,k)=>{const[x,y]=P(c[0]-2.5,c[1]-2.5);const p=document.createElementNS(NS,'path');p.setAttribute('d',`M${f(x)} ${f(y)}l${f(ax)} ${f(ay)} ${f(bx)} ${f(by)} ${f(-ax)} ${f(-ay)}z`);p.dataset.k=k;kg.appendChild(p);el.push(p)});
 KR={cells,el,off,m}}
function tbl(){const k=ROUTE==='k',rm=(n,i)=>k?KR.m.in[n]:D.rin[i];$('tO').innerHTML=D.org.map((n,i)=>`<tr><td>${n}</td><td class="n">${D.sin[i]}%</td><td class="n">${D.sout[i]}%</td><td class="n">${rm(n,i)!=null?rm(n,i).toLocaleString('ko-KR')+'m':'—'}</td></tr>`).join('');
 const o=k?Object.entries(KR.off[K]).filter(([,v])=>v>=20):[],kn=$('kNote');kn.hidden=!o.length;kn.textContent=o.length?'카카오 길 중 걷는 칸 밖이라 폭을 몰라 셈하지 않은 구간: '+o.map(([n,v])=>`${n} ${v.toLocaleString('ko-KR')}m`).join(' · '):''}
async function setRoute(r){if(r==='k'&&!KR){$('rK').disabled=true;$('hint').textContent='카카오 길 불러오는 중';try{await loadK();$('hint').textContent='지도에서 칸에 마우스를 올리면 그 칸 값이 보여요.'}catch(e){$('hint').textContent='카카오 길을 불러오지 못했어요';r='o'}$('rK').disabled=false}
 ROUTE=r;const k=r==='k';CS=k?KR.cells:D.cells;CE=k?KR.el:cellEl;g.style.display=k?'none':'';kg.style.display=kl.style.display=k?'':'none';$('kLg').hidden=!k;$('rO').setAttribute('aria-pressed',String(!k));$('rK').setAttribute('aria-pressed',String(k));draw()}
function draw(){
 let mx=null,cnt=[0,0,0,0],act=0,nTh=0;
 if(ROUTE==='k')kl.querySelectorAll('polyline').forEach(p=>{p.style.display=p.dataset.d===K?'':'none'});tbl();
 let qmax=1;CS.forEach(c=>{qmax=Math.max(qmax,val(c))});
 CS.forEach((c,k)=>{const q=val(c),pm=q/c[2],e=CE[k];e.removeAttribute('opacity');if(q<=0){e.setAttribute('fill','#F4F4F5');e.setAttribute('stroke','#D4D4D8');e.setAttribute('stroke-width','.25');return}
  act++;const l=lvOf(pm),li=LV.indexOf(l);cnt[li]++;e.setAttribute('stroke','none');
  if(li===0){e.setAttribute('fill','#27272A');e.setAttribute('opacity',f(.12+.5*Math.sqrt(q/qmax)))}else e.setAttribute('fill',li===1?'#27272A':l[2]);
  if(TH!=null&&KD(pm)>=TH){nTh++;e.setAttribute('stroke','#B91C1C');e.setAttribute('stroke-width','1.2');e.removeAttribute('opacity')}
  if(!mx||pm>mx.pm)mx={pm,q,c,k}});
 const nm=K==='in'?D.slots_in[S]:'퇴장 '+D.slots_out[S];
 $('pT').textContent=(K==='in'?'입장 · ':'')+nm+' · '+(HI?'많이 잡은 값':'기준값')+(ROUTE==='k'?' · 카카오 길':'');
 if(mx){const l=lvOf(mx.pm);$('pB').innerHTML=`${mx.pm.toFixed(0)}<small>명/m/분 · 가장 붐비는 칸</small>`;
  const x=IX(K),lo=mx.c[x[1]][S],hi=mx.c[x[2]][S],via=mx.c[x[3]].map(i=>D.org[i]).join(', ');
  $('pK').innerHTML=`<div><dt>단계</dt><dd>${l[1]} (${FR(mx.pm)})</dd></div><div><dt>밀도</dt><dd>${KD(mx.pm).toFixed(2)}명/m²${mx.pm>82?' 이상':''}</dd></div>${TH!=null?`<div><dt>기준 ${TH.toFixed(1)}명/m²</dt><dd>넘는 칸 ${nTh.toLocaleString('ko-KR')}개</dd></div>`:''}<div><dt>그 칸</dt><dd>분당 ${mx.q.toLocaleString('ko-KR')}명 · 폭 약 ${mx.c[2]}m</dd></div><div><dt>범위</dt><dd>분당 ${lo}~${hi}명 (${(lo/mx.c[2]).toFixed(0)}~${(hi/mx.c[2]).toFixed(0)}명/m/분)</dd></div><div><dt>지나가는 출발점</dt><dd>${via}</dd></div><div><dt>사람이 지나가는 칸</dt><dd>${act.toLocaleString('ko-KR')}칸 · 여유 ${cnt[0]} · 보통 ${cnt[1]} · 약간 혼잡 ${cnt[2]} · 혼잡 ${cnt[3]}</dd></div>`}
 else{$('pB').textContent='—';$('pK').innerHTML=''}
 document.querySelectorAll('.seg button[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===K&&+b.dataset.s===S)));
 $('vB').setAttribute('aria-pressed',String(!HI));$('vH').setAttribute('aria-pressed',String(HI))}
[['sIn','in',D.slots_in],['sOut','out',D.slots_out]].forEach(([id,k,L])=>{const w=$(id);w.style.display='flex';w.style.gap='14px';L.forEach((t,s)=>{const b=document.createElement('button');b.type='button';b.dataset.k=k;b.dataset.s=s;b.textContent=t;b.onclick=()=>{K=k;S=s;draw()};w.appendChild(b)})});
{const di=$('dth');if(TH!=null)di.value=TH.toFixed(1);di.addEventListener('change',()=>{const r=RG(),v=OLL.cleanRules({dens:di.value}).dens;TH=v;di.value=v==null?'':v.toFixed(1);r.dens=v;try{localStorage.setItem('olltime_rules',JSON.stringify(r))}catch(e){}draw()})}
$('vB').onclick=()=>{HI=false;draw()};$('vH').onclick=()=>{HI=true;draw()};
$('rO').onclick=()=>setRoute('o');$('rK').onclick=()=>setRoute('k');
const hov=e=>{const k=e.target.dataset&&e.target.dataset.k;if(k==null)return;const c=CS[k],q=val(c),pm=q/c[2],via=c[IX(K)[3]].map(i=>D.org[i]).join(', ');
 $('hint').textContent=q>0?`이 칸: 분당 ${q}명 · 폭 약 ${c[2]}m · ${pm.toFixed(0)}명/m/분 · ${KD(pm).toFixed(2)}명/m² · ${lvOf(pm)[1]}(${FR(pm)}) · ${via}`:'이 칸: 이 시간에 지나가는 사람 없음'};g.addEventListener('mousemove',hov);kg.addEventListener('mousemove',hov);
// 끌어 옮기기·확대
let drag=null;const box=$('box');
const zoom=(s,cx,cy)=>{const nw=V[2]*s,nh=V[3]*s;V=[cx-(cx-V[0])*s,cy-(cy-V[1])*s,nw,nh];setV()};
$('zin').onclick=()=>zoom(.7,V[0]+V[2]/2,V[1]+V[3]/2);$('zout').onclick=()=>zoom(1/.7,V[0]+V[2]/2,V[1]+V[3]/2);$('zr').onclick=()=>{V=V0.slice();setV()};
box.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect(),s=Math.max(V[2]/r.width,V[3]/r.height);zoom(e.deltaY<0?.85:1/.85,V[0]+(e.clientX-r.left)*s,V[1]+(e.clientY-r.top)*s)},{passive:false});
box.addEventListener('pointerdown',e=>{if(e.target.closest('.ctl'))return;drag=[e.clientX,e.clientY,V[0],V[1]];box.setPointerCapture(e.pointerId)});
box.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(),s=Math.max(V[2]/r.width,V[3]/r.height);V[0]=drag[2]-(e.clientX-drag[0])*s;V[1]=drag[3]-(e.clientY-drag[1])*s;setV()});
box.addEventListener('pointerup',()=>{drag=null});
setV();draw();
</script></body></html>
'''
open('../../walkflow.html', 'w', encoding='utf-8').write(page)
print(len(page))

"""near_lots.json + roads_enc.txt → /nearpark.html(시안). 지도 바탕은 walkdome.html의 SVG에 OSM 큰길을 더해요."""
import json, re, sys, pyproj
sys.path.insert(0, '../walkgrid')
from osm import dec

TR = pyproj.Transformer.from_crs(4326, 5179, always_xy=True)
A = [[0.5495701, -0.0022064, 440.8232244], [-0.0022082, -0.5500227, 389.6031694]]
P = lambda X, Y: (A[0][0] * (X - 966500) + A[0][1] * (Y - 1946750) + A[0][2], A[1][0] * (X - 966500) + A[1][1] * (Y - 1946750) + A[1][2])
f = lambda v: round(v, 1)

L = json.load(open('near_lots.json', encoding='utf-8'))
base = open('../../walkdome.html', encoding='utf-8').read()
svg = base[base.find('<svg id="svg"'):base.find('</svg>') + 6]
svg = svg.replace('aria-label="올림픽공원 지도. 공연장, 출입문, 주차장, 지하철역 위치 (지도 자료: OpenStreetMap)"',
                  'aria-label="올림픽공원과 주변 지도. KSPO DOME 둘레 주차장 위치 (지도 자료: OpenStreetMap)"')
head = base[:base.find('</style>')]
head = re.sub(r'<title>.*?</title>', '<title>올공 만차 때 근처 주차장 · 시안 | 올타임</title>', head)

# OSM 큰길(바탕 사각형 바로 뒤, 공원 아래에 깔림)
W = {1: 9, 2: 6, 3: 3.5}
paths = {1: [], 2: [], 3: []}
for line in open('roads_enc.txt', encoding='utf-8'):
    line = line.strip()
    if not line: continue
    a = line[:-1].split(';'); c = int(a[0][1]); pts = dec(';'.join(a[2:]).replace('#', '?'))
    xy = [P(*TR.transform(lo, la)) for la, lo in pts]
    paths[c].append('M' + ' '.join(f'{f(x)} {f(y)}' for x, y in xy))
roads = ''.join(f'<path d="{"".join(paths[c])}" fill="none" stroke="#DCDCE0" stroke-width="{W[c]}" stroke-linecap="round" stroke-linejoin="round"/>' for c in (3, 2, 1))
i = svg.find('/>', svg.find('<rect')) + 2
svg = svg[:i] + '<g id="osmroads">' + roads + '</g>' + svg[i:]

dome = P(*TR.transform(127.127514, 37.51916))
m2u = abs(A[0][0])  # 1m ≈ 0.55칸
lots = []
for l in L['lots']:
    if l['code'] == '3229278': continue
    x, y = P(l['X'], l['Y'])
    lots.append([l['name'], l['cap'], f(x), f(y), l['dome_m'], l['walk_min'], l['side'], l['type'], l['wkd'], l['wke'], l['rate'], l['fee4'],
                 l['gate'], l['stn'], l['stn_m'], 1 if l['ok'] else 0, l['why'] + l['hours'], l['note'], l['addr']])
lots.sort(key=lambda r: (-r[15], r[4]))
STN = [('몽촌토성역', 37.517533, 127.112670), ('방이역', 37.508643, 127.126039), ('한성백제역', 37.516670, 127.116213), ('올림픽공원역', 37.516148, 127.130930),
       ('둔촌오륜역', 37.519841, 127.138418), ('둔촌동역', 37.527802, 127.136243), ('강동구청역', 37.530694, 127.120623)]
GATE = [('북2문', 37.523703, 127.127884), ('동2문', 37.515869, 127.130401), ('남2문', 37.514249, 127.122817), ('서2문', 37.522195, 127.115862)]
D = dict(lots=lots, dome=[f(dome[0]), f(dome[1])], m2u=m2u,
         stn=[[n, *map(f, P(*TR.transform(lo, la)))] for n, la, lo in STN], gate=[[n, *map(f, P(*TR.transform(lo, la)))] for n, la, lo in GATE])
nok = sum(r[15] for r in lots); capok = sum(r[1] for r in lots if r[15])

css = '''
main{max-width:1360px}
.top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid var(--ink)}
.seg{display:flex;gap:20px;flex-wrap:wrap;margin:16px 0 0;align-items:center;font-size:15px}
.seg b{font-weight:600;margin-right:2px}
.seg button{all:unset;cursor:pointer;height:36px;padding:0 2px;color:var(--ink-2);border-bottom:2px solid transparent;font-variant-numeric:tabular-nums}
.seg button[aria-pressed=true]{color:var(--ink);font-weight:600;border-bottom-color:var(--ink)}
.seg button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.grid2{display:grid;grid-template-columns:minmax(0,1fr) 520px;gap:28px;margin-top:8px}
.box{height:76vh;margin:8px 0 8px}
.pane{padding-top:8px;max-height:calc(76vh + 40px);overflow:auto}
table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:8px 6px 8px 0;border-bottom:1px solid var(--line-weak);vertical-align:top}
th{font-weight:600;font-size:13px;color:var(--ink-2);border-bottom-color:var(--line);position:sticky;top:0;background:var(--bg)}
td.n,th.n{text-align:right}td.k{width:26px;font-weight:600}td.n,th,td:nth-child(5),td:nth-child(7){white-space:nowrap}
td small{display:block;color:var(--ink-2);font-size:12.5px}
tr[data-i]{cursor:pointer}tr[data-i]:hover td,tr.on td{background:#F0F0F2}
tr.off td{color:var(--ink-2)}
.hint{font-size:13px;color:var(--ink-2);margin-top:6px;min-height:40px}
.mk{cursor:pointer}
@media(max-width:1100px){.grid2{grid-template-columns:1fr}.box{height:62vh}.pane{max-height:none}}
'''
page = head + css + '''</style></head><body><main>
<div class="top"><div><h1>올공 만차 때 근처 주차장 · 시안</h1>
<p class="sub">서울시 주차정보안내시스템에 올라 있는 송파·강동 주차장 중 KSPO DOME 1.6km 안 70곳에서 골랐어요 · 분석용 미리보기</p></div></div>
<div class="seg" role="group" aria-label="보기"><b>보기</b><button type="button" id="vA" aria-pressed="true">누구나 쓸 수 있는 곳 ''' + str(nok) + '''곳</button><button type="button" id="vB" aria-pressed="false">조건부까지 모두</button></div>
<div class="grid2"><div>
<div class="box" id="box"><div class="ctl"><button type="button" id="zin" aria-label="확대">+</button><button type="button" id="zout" aria-label="축소">−</button><button type="button" id="zr" aria-label="처음 크기" style="font-size:13px">전체</button></div>
''' + svg + '''</div>
<p class="lg"><span><i style="background:#0A0A0A;border-radius:50%"></i>누구나 쓸 수 있는 곳(번호 = 걸어서 가까운 순, 크기 = 면 수)</span><span><i style="background:#fff;border:1px solid #A1A1AA;border-radius:50%"></i>조건부</span><span><i class="g"></i>KSPO DOME에서 직선 500m · 1km · 1.5km</span></p>
<p class="hint" id="hint">지도 점이나 오른쪽 줄에 마우스를 올리면 그 주차장 정보가 보여요.</p>
</div><div class="pane">
<table><thead><tr><th></th><th>주차장</th><th class="n">면</th><th class="n">걸어서</th><th>쪽</th><th class="n">4시간</th><th>운영</th></tr></thead><tbody id="tb"></tbody></table>
</div></div>
<dl>
<div><dt>무엇</dt><dd>공원 주차장(동2·남2·북2문)이 만차일 때 안내할 근처 주차장 후보예요. 공원 밖이거나 실시간 합계에 안 잡히는 공원 둘레 주차장이에요.</dd></div>
<div><dt>누구나 쓸 수 있는 곳</dt><dd>요금이 공개돼 있고, 평일·주말 모두 22시 이후까지 열고, 30면 이상인 곳이에요. 고객 전용·병원·거주자 우선·가게 손님 우선으로 보이는 곳, 요금이나 운영시간 정보가 없는 곳은 조건부로 뺐어요.</dd></div>
<div><dt>걸어서</dt><dd>KSPO DOME 가운데까지 직선거리 × 1.3을 분당 75m로 나눈 어림이에요. 실제 길로 잰 값이 아니에요.</dd></div>
<div><dt>4시간</dt><dd>공연 2시간과 앞뒤를 합쳐 4시간 세워 둘 때 요금이에요(하루 최대 요금이 있으면 그 안에서). 감면은 넣지 않았어요.</dd></div>
<div><dt>한계</dt><dd>빈자리 실시간 정보가 거의 없어요. 공연 날 이 주차장들도 차는지는 자료가 없어요. 서울시 목록의 갱신일이 2019~2026년으로 섞여 있고, 현장 확인은 안 했어요. 남3문·회관·한성백제박물관 주차장은 22~23시에 닫아요.</dd></div>
</dl>
<p class="sub" style="margin-top:14px">주차장: 서울특별시 주차정보안내시스템(2026-11-29 조회) · 지도 © OpenStreetMap 기여자</p>
</main>
<script>
const D=''' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ''';
const f=v=>Math.round(v*100)/100,NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id);
const svg=$('svg');const SZ=[];const sc=()=>{const r=svg.getBoundingClientRect();return Math.max(V[2]/(r.width||1),V[3]/(r.height||1))};
const setV=()=>{svg.setAttribute('viewBox',V.map(f).join(' '));const k=sc();SZ.forEach(([e,a])=>{for(const n in a)e.setAttribute(n,f(typeof a[n]==='function'?a[n](k):a[n]*k))})};
const xs=D.lots.filter(r=>r[15]).map(r=>r[2]).concat(D.dome[0]),ys=D.lots.filter(r=>r[15]).map(r=>r[3]).concat(D.dome[1]);
const V0=[Math.min(...xs)-70,Math.min(...ys)-60,Math.max(...xs)-Math.min(...xs)+140,Math.max(...ys)-Math.min(...ys)+120];let V=V0.slice();
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);(p||$('dyn')).appendChild(e);return e};
const T=(x,y,s,o)=>{o=o||{};const fs=o.fs||12,dx=o.dx||0,dy=o.dy||0;const t=el('text',{'font-family':'Pretendard,system-ui,sans-serif','paint-order':'stroke',stroke:'#fff','stroke-linejoin':'round',fill:o.fill||'#0A0A0A','font-weight':o.fw||400,'text-anchor':o.a||'start'},o.p);t.textContent=s;SZ.push([t,{'font-size':fs,'stroke-width':3,x:k=>x+dx*k,y:k=>y+dy*k}]);return t};
let ALL=false,ON=-1;const ok=D.lots.filter(r=>r[15]).length;
// 거리 고리
const [dx,dy]=D.dome;[[500,'500m'],[1000,'1km'],[1500,'1.5km']].forEach(([m,s])=>{const c=el('circle',{cx:dx,cy:dy,r:f(m*D.m2u),fill:'none',stroke:'#0A0A0A',opacity:.5});SZ.push([c,{'stroke-width':1,'stroke-dasharray':k=>`${f(6*k)} ${f(5*k)}`}]);T(dx+m*D.m2u*.7071,dy-m*D.m2u*.7071,s,{fs:12,fill:'#6B6B74',dx:4,dy:-4})});
{const c=el('circle',{cx:dx,cy:dy,fill:'#0A0A0A'});SZ.push([c,{r:4}]);T(dx,dy,'KSPO DOME',{fs:13,fw:600,a:'middle',dy:-10})}
D.gate.forEach(([n,x,y])=>{const r=el('rect',{fill:'#6B6B74'});SZ.push([r,{x:k=>x-3*k,y:k=>y-3*k,width:6,height:6}]);T(x,y,n,{fs:12,fill:'#6B6B74',dx:6,dy:14})});
D.stn.forEach(([n,x,y])=>{const r=el('rect',{fill:'#fff',stroke:'#0A0A0A'});SZ.push([r,{x:k=>x-5*k,y:k=>y-5*k,width:10,height:10,'stroke-width':1.5}]);T(x,y,n,{fs:12.5,fw:600,dx:9,dy:5})});
const G=el('g',{});const mk=[];
D.lots.forEach((r,i)=>{const g=el('g',{class:'mk','data-i':i},G);const rad=r[15]?8+Math.sqrt(r[1])/2.2:4.5;
 const c=el('circle',{cx:r[2],cy:r[3],fill:r[15]?'#0A0A0A':'#fff'},g);const m={g,c,rad,w:r[15]?1.5:1.3,col:r[15]?'#fff':'#A1A1AA'};m.a={r:k=>m.cr*k,'stroke-width':k=>m.cw*k};m.cr=rad;m.cw=m.w;c.setAttribute('stroke',m.col);SZ.push([c,m.a]);
 if(r[15]){const t=el('text',{x:r[2],'font-weight':600,'text-anchor':'middle',fill:'#fff','font-family':'Pretendard,system-ui,sans-serif','pointer-events':'none'},g);t.textContent=i+1;m.t=t;SZ.push([t,{'font-size':11.5,y:k=>r[3]+4*k}])}
 mk.push(m)});
const hrs=s=>{const [a,b]=s.split('-');if(a==='0000'&&(b==='2400'||b==='2359'))return '24시간';if(a==='0000'&&b==='0000')return '정보 없음';return `${+a.slice(0,2)}~${+b.slice(0,2)}시`};
const won=v=>v==null?'—':v===0?'무료':v.toLocaleString('ko-KR')+'원';
function info(i){const r=D.lots[i];return `${r[15]?(i+1)+'. ':''}${r[0]} · ${r[1]}면 · ${r[7]} · 걸어서 약 ${r[5]}분(직선 ${r[4].toLocaleString('ko-KR')}m) · 가까운 문 ${r[12]} · ${r[13]} ${r[14].toLocaleString('ko-KR')}m · 평일 ${hrs(r[8])}, 주말 ${hrs(r[9])} · ${r[10]}`+(r[16].length?` · 조건부: ${r[16].join(', ')}`:'')+` · ${r[18]}`}
function hl(i){ON=i;mk.forEach((m,k)=>{const on=k===i,okk=D.lots[k][15];m.c.setAttribute('stroke',on?'#0A0A0A':m.col);m.c.setAttribute('fill',okk&&!on?'#0A0A0A':'#fff');if(m.t)m.t.setAttribute('fill',on?'#0A0A0A':'#fff');m.cw=on?2.5:m.w;m.cr=on&&!okk?6.5:m.rad;if(on)m.g.parentNode.appendChild(m.g)});setV();
 document.querySelectorAll('#tb tr').forEach(tr=>tr.classList.toggle('on',+tr.dataset.i===i));$('hint').textContent=i<0?'지도 점이나 오른쪽 줄에 마우스를 올리면 그 주차장 정보가 보여요.':info(i)}
function draw(){mk.forEach((m,k)=>{m.g.style.display=(ALL||D.lots[k][15])?'':'none'});
 $('tb').innerHTML=D.lots.map((r,i)=>(!ALL&&!r[15])?'':`<tr data-i="${i}" class="${r[15]?'':'off'}"><td class="k">${r[15]?i+1:''}</td><td>${r[0]}<small>${r[15]?(r[17].length?r[17].join(' · '):r[7]):r[16].join(' · ')}</small></td><td class="n">${r[1]}</td><td class="n">${r[5]}분</td><td>${r[6]}</td><td class="n">${won(r[11])}</td><td>${r[8]===r[9]?hrs(r[8]):'평일 '+hrs(r[8])+'<small>주말 '+hrs(r[9])+'</small>'}</td></tr>`).join('');
 $('vA').setAttribute('aria-pressed',String(!ALL));$('vB').setAttribute('aria-pressed',String(ALL));hl(-1)}
$('vA').onclick=()=>{ALL=false;draw()};$('vB').onclick=()=>{ALL=true;draw()};
$('tb').addEventListener('mouseover',e=>{const tr=e.target.closest('tr[data-i]');if(tr)hl(+tr.dataset.i)});
$('tb').addEventListener('click',e=>{const tr=e.target.closest('tr[data-i]');if(!tr)return;const r=D.lots[+tr.dataset.i];V=[r[2]-V[2]/2,r[3]-V[3]/2,V[2],V[3]];setV()});
G.addEventListener('mouseover',e=>{const g=e.target.closest('.mk');if(g){hl(+g.dataset.i);const tr=document.querySelector(`#tb tr[data-i="${g.dataset.i}"]`);if(tr)tr.scrollIntoView({block:'nearest'})}});
let drag=null;const box=$('box');
const zoom=(s,cx,cy)=>{V=[cx-(cx-V[0])*s,cy-(cy-V[1])*s,V[2]*s,V[3]*s];setV()};
$('zin').onclick=()=>zoom(.7,V[0]+V[2]/2,V[1]+V[3]/2);$('zout').onclick=()=>zoom(1/.7,V[0]+V[2]/2,V[1]+V[3]/2);$('zr').onclick=()=>{V=V0.slice();setV()};
box.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect(),s=Math.max(V[2]/r.width,V[3]/r.height);zoom(e.deltaY<0?.85:1/.85,V[0]+(e.clientX-r.left)*s,V[1]+(e.clientY-r.top)*s)},{passive:false});
box.addEventListener('pointerdown',e=>{if(e.target.closest('.ctl')||e.target.closest('.mk'))return;drag=[e.clientX,e.clientY,V[0],V[1]];box.setPointerCapture(e.pointerId)});
box.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(),s=Math.max(V[2]/r.width,V[3]/r.height);V[0]=drag[2]-(e.clientX-drag[0])*s;V[1]=drag[3]-(e.clientY-drag[1])*s;setV()});
box.addEventListener('pointerup',()=>{drag=null});
setV();draw();
</script></body></html>
'''
open('../../nearpark.html', 'w', encoding='utf-8').write(page)
print(len(page), nok, capok)

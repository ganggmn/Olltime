"""near_lots.json + roads_enc.txt → /nearpark.html(시안). 지도 바탕은 walkdome.html의 SVG에 OSM 큰길을 더해요."""
import json, re, sys, pyproj
from urllib.parse import quote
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
    rt_path = None
    if l.get('route'):
        pts = [P(*TR.transform(lo_, la_)) for la_, lo_ in dec(l['route'].replace('#', '?'))]
        rt_path = 'M' + f'{x} {y} ' + ' '.join(f'{f(a)} {f(b)}' for a, b in pts)
    kl = 'https://map.kakao.com/link/by/walk/' + quote(l['name'].strip().replace('(구)', '') + ('' if '주차장' in l['name'] else ' 주차장')) + f",{l['lat']},{l['lon']}/" + quote('KSPO DOME') + ',37.51916,127.127514'
    lots.append(dict(code=l['code'], kl=kl, n=l['name'].strip(), cap=l['cap'], x=f(x), y=f(y), m=l['dome_m'], w=l['walk_min'], wm=l['walk_m'], ws=l['walk_src'],
                     km=l.get('kakao_min'), ks=l.get('kakao_short'), ov=l.get('overlap'), rp=rt_path, side=l['side'], t=l['type'],
                     h=[l['wkd'], l['wke'], l['hol']], fee=l['fee'], free=l['free'], dmax=l['daymax'], rate=l['rate'], gate=l['gate'],
                     stn=l['stn'], stn_m=l['stn_m'], ok=1 if l['ok'] else 0, why=l['why'] + l['hours'], addr=l['addr'], rt=None,  # 실시간은 페이지가 /api/nearrt에서 그때그때 받아요
                     
                     di=l['di'], pay=l['pay'], std=l['std'], sync=l['sync']))
lots.sort(key=lambda r: (-r['ok'], r['m']))  # KSPO DOME에서 직선거리 순(갱민 요청: 도보 시간은 카카오 값이 들어오며 바뀌므로 순서는 거리로 고정)
STN = [('몽촌토성역', 37.517533, 127.112670), ('방이역', 37.508643, 127.126039), ('한성백제역', 37.516670, 127.116213), ('올림픽공원역', 37.516148, 127.130930),
       ('둔촌오륜역', 37.519841, 127.138418), ('둔촌동역', 37.527802, 127.136243), ('강동구청역', 37.530694, 127.120623)]
GATE = [('북2문', 37.523703, 127.127884), ('동2문', 37.515869, 127.130401), ('남2문', 37.514249, 127.122817), ('서2문', 37.522195, 127.115862)]
D = dict(ll=dict(cx=[48564.6, 1.49871, -1.75969, 2.76194, -648.136, 397.086], cy=[1.19621, -61022.5, -258.334, -5.1679, 4.42217, 355.128]), lots=lots, dome=[f(dome[0]), f(dome[1])], m2u=m2u,
         stn=[[n, *map(f, P(*TR.transform(lo, la)))] for n, la, lo in STN], gate=[[n, *map(f, P(*TR.transform(lo, la)))] for n, la, lo in GATE])
nok = sum(r['ok'] for r in lots); capok = sum(r['cap'] for r in lots if r['ok'])

css = '''
main{max-width:1400px}
.top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid var(--ink)}
.seg{display:flex;gap:18px;flex-wrap:wrap;margin:14px 0 0;align-items:center;font-size:15px}
.seg b{font-weight:600;margin-right:2px}
.seg button{all:unset;cursor:pointer;height:34px;padding:0 2px;color:var(--ink-2);border-bottom:2px solid transparent;font-variant-numeric:tabular-nums}
.seg button[aria-pressed=true]{color:var(--ink);font-weight:600;border-bottom-color:var(--ink)}
.seg button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.seg .sep{width:1px;height:16px;background:var(--line)}
.grid2{display:grid;grid-template-columns:minmax(0,1fr) 660px;gap:28px;margin-top:8px}
.box{height:70vh;margin:8px 0 8px}
.pane{padding-top:8px;max-height:calc(70vh + 30px);overflow:auto}
table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:8px 8px 8px 0;border-bottom:1px solid var(--line-weak);vertical-align:top}
th{font-weight:600;font-size:13px;color:var(--ink-2);border-bottom-color:var(--line);position:sticky;top:0;background:var(--bg);white-space:nowrap}
td.n,th.n{text-align:right}td.k{width:24px;font-weight:600}td.n,td.nw{white-space:nowrap}
td small{display:block;color:var(--ink-2);font-size:12.5px}tbody td:nth-child(2){min-width:190px}tbody td:last-child{min-width:120px}
tr[data-i]{cursor:pointer}tr[data-i]:hover td,tr.on td{background:#F0F0F2}
tr.off td{color:var(--ink-2)}
.det{margin-top:6px;border-top:1px solid var(--line-weak);min-height:120px}
.det h2{font-size:16px;font-weight:600;margin:12px 0 2px}.det p{margin:0 0 6px;color:var(--ink-2);font-size:13px}
.det dl{margin:6px 0 0;display:grid;grid-template-columns:1fr 1fr;column-gap:28px;border-top:0}
.det dl div{grid-template-columns:110px 1fr;padding:7px 0}.det dd small{display:block;color:var(--ink-2);font-size:12.5px}.det a{color:var(--ink)}
.mk{cursor:pointer}
.pwk{position:absolute;z-index:2;width:max-content;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:#fff;box-shadow:0 0 0 1px var(--line);font-size:13px;color:var(--ink-2);white-space:nowrap;line-height:1.6;pointer-events:none}
.pwk[hidden]{display:none}
.pwk svg{flex:none;width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@media(max-width:1180px){.grid2{grid-template-columns:1fr}.box{height:60vh}.pane{max-height:none}.det dl{grid-template-columns:1fr}}
/* 메인 페이지에 끼울 때(?embed=1): 머리말·요일·보기·설명 목록은 빼고, 지도 + 걸어서 빠른 5곳 */
.em body{background:transparent}
.em main{max-width:none;margin:0;padding:0}
.em .top,.em .gview,.em .lgc,.em .about{display:none}
.em .seg{margin-top:0}
.em .grid2{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:44px;margin-top:12px}
.em .box{height:560px;margin:0 0 8px}
.em .pane{max-height:none;overflow:visible;padding-top:0}
.gview{display:contents}
.more{all:unset;cursor:pointer;display:block;width:100%;padding:12px 0;text-align:center;font-size:14px;color:var(--ink);border-bottom:1px solid var(--line-weak)}
.more:hover{background:#F0F0F2}.more:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
.em .det{margin-top:16px}.em .det dl{grid-template-columns:1fr}.em .det dl div{grid-template-columns:96px 1fr}
/* 메인에 끼울 때 지도는 오른쪽(표 1 : 지도 1, 갱민이 A안으로 정함). 방문 계획처럼 가는 세로선으로 나누고 44px 띄움 */
.em.r .grid2{gap:0;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.em.r .grid2>div:first-child{order:2;padding-left:44px;border-left:1px solid var(--line)}
.em.r .pane{padding-right:44px}
.em.r .box{height:460px}
.em.r .pane{height:460px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;-webkit-mask-image:linear-gradient(#000 calc(100% - 48px),transparent);mask-image:linear-gradient(#000 calc(100% - 48px),transparent)}
.em.r .pane.end{-webkit-mask-image:none;mask-image:none}
.em.r{--dh:600px}.em.r .pane{height:calc(476px + var(--dh))}
.em.r .det{height:var(--dh);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;-webkit-mask-image:linear-gradient(#000 calc(100% - 48px),transparent);mask-image:linear-gradient(#000 calc(100% - 48px),transparent)}
.em.r .det.end{-webkit-mask-image:none;mask-image:none}
@media(max-width:1180px){.em .grid2,.em.r .grid2{grid-template-columns:1fr}.em .box,.em.r .box{height:60vh}.em.r .grid2>div:first-child{padding-left:0;border-left:0;margin-top:16px}.em.r .pane{padding-right:0}}
.ctl{left:12px;top:12px;border-radius:8px;overflow:hidden}
.ctl button{width:40px;height:40px;display:grid;place-items:center;font:inherit}
.ctl button:hover{background:#F4F4F5}
.ctl svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.pacts{display:flex;gap:8px;margin:16px 0 4px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 24px;border-radius:8px;border:1px solid var(--ink);background:var(--ink);color:#fff!important;font-size:16px;font-weight:600;line-height:1;text-decoration:none;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,transform .1s}
.btn:hover{background:#fff;color:var(--ink)!important}.btn:active{transform:scale(.98)}.btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.btn .ic{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;display:block}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media(max-width:560px){.pacts .btn{width:100%}}
.em .det{border-top:0}
.em .det:empty{min-height:0;margin:0}
.em .box{border-radius:12px}
.em .seg button{height:44px}
.em .more{display:flex;align-items:center;justify-content:center;width:fit-content;height:44px;padding:0 24px;margin:24px auto 0;border:1px solid var(--ink);border-radius:8px;font-size:16px;font-weight:600;box-sizing:border-box}
.em .more:hover{background:#F4F4F5}
.em .lg{display:none}
.nort tr>:nth-child(6){display:none}
.em.r th,.em.r td,.em.r th.n,.em.r td.n{text-align:center}
.em.r th,.em.r td{padding:12px 10px}
.em.r th{padding-top:0;font-size:13px}
.em.r td.k{width:28px;padding-left:0;padding-right:8px;text-align:left}
.em.r tbody td{font-size:16px;word-break:keep-all}
.em.r td small{font-size:13px;margin-top:2px}
.em.r tr>:last-child{padding-right:0}
.em.r tr>:first-child{padding-left:0}
@media(max-width:1180px){.em .grid2,.em.r .grid2{grid-template-columns:minmax(0,1fr)}.em .box,.em.r .box{height:440px}.em.r .pane{height:420px}}
@media(max-width:560px){.em .box,.em.r .box{height:360px}
.em .seg button{height:44px}.ctl button{width:44px;height:44px}
.em .lg span{min-width:0}
.em tbody tr{display:grid;border-bottom:1px solid var(--line-weak)}
.em tbody td{padding:0!important;border:0;min-width:0!important;background:none!important}
.em tbody tr.on,.em tbody tr:hover{background:#F0F0F2}
.em.r tbody td{text-align:left}
.em.r thead{display:block;position:sticky;top:0;z-index:1;background:var(--bg)}
.em.r thead tr{display:grid;grid-template-columns:20px minmax(0,1fr) 64px 76px;column-gap:8px;padding:0 0 8px;border-bottom:1px solid var(--line)}
.em.r thead th{padding:0;border:0;position:static;font-size:12px;text-align:center}
.em.r thead th:nth-child(4),.em.r thead th:nth-child(6){display:none}
.em.r thead th:nth-child(2){grid-column:2;text-align:left}
.em.r thead th:nth-child(3){grid-column:3}
.em.r thead th:nth-child(5){grid-column:4}
.em.r tbody tr{grid-template-columns:20px minmax(0,1fr) 64px 76px;column-gap:8px;row-gap:2px;padding:12px 0}
.em.r tbody td.k{grid-column:1;grid-row:1/3;font-size:15px}
.em.r tbody td:nth-child(2){grid-column:2;grid-row:1;font-size:16px}
.em.r tbody td:nth-child(4){grid-column:2;grid-row:2;margin-top:4px;font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums}
.em.r tbody td:nth-child(3){grid-column:3;grid-row:1/3;text-align:center;font-size:15px}
.em.r tbody td:nth-child(5){grid-column:4;grid-row:1/3;text-align:center;font-size:15px}
.em.r tbody td::before{content:none!important}
.em.r tbody td:nth-child(4)::before{content:"운영"!important;display:inline;margin-right:6px;font-size:13px;color:var(--ink-2)}
.em.r tbody td:nth-child(3) small{display:block;margin:2px 0 0}
.em.r tbody td:nth-child(6){grid-column:3/5;grid-row:3;text-align:center;font-size:13px}}
'''
page = head + css + '''</style></head><body><script>if(/[?&]embed/.test(location.search))document.documentElement.classList.add('em','r')</script><main>
<div class="top"><div><h1>올공 만차 때 근처 주차장 · 시안</h1>
<p class="sub">서울시 주차정보안내시스템에 올라 있는 송파·강동 주차장 중 KSPO DOME 1.6km 안 70곳에서 골랐어요 · 분석용 미리보기</p></div></div>
<div class="seg" role="group" aria-label="보기">
<span class="gview"><b>보기</b><button type="button" id="vA" aria-pressed="true">누구나 쓸 수 있는 곳 ''' + str(nok) + '''곳</button><button type="button" id="vB" aria-pressed="false">조건부까지 모두</button>
<span class="sep"></span><b>요일</b><span id="sD" style="display:flex;gap:14px"></span>
<span class="sep"></span></span><b>머무는 시간</b><span id="sH" style="display:flex;gap:14px"></span></div>
<div class="grid2"><div>
<div class="box" id="box"><span class="pwk" id="pwk" hidden></span><div class="ctl"><button type="button" id="zin" aria-label="확대"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg></button><button type="button" id="zout" aria-label="축소"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><button type="button" id="zr" aria-label="처음 크기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg></button></div>
''' + svg + '''</div>
<p class="lg"><span><i style="background:#0A0A0A;border-radius:50%"></i>누구나 쓸 수 있는 곳(번호 = KSPO DOME에서 직선으로 가까운 순, 크기 = 면 수)</span><span class="lgc"><i style="background:#fff;border:1px solid #A1A1AA;border-radius:50%"></i>조건부</span><span><i style="width:22px;height:3px;vertical-align:2px;background:radial-gradient(circle,#0A0A0A 1.5px,transparent 1.6px) 0 50%/8px 3px repeat-x"></i>걷는 길</span></p>
<div class="det" id="det"><p style="margin-top:12px">지도 점이나 오른쪽 줄을 누르면 그 주차장 정보와 도보 길·시간이 나와요.</p></div>
</div><div class="pane">
<table id="tbl"><thead><tr><th></th><th>주차장</th><th class="n">도보</th><th>운영</th><th class="n" id="thF">요금</th><th>실시간</th></tr></thead><tbody id="tb"></tbody></table><button type="button" class="more" id="more" hidden>더 보기</button>
</div></div>
<dl class="about">
<div><dt>무엇</dt><dd>공원 주차장(동2·남2·북2문)이 만차일 때 안내할 근처 주차장 후보예요. 공원 밖이거나 실시간 합계에 안 잡히는 공원 둘레 주차장이에요.</dd></div>
<div><dt>누구나 쓸 수 있는 곳</dt><dd>요금이 공개돼 있고, 평일·토·일·공휴일 모두 22시 이후까지 열고, 30면 이상인 곳이에요. 고객 전용·병원·거주자 우선·가게 손님 우선으로 보이는 곳, 요금이나 운영시간 정보가 없는 곳은 조건부로 뺐어요.</dd></div>
<div><dt>도보</dt><dd>주차장을 누르면 그때 도보 길과 시간을 불러와 지도에 그려요. 누르기 전 회색 선과 시간은 미리 잰 길이에요(시속 4km). 공연 전후 사람이 많으면 더 걸려요. 조건부 주차장은 직선거리 × 1.3 어림이에요.</dd></div>
<div><dt>요금</dt><dd>고른 시간만큼 세워 둘 때 기본·추가 요금으로 셈한 값이에요(하루 최대 요금이 있으면 그 안에서). 감면은 넣지 않았어요.</dd></div>
<div><dt>실시간</dt><dd>빈자리를 실시간으로 주는 곳만 조회 시각과 지금 서 있는 차 대수를 적었어요. 면은 주차 칸 하나(차 1대 자리)예요. 70% 넘게 차면 도착했을 때 자리가 없을 수 있다고 봐요. 값은 서울시 시영주차장 실시간 주차대수 정보에서 받고, 페이지를 열어 둔 동안 5분마다 다시 받아요.</dd></div>
<div><dt>한계</dt><dd>공연 날 이 주차장들도 차는지는 자료가 없어요. 서울시 목록의 갱신일이 2019~2026년으로 섞여 있고, 현장 확인은 안 했어요.</dd></div>
</dl>
<p class="sub" id="src" style="margin-top:14px">주차장: 서울특별시 주차정보안내시스템(2026-11-29 조회), 공공데이터포털 전국주차장정보표준데이터(공영, 2026-04 기준) · 실시간: 서울특별시 공공데이터(서울시 시영주차장 실시간 주차대수 정보) · 지도 © OpenStreetMap 기여자</p>
</main>
<script>
const D=''' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ''';
const f=v=>Math.round(v*100)/100,NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id);
const svg=$('svg');const SZ=[];const sc=()=>{const r=svg.getBoundingClientRect();return Math.max(V[2]/(r.width||1),V[3]/(r.height||1))};
/* 걷는 길 시간표: 방문 계획 지도와 같은 둥근 칸(발자국 + '도보 N분'), 길 가운데에 */
let LP=null;const PW=$('pwk'),FOOT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/></svg>';
const placeL=()=>{if(!LP){PW.hidden=true;return}const m=svg.getScreenCTM(),b=$('box').getBoundingClientRect();if(!m)return;const q=new DOMPoint(LP[0],LP[1]).matrixTransform(m);PW.style.left=f(q.x-b.left)+'px';PW.style.top=f(q.y-b.top)+'px';PW.hidden=false};
const DOTS=new Set();
const setV=()=>{svg.setAttribute('viewBox',V.map(f).join(' '));const k=sc();SZ.forEach(([e,a])=>{for(const n in a)e.setAttribute(n,f(typeof a[n]==='function'?a[n](k):a[n]*k))});DOTS.forEach(e=>e.setAttribute('stroke-dasharray',`0 ${f(8*k)}`));placeL()};
const OK=D.lots.filter(r=>r.ok);const xs=OK.map(r=>r.x).concat(D.dome[0]),ys=OK.map(r=>r.y).concat(D.dome[1]);
const V0=[Math.min(...xs)-70,Math.min(...ys)-60,Math.max(...xs)-Math.min(...xs)+140,Math.max(...ys)-Math.min(...ys)+120];let V=V0.slice();
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);(p||$('dyn')).appendChild(e);return e};
const T=(x,y,s,o)=>{o=o||{};const fs=o.fs||12,dx=o.dx||0,dy=o.dy||0;const t=el('text',{'font-family':'Pretendard,system-ui,sans-serif','paint-order':'stroke',stroke:'#fff','stroke-linejoin':'round',fill:o.fill||'#0A0A0A','font-weight':o.fw||400,'text-anchor':o.a||'start'},o.p);t.textContent=s;SZ.push([t,{'font-size':fs,'stroke-width':3,x:k=>x+dx*k,y:k=>y+dy*k}]);return t};
let ALL=false,DAY=1,HR=4,ON=-1;const KW={},KWL=new Set();
/* 메인에 끼울 때: 요일은 오늘(서울 시각, 토·일만 주말로), 표는 걸어서 빠른 순으로 전부(목록 칸은 높이를 고정하고 안에서 넘겨 봐요) */
const EM=document.documentElement.classList.contains('em');let MORE=true;const LIM0=5;
const DM=v=>EM&&v>=1000?(v/1000).toFixed(1)+'km':v.toLocaleString('ko-KR')+'m';
if(EM){const wd=new Date(Date.now()+9*36e5).getUTCDay();DAY=wd===0?2:wd===6?1:0;{const h=$('det').querySelector('p');if(h)h.remove()}} /* 끼울 때 주차장 상세는 표 아래(오른쪽)로 */
const kakao=i=>{const r=D.lots[i];if(r.ws!=='route'||KW[r.code]||KWL.has(r.code))return;KWL.add(r.code);detail(i);
 fetch((location.hostname==='olltime.vercel.app'?'':'https://olltime.vercel.app')+'/api/walk?lot='+encodeURIComponent(r.code),{cache:'no-store'}).then(x=>x.json().catch(()=>({ok:false,note:'응답 형식이 다름'}))).catch(()=>({ok:false,note:'서버에 닿지 못함'})).then(j=>{KW[r.code]=j;KWL.delete(r.code);draw();if(ON===i)hl(i)})};
/* 표의 도보 시간: 처음엔 미리 잰 어림값('약 N분'), 곧 카카오 값으로 바꿔요. 카카오는 한 번에 길 하나라서
   /api/walk?lots=a,b,c 가 DOME을 경유지로 끼운 길 하나로 3곳씩 받아요(주차장 → DOME 구간만). 누른 곳은 따로 정확한 길(KW)을 받아요 */
const KB={},KBL=new Set();
const batch=list=>{const todo=list.filter(r=>r.ws==='route'&&!KW[r.code]&&!KB[r.code]&&!KBL.has(r.code)).map(r=>r.code);
 for(let k=0;k<todo.length;k+=3){const g=todo.slice(k,k+3);g.forEach(c=>KBL.add(c));
  fetch((location.hostname==='olltime.vercel.app'?'':'https://olltime.vercel.app')+'/api/walk?lots='+g.map(encodeURIComponent).join(','),{cache:'no-store'}).then(x=>x.json()).catch(()=>null)
   .then(j=>{if(j&&j.ok)for(const x of j.lots||[])KB[x.code]={min:x.min,m:x.m};g.forEach(c=>KBL.delete(c));draw();if(ON>=0)hl(ON)})}};
const shown=()=>{let n=0;return D.lots.filter(r=>r.ok&&(MORE||++n<=LIM0))};
const [dx,dy]=D.dome;
{const c=el('circle',{cx:dx,cy:dy,fill:'#0A0A0A'});SZ.push([c,{r:4}]);T(dx,dy,'KSPO DOME',{fs:13,fw:600,a:'middle',dy:-10})}
D.gate.forEach(([n,x,y])=>{const r=el('rect',{fill:'#6B6B74'});SZ.push([r,{x:k=>x-3*k,y:k=>y-3*k,width:6,height:6}]);T(x,y,n,{fs:12,fill:'#6B6B74',dx:6,dy:14})});
D.stn.forEach(([n,x,y])=>{const r=el('rect',{fill:'#fff',stroke:'#0A0A0A'});SZ.push([r,{x:k=>x-5*k,y:k=>y-5*k,width:10,height:10,'stroke-width':1.5}]);T(x,y,n,{fs:12.5,fw:600,dx:9,dy:5})});
const RG=el('g',{});const rts=D.lots.map((r,i)=>{if(!r.rp)return null;const p=el('path',{d:r.rp,fill:'none',stroke:'#71717A','stroke-linejoin':'round','stroke-linecap':'round',opacity:.35},RG);const a={'stroke-width':2};SZ.push([p,a]);return {p,a}});
/* 고른 주차장의 걷는 길: 방문 계획 지도와 같은 점선(굵기 3px 둥근 점, 8px 간격) */
const KL=el('path',{fill:'none',stroke:'#0A0A0A','stroke-linejoin':'round','stroke-linecap':'round',display:'none'},RG.parentNode);const KLa={'stroke-width':3};SZ.push([KL,KLa]);DOTS.add(KL);
const LL=(lo,la)=>{const a=lo-127.12,b=la-37.52,v=[a,b,a*a,b*b,a*b,1],X=D.ll.cx,Y=D.ll.cy;let x=0,y=0;for(let k=0;k<6;k++){x+=X[k]*v[k];y+=Y[k]*v[k]}return [x,y]};
const G=el('g',{});const mk=[];
D.lots.forEach((r,i)=>{const g=el('g',{class:'mk','data-i':i},G);const rad=r.ok?8+Math.sqrt(r.cap)/2.2:4.5;
 const c=el('circle',{cx:r.x,cy:r.y,fill:r.ok?'#0A0A0A':'#fff'},g);const m={g,c,rad,w:r.ok?1.5:1.3,col:r.ok?'#fff':'#A1A1AA'};m.cr=rad;m.cw=m.w;c.setAttribute('stroke',m.col);SZ.push([c,{r:k=>m.cr*k,'stroke-width':k=>m.cw*k}]);
 if(r.ok){const t=el('text',{x:r.x,'font-weight':600,'text-anchor':'middle',fill:'#fff','font-family':'Pretendard,system-ui,sans-serif','pointer-events':'none'},g);t.textContent=i+1;m.t=t;SZ.push([t,{'font-size':11.5,y:k=>r.y+4*k}])}
 mk.push(m)});
const DAYS=['평일','토','일·공휴일'];
const hm=s=>s.slice(0,2)+':'+s.slice(2);
const hrs=s=>{const [a,b]=s.split('-');if(!a||!b||a==='-')return '정보 없음';if(a==='0000'&&(b==='2400'||b==='2359'))return '24시간';if(a==='0000'&&b==='0000')return '정보 없음';return `${hm(a)}~${hm(b)}`};
const close=s=>{const [a,b]=s.split('-');if(!a||!b||a==='-'||(a==='0000'&&b==='0000'))return '정보 없음';if(a==='0000'&&(b==='2400'||b==='2359'))return '없음(24시간)';return b==='2400'?'24:00':hm(b)};
const fee=(r,h)=>{if(r.free)return 0;if(!r.fee||r.fee.bm==null||r.fee.bc==null)return null;const t=h*60,F=r.fee,am=F.am||F.bm,ac=F.ac==null?F.bc:F.ac;let v=F.bc+Math.max(0,Math.ceil((t-F.bm)/am))*ac;if(r.dmax)v=Math.min(v,r.dmax);return v};
const won=v=>v==null?'정보 없음':v===0?'무료':v.toLocaleString('ko-KR')+'원';
/* 실시간: /api/nearrt(서울시 GetParkingInfo)에서 받아 r.rt에 넣어요. 받기 전엔 빈칸, 못 받으면 '정보 없음', 서울시가 실시간을 안 주는 곳은 '무' */
let RT=0; /* 0 받는 중 · 1 받음 · -1 못 받음 */
const today=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const rtAt=a=>a?(a.slice(0,10)===today()?a.slice(11,16):a.slice(5,16).replace('-','/')):'';
const rtx=r=>r.rt?`빈자리 ${Math.max(r.cap-r.rt.cur,0)}면`:RT===0?'':RT<0?'정보 없음':'무';
const rtsub=r=>r.rt?`${r.rt.cur}대/${r.cap}면 · ${Math.round(r.rt.cur/r.cap*100)}%${r.rt.cur/r.cap>=.7?' · 70% 넘음':''} · ${rtAt(r.rt.at)}`:'';
function detail(i){const r=D.lots[i],dn=DAYS[DAY];
 const rows=[['위치',`${r.addr} · ${r.side}쪽<small>가까운 문 ${r.gate} · ${r.stn} ${r.stn_m.toLocaleString('ko-KR')}m</small>`],
  ['도보',(()=>{const k=KW[r.code];if(r.ws!=='route')return `약 ${r.w}분 · 약 ${r.wm.toLocaleString('ko-KR')}m<small>KSPO DOME까지 직선 ${r.m.toLocaleString('ko-KR')}m × 1.3 어림</small>`;if(k&&k.ok)return `${k.min}분 · ${DM(k.m)}<small>${new Date(k.at).toTimeString().slice(0,5)} 기준</small>${k.steps&&k.steps.length?`<small>${k.steps.slice(0,8).map(x=>x.text).join(' → ')}</small>`:''}`;const b=KB[r.code];return `${b?`${b.min}분 · ${DM(b.m)}`:`약 ${r.w}분 · 약 ${DM(r.wm)}`}<small>${KWL.has(r.code)?'길 불러오는 중…':k?(k.note||'길을 불러오지 못함'):'누르면 길과 시간을 불러와요'}</small>`})()],
  ['운영시간',`평일 ${hrs(r.h[0])} · 토 ${hrs(r.h[1])} · 일·공휴일 ${hrs(r.h[2])}`],
  ['출차 마감',`${dn} ${close(r.h[DAY])}`],
  ['요금',`${r.rate}${r.dmax?` · 하루 최대 ${r.dmax.toLocaleString('ko-KR')}원`:''}`],
  [`${HR}시간 예상`,won(fee(r,HR))],
  ['실시간',r.rt?`있음 · ${rtAt(r.rt.at)} 기준<small>지금 ${r.rt.cur}대 · 전체 ${r.cap}면(1면 = 차 1대) · 빈자리 ${Math.max(r.cap-r.rt.cur,0)}면 · ${Math.round(r.rt.cur/r.cap*100)}%${r.rt.cur/r.cap>=.7?' · 70% 넘음, 자리 없을 수 있음':''}</small>`:RT===0?'불러오는 중':RT<0?'정보 없음':'실시간 무'],
  ['장애인 구역',r.di||'정보 없음'],['결제 방법',r.pay||'정보 없음'],['높이·기계식','정보 없음'],['예약','정보 없음'],
  ['면 수',`${r.cap}면 · ${r.t}`]];
 const kw=KW[r.code],IC='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
 $('det').innerHTML=`<h2>${r.ok?(i+1)+'. ':''}${r.n}</h2>${r.why.length?`<p>조건부: ${r.why.join(', ')}</p>`:''}<dl>${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="pacts"><a class="btn" href="${(kw&&kw.link)||r.kl}" target="_blank" rel="noopener">카카오맵 길찾기${IC}<span class="sr">, 새 창</span></a></div>`;{const d=$('det');d.scrollTop=0;d.classList.toggle('end',d.scrollHeight-d.clientHeight<4)}}
function hl(i){const kw=i>=0?KW[D.lots[i].code]:null,kp=kw&&kw.ok&&kw.path&&kw.path.length>1;
 rts.forEach((q,k)=>{if(!q)return;const on=k===i&&!kp;q.p.setAttribute('stroke',on?'#0A0A0A':'#71717A');q.p.setAttribute('opacity',on?1:(i>=0?.18:.35));q.a['stroke-width']=on?3:2;if(on)DOTS.add(q.p);else{DOTS.delete(q.p);q.p.removeAttribute('stroke-dasharray')}if(on)RG.appendChild(q.p)});
 if(kp){KL.setAttribute('d','M'+kw.path.map(([lo,la])=>LL(lo,la).map(f).join(' ')).join(' L'));KL.setAttribute('display','');G.parentNode.insertBefore(KL,G)}else KL.setAttribute('display','none');
 if(i>=0&&(kp||rts[i])){const q=kp?KL:rts[i].p,L=q.getTotalLength(),pt=q.getPointAtLength(L*.5);PW.innerHTML=FOOT+`도보 ${kp?kw.min:KB[D.lots[i].code]?KB[D.lots[i].code].min:'약 '+D.lots[i].w}분`;LP=[pt.x,pt.y]}else LP=null;
 ON=i;mk.forEach((m,k)=>{const on=k===i,okk=D.lots[k].ok;m.c.setAttribute('stroke',on?'#0A0A0A':m.col);m.c.setAttribute('fill',okk&&!on?'#0A0A0A':'#fff');if(m.t)m.t.setAttribute('fill',on?'#0A0A0A':'#fff');m.cw=on?2.5:m.w;m.cr=on&&!okk?6.5:m.rad;if(on)m.g.parentNode.appendChild(m.g)});setV();
 document.querySelectorAll('#tb tr').forEach(tr=>tr.classList.toggle('on',+tr.dataset.i===i));if(i>=0)detail(i);
 if(EM&&i>=0){const tr=document.querySelector('#tb tr.on'),pn=document.querySelector('.pane');if(tr&&pn){const r=tr.getBoundingClientRect(),q=pn.getBoundingClientRect(),th=document.querySelector('#tbl thead').offsetHeight;if(r.top<q.top+th)pn.scrollTop-=q.top+th-r.top;else if(r.bottom>q.bottom)pn.scrollTop+=r.bottom-q.bottom}}}
function draw(){mk.forEach((m,k)=>{m.g.style.display=(ALL||D.lots[k].ok)?'':'none'});$('thF').textContent=`${HR}시간 요금`;
 let nshow=0;const LIM=MORE?1e9:LIM0,NOK=D.lots.filter(r=>r.ok).length;
 $('tb').innerHTML=D.lots.map((r,i)=>(!ALL&&!r.ok)||(r.ok&&++nshow>LIM)?'':`<tr data-i="${i}" class="${r.ok?'':'off'}"><td class="k">${r.ok?i+1:''}</td><td>${r.n}<small>${r.ok?`${r.addr}${EM?'':` · 직선 ${r.m.toLocaleString('ko-KR')}m`}`:r.why.join(' · ')}</small></td><td class="n">${(k=>k&&k.ok?`${k.min}분<small>${DM(k.m)}</small>`:KB[r.code]?`${KB[r.code].min}분<small>${DM(KB[r.code].m)}</small>`:`약 ${r.w}분<small>${DM(r.wm)}</small>`)(KW[r.code])}</td><td class="nw">${hrs(r.h[DAY])}</td><td class="n">${won(fee(r,HR))}</td><td>${r.rt?`<b>${rtx(r)}</b><small>${rtsub(r)}</small>`:'무'}</td></tr>`).join('');
 $('more').hidden=MORE||NOK<=LIM0;if(EM)$('more').textContent=`${NOK-LIM0}곳 더 보기`;
 $('tbl').classList.toggle('nort',!D.lots.some(r=>r.rt));if(EM)$('src').textContent='출처: 서울시 주차정보안내시스템 · 공공데이터포털'+(D.lots.some(r=>r.rt)?' · 서울특별시 공공데이터(시영주차장 실시간)':'')+' · 지도 © OpenStreetMap 기여자';
 $('vA').setAttribute('aria-pressed',String(!ALL));$('vB').setAttribute('aria-pressed',String(ALL));
 document.querySelectorAll('#sD button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.d===DAY)));document.querySelectorAll('#sH button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.h===HR)));
 if(ON>=0)hl(ON)}
DAYS.forEach((d,k)=>{const b=document.createElement('button');b.type='button';b.dataset.d=k;b.textContent=d;b.onclick=()=>{DAY=k;draw()};$('sD').appendChild(b)});
[2,3,4,5,6].forEach(h=>{const b=document.createElement('button');b.type='button';b.dataset.h=h;b.textContent=h+'시간';b.onclick=()=>{HR=h;draw()};$('sH').appendChild(b)});
$('more').onclick=()=>{MORE=true;draw();batch(shown())};
if(EM){const pn=document.querySelector('.pane'),f=()=>pn.classList.toggle('end',pn.scrollHeight-pn.scrollTop-pn.clientHeight<4);pn.addEventListener('scroll',f,{passive:true});new ResizeObserver(f).observe($('tbl'))}
$('vA').onclick=()=>{ALL=false;if(ON>=0&&!D.lots[ON].ok)ON=-1;draw()};$('vB').onclick=()=>{ALL=true;draw()};
$('tb').addEventListener('click',e=>{const tr=e.target.closest('tr[data-i]');if(!tr)return;const i=+tr.dataset.i,r=D.lots[i];V=[r.x-V[2]/2,r.y-V[3]/2,V[2],V[3]];setV();hl(i);kakao(i)});
/* 정보는 누를 때만(마우스를 올리는 것만으로는 바뀌지 않게, 갱민 요청) */
G.addEventListener('click',e=>{const g=e.target.closest('.mk');if(g){hl(+g.dataset.i);kakao(+g.dataset.i)}});
let drag=null;const box=$('box');
const zoom=(s,cx,cy)=>{V=[cx-(cx-V[0])*s,cy-(cy-V[1])*s,V[2]*s,V[3]*s];setV()};
$('zin').onclick=()=>zoom(.7,V[0]+V[2]/2,V[1]+V[3]/2);$('zout').onclick=()=>zoom(1/.7,V[0]+V[2]/2,V[1]+V[3]/2);$('zr').onclick=()=>{V=V0.slice();setV()};
box.addEventListener('wheel',e=>{if(EM&&!e.ctrlKey)return;e.preventDefault();const r=svg.getBoundingClientRect(),s=Math.max(V[2]/r.width,V[3]/r.height);zoom(e.deltaY<0?.85:1/.85,V[0]+(e.clientX-r.left)*s,V[1]+(e.clientY-r.top)*s)},{passive:false});
box.addEventListener('pointerdown',e=>{if(e.target.closest('.ctl')||e.target.closest('.mk'))return;drag=[e.clientX,e.clientY,V[0],V[1]];box.setPointerCapture(e.pointerId)});
box.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(),s=Math.max(V[2]/r.width,V[3]/r.height);V[0]=drag[2]-(e.clientX-drag[0])*s;V[1]=drag[3]-(e.clientY-drag[1])*s;setV()});
box.addEventListener('pointerup',()=>{drag=null});
setV();draw();batch(shown());
/* 끼울 때는 정보 칸 높이를 처음부터 잡아 두고, 걸어서 가장 빠른 곳을 골라 둬요 */
if(EM){$('det').addEventListener('scroll',e=>{const d=e.currentTarget;d.classList.toggle('end',d.scrollHeight-d.scrollTop-d.clientHeight<4)},{passive:true});const f=shown()[0];if(f)hl(D.lots.indexOf(f))}
/* 실시간 빈자리: 처음에 한 번, 열어 둔 동안 5분마다(화면이 보일 때만). 서울시가 실시간을 주는 곳의 값만 바꿔요 */
const loadRt=()=>fetch('/api/nearrt',{cache:'no-store'}).then(x=>x.json()).then(j=>{if(!j||!j.ok)throw 0;D.lots.forEach(r=>{const v=j.lots&&j.lots[r.code];r.rt=v?{cur:Math.min(v.cur,Math.max(v.cap,r.cap)),at:v.at}:null;if(v&&v.cap&&v.cap!==r.cap)r.cap=v.cap});RT=1}).catch(()=>{RT=RT===1?1:-1}).then(()=>{draw();if(ON>=0)detail(ON)});
loadRt();setInterval(()=>{if(document.visibilityState==='visible')loadRt()},300000);
</script></body></html>
'''
open('../../nearpark.html', 'w', encoding='utf-8').write(page)
print(len(page), nok, capok)

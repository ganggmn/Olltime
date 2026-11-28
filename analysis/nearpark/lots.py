"""서울시 주차정보안내시스템(parking.seoul.go.kr) 송파·강동 목록 중 KSPO DOME 1.6km 안 71곳 → 누구나 쓸 수 있는 근처 주차장 고르기"""
import json, math, pyproj
D0 = (37.51916, 127.127514)  # KSPO DOME 가운데
TR = pyproj.Transformer.from_crs(4326, 5179, always_xy=True)
GATE = {'북2문': (37.523703, 127.127884), '동2문': (37.515869, 127.130401), '남2문': (37.514249, 127.122817), '서2문': (37.522195, 127.115862)}
STN = {'올림픽공원역': (37.51615, 127.130875), '한성백제역': (37.516644, 127.116207), '몽촌토성역': (37.517525, 127.112672)}
TYPE = {'NW': '공영 노외', 'NS': '공영 노상', 'NP': '민영 노외', 'BS': '부설', 'BP': '부설', 'T': '구간'}
def dist(a, b):
    x = (b[1] - a[1]) * math.pi / 180 * math.cos(a[0] * math.pi / 180) * 6371000; y = (b[0] - a[0]) * math.pi / 180 * 6371000
    return math.hypot(x, y)
base = [l.rstrip('\n').split('|') for l in open('base.txt', encoding='utf-8') if l.strip()]
EX = json.load(open('extra.json', encoding='utf-8'))
WR = {r['code']: r for r in json.load(open('walk_routes.json', encoding='utf-8'))['rows']}
WP = {}
for _l in open('walk_osm.txt', encoding='utf-8'):
    _l = _l.strip()
    if _l: _i, _p = _l[:-1].split(';', 1); WP[int(_i)] = _p
det = {r[0]: r for r in (l.rstrip('\n').split('|') for l in open('detail.txt', encoding='utf-8') if l.strip())}
def hm(s):
    s = s.strip()
    if not s or s == '-': return None
    return int(s[:2]) * 60 + int(s[2:])
def closes(rng):
    a, b = rng.split('-') if '-' in rng and rng != '-' else ('', '')
    a, b = hm(a), hm(b)
    if a is None or b is None: return None, None
    if a == 0 and b == 0: return None, None          # 0000-0000 = 정보 없음
    if b == 1440 or (a == 0 and b >= 1439): return a, 1440
    if b <= a: b += 1440                              # 밤 넘김(예: 0800-0200, 1800-0700)
    return a, b
LOW_ACCESS = [('고객전용', '고객 전용'), ('병원', '환자 우선'), ('의원', '환자 우선'), ('보건소', '방문객 우선'), ('거주자', '거주자 우선'),
              ('갈비', '가게 손님 우선일 수 있음'), ('청와옥', '가게 손님 우선일 수 있음'), ('칸지고고', '가게 손님 우선일 수 있음'),
              ('한증막', '가게 손님 우선일 수 있음'), ('볼링', '가게 손님 우선일 수 있음'), ('스크린골프', '가게 손님 우선일 수 있음'), ('웨딩', '예식 손님 우선일 수 있음')]
out = []
for b in base:
    code, name, typ, rule, cap, la, lo, dd, addr = b; d = det[code]
    wkd, wke, hol, rate, daymax, pay = d[1], d[2], d[3], d[4], d[5], d[6]
    phone, sync, npos = d[9], d[11], int(d[13] or 1)
    la, lo, cap = float(la), float(lo), int(cap)
    r0, r1 = rate.split('+'); base_c, base_m = (r0.split('/') + [''])[:2]; add_c, add_m = (r1.split('/') + [''])[:2]
    free = base_c == '0' and add_c in ('0', '') and typ != 'T'
    has_rate = base_c not in ('', ) and not (base_c == '0' and add_c in ('0', '')) and typ != 'T'
    reasons = []
    if code == '3229278': reasons.append('공원 주차장 자체(만차인 그곳)')
    if typ == 'T': reasons.append('구간형(요금·시간 정보 없음)')
    if rule == '3': reasons.append('거주자 우선')
    for k, why in LOW_ACCESS:
        if k in name and why not in reasons: reasons.append(why)
    if not has_rate and typ in ('BS', 'NP') and code != '3214497': reasons.append('요금·운영 정보 없음(누구나 쓸 수 있는지 모름)')
    hrs = {}
    std = EX['std'].get(name)
    if std:  # 공영은 표준데이터(2026-04) 운영시간을 우선
        wkd, wke, hol = (std[k].replace(':', '').replace('2359', '2400') for k in ('wkd', 'sat', 'hol'))
    for k, rng in (('평일', wkd), ('토', wke), ('일·공휴일', hol)):
        a, e = closes(rng); hrs[k] = (a, e)
    late = []
    for k, (a, e) in hrs.items():
        if e is None: late.append(f'{k} 운영시간 정보 없음')
        elif e < 22 * 60: late.append(f'{k} {e // 60:02d}:{e % 60:02d}에 닫음')
        elif a is not None and a > 16 * 60: late.append(f'{k} {a // 60:02d}:{a % 60:02d}부터')
    if cap < 30: reasons.append('작음(30면 미만)')
    g = min(GATE, key=lambda n: dist((la, lo), GATE[n])); s = min(STN, key=lambda n: dist((la, lo), STN[n]))
    X, Y = TR.transform(lo, la)
    o = dict(code=code, name=name, type=TYPE.get(typ, typ), typ=typ, cap=cap, lat=la, lon=lo, X=round(X, 1), Y=round(Y, 1), addr=addr,
             dome_m=round(dist((la, lo), D0)), walk_min=round(dist((la, lo), D0) * 1.3 / 75), gate=g, gate_m=round(dist((la, lo), GATE[g])),
             stn=s, stn_m=round(dist((la, lo), STN[s])), wkd=wkd, wke=wke, rate=(f'{base_m}분 {int(base_c):,}원, 이후 {add_m}분당 {int(add_c):,}원' if has_rate and add_c not in ('', '0') and base_m not in ('', '0') else (f'{base_m}분 {int(base_c):,}원' if has_rate and base_m not in ('', '0') else ('무료' if free else '정보 없음'))),
             daymax=(int(daymax) if daymax not in ('', '0') else None), phone=phone, sync=sync, npos=npos, why=reasons, hours=late,
             hol=hol, fee=dict(bm=int(base_m) if base_m not in ('', '0') else None, bc=int(base_c) if base_c not in ('',) else None,
                               am=int(add_m) if add_m not in ('', '0') else None, ac=int(add_c) if add_c not in ('',) else None) if has_rate else None,
             free=free, rt=EX['rt'].get(code), di=(EX['di'].get(code) or (('있음' if std['di'] == 'Y' else '없음') if std else None)),
             pay=(std['pay'] or None) if std else None, std=std['no'] if std else None)
    fee4 = None
    if has_rate and base_m not in ('', '0') and base_c != '':
        bm, bc = int(base_m), int(base_c); am, ac = (int(add_m), int(add_c)) if add_m not in ('', '0') and add_c != '' else (bm, bc)
        fee4 = bc + max(0, -(-(240 - bm) // am)) * ac
        if daymax not in ('', '0'): fee4 = min(fee4, int(daymax))
    elif free: fee4 = 0
    o['fee4'] = fee4
    ang = math.degrees(math.atan2((lo - D0[1]) * math.cos(math.radians(D0[0])), la - D0[0])) % 360
    o['side'] = '북' if ang >= 315 or ang < 45 else '동' if ang < 135 else '남' if ang < 225 else '서'
    wr = WR.get(code)
    if wr:
        o.update(walk_m=wr['walk_m'], walk_min=wr['walk_min'], walk_src='route', kakao_min=wr['kakao_min'], kakao_short=wr['kakao_short'], route=WP[wr['i']], overlap=min(wr['k_in_o'], wr['o_in_k']))
    else:
        o.update(walk_m=round(dist((la, lo), D0) * 1.3), walk_src='est')
    o['ok'] = not reasons and not late
    o['note'] = [f'{k} {e // 60:02d}:{e % 60:02d}까지' for k, (a, e) in hrs.items() if e is not None and 22 * 60 <= e < 23 * 60]
    o['close'] = {k: (None if e is None or e >= 1440 else f'{(e // 60) % 24:02d}:{e % 60:02d}') for k, (a, e) in hrs.items()}
    out.append(o)
ok = [o for o in out if o['ok']]
ok.sort(key=lambda o: o['dome_m'])
json.dump(dict(src='서울특별시 주차정보안내시스템(parking.seoul.go.kr) 송파구·강동구 주차장 목록, 2026-11-29 0시 조회', dome=D0, lots=out), open('near_lots.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('추천', len(ok), sum(o['cap'] for o in ok))
for o in ok: print(f"{o['dome_m']:5d}m 걸어서~{o['walk_min']:2d}분 {o['cap']:4d}면 {o['type']:8s} {o['name']} | {o['gate']} {o['gate_m']}m | {o['stn']} {o['stn_m']}m | 평일 {o['wkd']} 주말 {o['wke']} | {o['rate']} {o['daymax']}")
print('--- 조건부/제외')
for o in sorted([o for o in out if not o['ok']], key=lambda o: o['dome_m']):
    print(f"{o['dome_m']:5d}m {o['cap']:4d}면 {o['type']:8s} {o['name']} | {', '.join(o['why'] + o['hours'])}")

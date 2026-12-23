"""야외 행사(88잔디마당) 시험 준비: 2024~2026년 공원 시간대별 인원, 돔·작은 공연 일정, 2025년 주차를 한 파일로 모아요.
2024년 공원 인원은 오륜동 생활인구에서 공연 없는 날의 동−공원 차이(2025년, 날 종류·시각별 가운데 값)를 뺀 어림값이에요.
사용: python3 outdoor_events_prep.py <data 폴더> <2026.json> <결과.json>
  2026.json: {'P': {날짜: [24시간 인원]}, 'C': {날짜: [20분 간격 72칸 주차]}}  인원은 grid_park_hourly.py, 주차는 small_shows_2025.py가 쓰는 2025년 입출차 자료에서
  결과 파일에는 생활인구 원자료 값이 들어 있어서 저장소에 올리지 않아요"""
import json,glob,sys,pathlib,pandas as pd,numpy as np
D,X,OUTF=sys.argv[1:4];A=pathlib.Path(__file__).resolve().parent
H24={'2024-'+x for x in '01-01 02-09 02-10 02-11 02-12 03-01 04-10 05-05 05-06 05-15 06-06 08-15 09-16 09-17 09-18 10-01 10-03 10-09 12-25'.split()}
HOL=H24|{r[:4]+'-'+r[4:6]+'-'+r[6:] for r in pd.read_csv(f'{D}/holidays.csv',dtype=str).iloc[:,0]};mm=lambda t:int(t[:2])*60+int(t[3:5]);wd=lambda s:pd.Timestamp(s).weekday()
k=lambda s:'hol' if wd(s)==6 or s in HOL else 'sat' if wd(s)==5 else 'fri' if wd(s)==4 else 'wk'
site=json.load(open(f'{D}/checks/shows_site_2024-12_2025-12.json'))['list'];s25={s['d'] for s in site if s['venue']=='KSPO DOME'}
p=pd.read_csv(f'{D}/checks/park_population_2025_hourly_poi127_full.csv');p['t']=pd.to_datetime(p.ts);park=p.set_index('t').park_pop
d=pd.read_csv(f'{D}/livingpop_songpa_2024_2025.csv',encoding='utf-8-sig',dtype={'dong':str,'date':str,'hour':str});d=d[d.dong=='11710566'];d['t']=pd.to_datetime(d.date+d.hour,format='%Y%m%d%H');dong=d.set_index('t').total.sort_index()
J=pd.DataFrame({'dong':dong,'park':park}).dropna();J['day']=J.index.strftime('%Y-%m-%d');J['h']=J.index.hour;J=J[~J.day.isin(s25)];J['k']=J.day.map({x:k(x) for x in J.day.unique()});OFF=(J.dong-J.park).groupby([J.k,J.h]).median()
P={}
for t in pd.date_range('2024-01-01','2025-12-31'):
    s=t.strftime('%Y-%m-%d');q=pd.date_range(s,periods=24,freq='h');v=park.reindex(q).values if s>='2025' else dong.reindex(q).values-np.array([OFF[(k(s),h)] for h in range(24)])
    if not np.isnan(v).any():P[s]=[round(max(300.,float(x))) for x in v]
x=json.load(open(X));P.update(x['P'])
DM={};SM={}
for s in json.load(open(A/'sim/sched2024.json',encoding='utf-8')) if (A/'sim/sched2024.json').exists() else json.load(open(f'{D}/../analysis/sim/sched2024.json',encoding='utf-8')):DM.setdefault(s['d'],[]).append([s['st'],s['name']])
for s in site:
    if s['d'][:4]!='2025':continue
    if s['venue']=='KSPO DOME':DM.setdefault(s['d'],[]).append([mm(s['t']),s['name']])
    elif s['venue'] in('올림픽홀','핸드볼경기장'):SM.setdefault(s['d'],[]).append({'v':'올림픽홀' if s['venue']=='올림픽홀' else '티켓링크 라이브 아레나','st':mm(s['t'])})
# 2026년 축제 날과 그 전날의 돔·작은 공연(올림픽공원 누리집 일정)
for d0,t,n in(('2026-09-18',1140,'NCT 127'),('2026-09-19',1020,'NCT 127'),('2026-09-20',960,'NCT 127')):DM.setdefault(d0,[]).append([t,n])
for d0,t in(('2026-09-04',1200),('2026-09-05',1080),('2026-09-06',960),('2026-09-19',1080),('2026-09-20',1020),('2026-10-17',1080),('2026-10-18',960)):SM.setdefault(d0,[]).append({'v':'올림픽홀','st':t})
K=pd.concat([pd.read_csv(f,dtype=str) for f in glob.glob(str(A/'kopis_daily_2024*.csv'))+glob.glob(str(A/'kopis_daily_2025.csv'))]);K['n']=pd.to_numeric(K.totnmrs,errors='coerce').fillna(0);K['d']=pd.to_datetime(K['from']).dt.strftime('%Y-%m-%d')
# 2024년 작은 공연은 시작 시각 목록이 없어 판매 1,000장 넘는 날만 평일 20시·토 18시·일 17시로 봐요
for d0,g in K[K.d<'2025'].groupby('d'):
    for a,b in(('올림픽홀','올림픽홀'),('티켓링크','티켓링크 라이브 아레나')):
        if g[g.prfnmplc.str.startswith(a)].n.sum()>=1000:SM.setdefault(d0,[]).append({'v':b,'st':1020 if wd(d0)==6 else 1080 if wd(d0)==5 else 1200})
KS=K[K.prfnmplc.str.contains('KSPO')].groupby('d').n.sum().to_dict()
json.dump(dict(P=P,D=DM,S=SM,KS=KS,C=x['C'],hol=sorted(HOL)),open(OUTF,'w'),ensure_ascii=False);print('인원',len(P),'일, 주차',len(x['C']),'일')

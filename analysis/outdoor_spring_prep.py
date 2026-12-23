"""2025년 봄을 모르는 자료로 두고 하는 시험의 준비. 배우는 자료 2024-01-01~2025-02-28, 채점 2025-03-01~06-30.
사용: python3 outdoor_spring_prep.py <data 폴더> <결과.json>   (결과 파일은 생활인구 원자료라 저장소에 올리지 않아요)"""
import json,sys,pathlib,glob,re,pandas as pd,numpy as np
D=sys.argv[1];R=D+'/..';A=str(pathlib.Path(__file__).resolve().parent)
p24={'S':json.load(open(f'{R}/analysis/sim/sched2024.json',encoding='utf-8')),'hol':['2024-'+x for x in '01-01 02-09 02-10 02-11 02-12 03-01 04-10 05-05 05-06 05-15 06-06 08-15 09-16 09-17 09-18 10-01 10-03 10-09 12-25'.split()]};H=set(p24['hol'])|{r[:4]+'-'+r[4:6]+'-'+r[6:] for r in pd.read_csv(f'{D}/holidays.csv',dtype=str).iloc[:,0]}
site=json.load(open(f'{D}/checks/shows_site_2024-12_2025-12.json'))['list'];mm=lambda t:int(t[:2])*60+int(t[3:5])
k=lambda s:'hol' if pd.Timestamp(s).weekday()==6 or s in H else 'sat' if pd.Timestamp(s).weekday()==5 else 'fri' if pd.Timestamp(s).weekday()==4 else 'wk'
p=pd.read_csv(f'{D}/checks/park_population_2025_hourly_poi127_full.csv');p['ts']=pd.to_datetime(p.ts);park=p.set_index('ts').park_pop
d=pd.read_csv(f'{D}/livingpop_songpa_2024_2025.csv',encoding='utf-8-sig',dtype={'dong':str,'date':str,'hour':str});d=d[d.dong=='11710566'];d['ts']=pd.to_datetime(d.date+d.hour,format='%Y%m%d%H');dong=d.set_index('ts').total.sort_index()
s25={s['d'] for s in site if s['venue']=='KSPO DOME'}
J=pd.DataFrame({'dong':dong,'park':park}).dropna();J=J[J.index<'2025-03-01'];J['day']=J.index.strftime('%Y-%m-%d');J['h']=J.index.hour;J['k']=J.day.map({x:k(x) for x in J.day.unique()});J0=J[~J.day.isin(s25)];few=[a for a in('wk','fri','sat','hol') if J0[J0.k==a].day.nunique()<3];print('공연 없는 날이 3일 안 되어 공연 날까지 쓴 종류',few);J=pd.concat([J0,J[J.k.isin(few)&J.day.isin(s25)]])
OFF=(J.dong-J.park).groupby([J.k,J.h]).median();print('동→공원 보정: 2025년 1~2월 공연 없는 날',J.day.nunique(),'일',J.groupby('k').day.nunique().to_dict())
P={}
for t in pd.date_range('2024-01-01','2025-06-30'):
    s=t.strftime('%Y-%m-%d');q=pd.date_range(s,periods=24,freq='h')
    v=park.reindex(q).values if s>='2025' else dong.reindex(q).values-np.array([OFF[(k(s),h)] for h in range(24)])
    if not np.isnan(v).any():P[s]=[round(max(300.,float(x))) for x in v]
DM={}
for x in p24['S']:DM.setdefault(x['d'],[]).append([x['st'],x['name'],x.get('run',150)])
for x in site:
    if x['venue']=='KSPO DOME' and x['d'][:4]=='2025':DM.setdefault(x['d'],[]).append([mm(x['t']),x['name'],150])
K=pd.concat([pd.read_csv(f,dtype=str) for f in glob.glob(A+'/kopis_daily_202[45]*.csv')]);K['n']=pd.to_numeric(K.totnmrs,errors='coerce').fillna(0);K['d']=pd.to_datetime(K['from']).dt.strftime('%Y-%m-%d')
V={'올림픽홀':'올림픽홀','티켓링크':'티켓링크 라이브 아레나'};SN={}
for d0,g in K.groupby('d'):
    for a,b in V.items():
        n=float(g[g.prfnmplc.str.startswith(a)].n.sum())
        if n>=300:SN.setdefault(d0,{})[b]=n
W='월화수목금토일'
def start(dg,day):
    w=pd.Timestamp(day).weekday()
    for m in re.finditer(r'([^,()]+)\(([\d:, ]+)\)',dg or ''):
        z=[W.index(c) for c in re.findall(r'([월화수목금토일])요일',m[1])]
        if not z:continue
        if (w in range(z[0],z[-1]+1)) if '~' in m[1] else w in z:return min(mm(x.strip()) for x in m[2].split(',') if ':' in x)
    return None
M=pd.read_csv(A+'/kopis_meta_2024_2025.csv',dtype=str,encoding='utf-8-sig').fillna('');SM={};no=0
for d0 in SN:
    if d0[:4]!='2024':continue
    for b in SN[d0]:
        c=M[(M.prfpdfrom.str.replace('.','-',regex=False)<=d0)&(M.prfpdto.str.replace('.','-',regex=False)>=d0)&M.fcltynm.str.contains('올림픽홀' if b=='올림픽홀' else '티켓링크|핸드볼')]
        z=[t for t in (start(x,d0) for x in c.dtguidance) if t]
        if z:SM.setdefault(d0,[]).append({'v':b,'st':min(z)})
        else:no+=1
for x in site:
    if x['d'][:4]=='2025' and x['venue'] in('올림픽홀','핸드볼경기장'):SM.setdefault(x['d'],[]).append({'v':'올림픽홀' if x['venue']=='올림픽홀' else '티켓링크 라이브 아레나','st':mm(x['t'])})
OUT=K[K.prfnmplc.str.contains('일대|잔디|수변')].groupby('d').n.max().to_dict();KS=K[K.prfnmplc.str.contains('KSPO')].groupby('d').n.sum().to_dict()
json.dump(dict(P=P,D=DM,S=SM,SN=SN,O=OUT,KS=KS,hol=sorted(H)),open(sys.argv[2],'w'),ensure_ascii=False)
print('날',len(P),'작은 공연 시각 못 읽음',no,'읽음',sum(len(v) for a,v in SM.items() if a<'2025'),'봄 날 수',sum('2025-03'<=a<'2025-07' for a in P))

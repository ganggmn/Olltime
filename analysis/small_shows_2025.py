"""작은 공연(올림픽홀·티켓링크 라이브 아레나) 때문에 주차와 사람이 얼마나 늘어나나 (2025년, 2026-12-23)

바탕(날 종류별 하루 모양) + KSPO DOME 공연 몫 + 작은 공연 몫(표 1,000장마다)을 시작 시각에 맞춰 한꺼번에 배우고, 공연 단위로 빼고 채점해요.
자료: data/checks/shows_site_2024-12_2025-12.json(누리집 일정), analysis/kopis_daily_2025.csv(판매 매수),
      data/checks/park_population_2025_hourly_poi127_full.csv(생활인구), data/holidays.csv,
      in.json(2025년 입출차 원자료에서 만든 북2·동2·남2문 안 차량 수. 원자료와 함께 저장소에 올리지 않아요)
사용: cd <in.json이 있는 폴더> && python3 small_shows_2025.py > small_shows_2025.txt   (표는 small_curve.json)
"""
import pandas as pd,numpy as np,json,os
from scipy.stats import pearsonr,spearmanr
D=os.path.expanduser('~/mnt/(주)한국체육산업개발 공모전/data')
J=json.load(open(f'{D}/checks/shows_site_2024-12_2025-12.json'))
first={};dn={};oth={};sm={}
for s in J['list']:
    if s['d'][:4]!='2025':continue
    if s['venue']=='KSPO DOME':
        dn[s['d']]=dn.get(s['d'],0)+1
        if s['d'] not in first or s['t']<first[s['d']]['t']:first[s['d']]=s
    else:oth.setdefault(s['d'],[]).append(s['venue'])
P=pd.read_csv(f'{D}/checks/park_population_2025_hourly_poi127_full.csv');P['d']=P.ts.str[:10];P['h']=P.ts.str[11:13].astype(int);PK=P.set_index(['d','h']).park_pop
K=pd.read_csv(f'{D}/../analysis/kopis_daily_2025.csv',dtype=str);K['n']=pd.to_numeric(K.totnmrs,errors='coerce');K['d']=pd.to_datetime(K['from']).dt.strftime('%Y-%m-%d')
ks=K[K.prfnmplc.str.contains('KSPO')].groupby('d').n.sum();al=K.groupby('d').n.sum()
hol={r[:4]+'-'+r[4:6]+'-'+r[6:] for r in pd.read_csv(f'{D}/holidays.csv',dtype=str).iloc[:,0]}
ty=lambda d:'we' if pd.Timestamp(d).weekday()>=5 or d in hol else 'wd'
days=sorted(P.d.unique());big=set(first)|{d for d in al.index if al[d]>=3000}
quiet=[d for d in days if d not in big]
def norm(ser,d,h):
    for w in(35,70,200):
        r=[x for x in quiet if ty(x)==ty(d) and abs((pd.Timestamp(x)-pd.Timestamp(d)).days)<=w]
        if len(r)>=5:break
    v=[ser.get((x,h)) for x in r];v=[x for x in v if x is not None and x==x];return np.median(v) if v else np.nan
import datetime as dt,warnings,sys;from scipy.stats import wilcoxon
warnings.simplefilter('ignore');I=json.load(open('in.json'));G3=['북2문','동2문','남2문']
cd={d:np.array([sum(p[x][i] for x in G3) for i in range(72)],float) for d,p in I['prof'].items()}
for d,v in I['car'].items():cd[d]=np.array(v[::4],float)
L=[s for s in J['list'] if s['d'][:4]=='2025'];mm=lambda t:int(t[:2])*60+int(t[3:5])
K['v']=K.prfnmplc.map(lambda x:'올림픽홀' if x.startswith('올림픽홀') else '핸드볼경기장' if '티켓링크' in x else '우리' if '우리금융' in x else '야외' if x=='일대' or '잔디' in x or '수변' in x else 'dome' if 'KSPO' in x else '뮤즈')
S=K.groupby(['d','v']).n.sum().unstack().fillna(0);sv=lambda d,v:float(S[v].get(d,0)) if v in S else 0.
sm={}
for s in L:
    if s['venue']!='KSPO DOME':sm.setdefault(s['d'],[]).append(s)
md={v:np.median([S[v][d] for d in S.index if S[v][d]>=300]) for v in('올림픽홀','핸드볼경기장','우리')};print('공연장별 하루 판매 중앙',md)
def parts(d,mode):
    o=[]
    for v in('올림픽홀','핸드볼경기장'):
        l=[s for s in sm.get(d,[]) if s['venue']==v];n=len(l)
        for s in l:
            q=sv(d,v)/n if mode=='실제' and sv(d,v)>=100 else md[v]
            o.append((mm(s['t']),q/1000))
    return o
bt=lambda d:2 if ty(d)=='we' else 1 if pd.Timestamp(d).weekday()==4 else 0
yd=lambda d,n=1:(dt.date.fromisoformat(d)-dt.timedelta(n)).isoformat()
def build(q,mode):
    step=20 if q=='car' else 60;n=1440//step;lo,hi=-600//step,420//step;m=hi-lo+1;src=cd if q=='car' else {d:PK[d].reindex(range(24)).values for d in days};R={}
    for d,x in src.items():
        x=np.asarray(x,float)
        if np.isnan(x).any() or dn.get(d,0)>1 or sv(d,'야외')>=1000:continue
        f=np.median(x[120//step:300//step+(q!='car')]);X=np.zeros((n,3*n+3*m));t=np.arange(n);X[t,bt(d)*n+t]=1
        def put(off,st,w):
            j=(t*step-st)/step-lo;i=np.floor(j).astype(int);fr=j-i
            for a,b in((i,1-fr),(i+1,fr)):
                k=(a>=0)&(a<m);X[t[k],off+a[k]]+=b[k]*w
        if d in first:
            st=mm(first[d]['t']);put(3*n,st,1);put(3*n+m,st,(ks.get(d,11000)-11000)/1000 if ks.get(d,0)>=1000 else 0)
        for st,w in parts(d,mode):put(3*n+2*m,st,w)
        R[d]=(X,x-f,f,x)
    return R,n,m,step
for q in('car','ppl'):
    print('\n====','주차' if q=='car' else '사람 수')
    for mode in('실제','미리 아는 크기'):
        R,n,m,step=build(q,mode);p=3*n+3*m;XX={d:v[0].T@v[0] for d,v in R.items()};XY={d:v[0].T@v[1] for d,v in R.items()};A0=sum(XX.values());b0=sum(XY.values());ridge=np.r_[np.full(3*n,.3),np.full(m,1.),np.full(m,8.),np.full(m,8.)]
        P0=np.diag(ridge)
        for o in(3*n,3*n+m,3*n+2*m):
            for i in range(o,o+m-2):v=np.zeros(p);v[i:i+3]=[1,-2,1];P0+=4*np.outer(v,v)
        def fit(drop,use):
            A=A0-sum(XX[d] for d in drop);b=b0-sum(XY[d] for d in drop);k=np.arange(3*n+(3 if use else 2)*m);w=np.zeros(p);w[k]=np.linalg.solve((A+P0)[np.ix_(k,k)],b[k]);return w
        if mode=='실제':
            A=A0;b=b0;w=np.linalg.solve(A+P0,b);c=w[3*n+2*m:];dB=w[3*n+m:3*n+2*m];T=(np.arange(m)-600//step)*step;j=c.argmax();print(f'작은 공연 1,000장마다 가장 많이 늘어나는 때: 시작 {T[j]:+d}분, {c[j]:.0f} · 시작 때 {c[600//step]:.0f} | 돔 1,000장 더 팔릴 때마다 최대 {dB.max():.0f}, 돔 11,000장 공연 몫 최대 {w[3*n:3*n+m].max():.0f}');print('날 수',len(R),'돔',sum(d in first for d in R),'작은 공연만',sum(d in sm and d not in first for d in R))
        z=np.arange(n)*step>=420;grp={}
        for d in R:
            k=('D',first[d]['seq']) if d in first else ('S',sm[d][0]['seq']) if d in sm else None
            if k:grp.setdefault(k,[]).append(d)
        e={}
        for k,ds in grp.items():
            same=[d for d in R if (d in first and k[0]=='D' and first[d]['seq']==k[1]) or any(s['seq']==k[1] for s in sm.get(d,[]))]
            w=[fit(same,0),fit(same,1)]
            for d in ds:
                X,y,f,x=R[d];r=dict(zip(('빼고','넣고'),(X@u for u in w)));pv=yd(d) if k[0]=='D' and yd(d) in R and yd(d) in first and first[yd(d)]['seq']==k[1] else None
                if pv:
                    Y,yy=R[pv][0],R[pv][1];s0,s1=mm(first[pv]['t']),mm(first[d]['t']);g=np.arange(n)*step
                    for nm,u in zip(('빼고','넣고'),w):r['어제+'+nm]=X@u+.5*np.interp(g-s1,g-s0,yy-Y@u,left=0,right=0)
                e[d]={a:np.abs(np.maximum(0,v+f)-x)[z] for a,v in r.items()};e[d]['x']=x[z]
        ot=lambda d:sum(w for _,w in parts(d,'실제'))*1000
        def show(nm,ds,a,b):
            if len(ds)<5:return
            u=np.array([e[d][a].mean() for d in ds]);v=np.array([e[d][b].mean() for d in ds]);mp=lambda a:np.mean([(e[d][a]/e[d]['x']).mean() for d in ds])*100
            print(f'  [{mode}] {nm} {len(ds)}일: 빼고 {u.mean():.0f} ({mp(a):.1f}%) → 넣고 {v.mean():.0f} ({mp(b):.1f}%) 나아진 날 {(v<u).sum()}/{len(ds)} p={wilcoxon(u,v).pvalue:.2g}')
        DD=[d for d in e if d in first];show('돔 공연 날 전체',DD,'빼고','넣고');show(' 그중 작은 공연도 있는 날',[d for d in DD if d in sm],'빼고','넣고');show(' 그중 작은 공연 3,000장 넘는 날',[d for d in DD if ot(d)>=3000],'빼고','넣고');show(' 돔 둘째 날부터(어제 기록 섞음)',[d for d in DD if '어제+넣고' in e[d]],'어제+빼고','어제+넣고')
        show('작은 공연만 있는 날',[d for d in e if d not in first],'빼고','넣고')
        if mode=='실제':
            r=[(ot(d),e[d]['빼고'].mean()) for d in DD];print('  돔 공연 날 오차와 작은 공연 판매의 순위상관 %.2f (p=%.2g)'%spearmanr(*zip(*r)))
        sys.stdout.flush()
# 사이트에 쓰는 표: 모든 날로 배운 작은 공연 몫. 시작 시각 앞뒤 12시간, 20분 간격. 사람 수는 1시간 평균이라 그 시간의 가운데(30분)에 둬요
out={}
for q in('car','ppl'):
    R,n,m,step=build(q,'실제');p=3*n+3*m;P0=np.diag(np.r_[np.full(3*n,.3),np.full(m,1.),np.full(m,8.),np.full(m,8.)])
    for o in(3*n,3*n+m,3*n+2*m):
        for i in range(o,o+m-2):v=np.zeros(p);v[i:i+3]=[1,-2,1];P0+=4*np.outer(v,v)
    w=np.linalg.solve(sum(v[0].T@v[0] for v in R.values())+P0,sum(v[0].T@v[1] for v in R.values()));t=(np.arange(m)-600//step)*step+(30 if q=='ppl' else 0)
    out[q]=[round(float(v),1) for v in np.interp(np.arange(-36,37)*20,t,np.maximum(0,np.round(w[3*n+2*m:],1)),left=0,right=0)]
json.dump(out,open('small_curve.json','w'))

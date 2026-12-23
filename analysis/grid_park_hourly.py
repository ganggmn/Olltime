"""250m 격자 생활인구(250_LOCAL_RESD_YYYYMM.zip)에서 올림픽공원(서울시 장소 127) 시간대별 인원을 뽑아요.
칸 비율은 data/checks/poi127_overlap.json. 2025년 10월을 다시 뽑아 park_population_2025_hourly_poi127_full.csv와 0.05명 안에서 같음을 확인했어요.
사용: python3 -I grid_park_hourly.py <data 폴더> <결과.json> 202604 202605 ...   (결과: {YYYYMMDD: [24시간 인원, 가린 칸 수]}. 저장소에 올리지 않아요)"""
import json,re,sys,zipfile
from multiprocessing import Pool
D=sys.argv[1];C={k.encode():v for k,v in json.load(open(f'{D}/checks/poi127_overlap.json'))['frac'].items()}
def one(a):
    zf,n=a;h=[0.]*24;m=0
    for l in zipfile.ZipFile(zf).read(n).split(b'\n'):
        f=l.split(b',',5)
        if len(f)<6:continue
        c=f[3].strip(b'" ')[-8:]
        if c in C:
            v=f[4].strip(b'" ')
            if v==b'*':m+=1
            else:h[int(f[1].strip(b'" '))]+=float(v)*C[c]
    return re.search(r'(\d{8})\.csv',n).group(1),[round(x,1) for x in h]+[m]
if __name__=='__main__':
    J=[(f'{D}/livingpop/250_LOCAL_RESD_{ym}.zip',i.filename) for ym in sys.argv[3:] for i in zipfile.ZipFile(f'{D}/livingpop/250_LOCAL_RESD_{ym}.zip').infolist() if i.filename.endswith('.csv')]
    with Pool() as p:out=dict(p.imap_unordered(one,J))
    json.dump(out,open(sys.argv[2],'w'));print(len(out),'일')

"""주차장 혼잡도 정보(한국체육산업개발, 공공데이터포털 15164156)에서 '만차' 등록을 요일 × 시각으로 세어 fullpark.json을 만들어요.
원자료는 저장소에 올리지 않아요(data/). 받은 CSV는 cp949예요.
사용법: python3 analysis/fullpark.py "data/한국체육산업개발주식회사_주차장 혼잡도 정보_20260812.csv"
"""
import csv, collections, datetime, io, json, re, sys, pathlib

src = pathlib.Path(sys.argv[1])
raw = src.read_bytes()
try:
    text = raw.decode('utf-8-sig')
except UnicodeDecodeError:
    text = raw.decode('cp949')
rows = list(csv.DictReader(io.StringIO(text)))
full = [r for r in rows if r['혼잡도'] == '만차']
grid = [[0] * 24 for _ in range(7)]  # 0 = 월요일
for r in full:
    d = datetime.date.fromisoformat(r['등록일'])
    grid[d.weekday()][int(r['등록시간'][:2])] += 1
# 등록시간의 분·초는 원자료 699건 모두 등록일의 월·일과 같게 적혀 있어(예: 2026-08-12 → 17:08:12) '시'만 믿을 수 있어요. 그래서 시 단위로만 세요.
# 한 시각대(막대)의 만차가 모두 같은 날짜·시각 하나로 등록됐으면(3건 이상) 원자료 그대로 세고, 화면에 그 사실을 한 문장으로 적어요
byh = collections.defaultdict(list)
for r in full:
    byh[int(r['등록시간'][:2])].append((r['등록일'], r['등록시간']))
batch = [{'hour': h, 'date': v[0][0], 'time': v[0][1], 'n': len(v)} for h, v in sorted(byh.items()) if len(v) >= 3 and len(set(v)) == 1]
m = re.search(r'_(\d{8})', src.name)
out = {
    'source': '한국체육산업개발 「주차장 혼잡도 정보」',
    'portal': 'https://www.data.go.kr/data/15164156/fileData.do',
    'file': m.group(1) if m else None,
    'from': min(r['등록일'] for r in rows), 'to': max(r['등록일'] for r in rows),
    'total': len(rows),
    'levels': dict(collections.Counter(r['혼잡도'] for r in rows)),
    'full': len(full),
    'fullDays': len({r['등록일'] for r in full}),
    'grid': grid,
    'batch': batch,
}
pathlib.Path(__file__).resolve().parent.parent.joinpath('fullpark.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
print(out['total'], out['levels'], out['full'], out['fullDays'])

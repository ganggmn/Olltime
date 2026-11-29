"""'전날 곡선 섞기'(H) 11/28·29 채점 묶음. 방법은 carry_shape_prereg.json(2740ed4)과 carry_shape_live.py score 그대로이고,
이 파일은 두 날의 결과와 '두 날 합'(Σ|오차| ÷ Σ실제를 두 날 칸을 모두 모아 계산)을 한 JSON으로 남기기만 해요.
사용: 맥 data 폴더에서  python3 ../analysis/carry_shape_score_20261128_29.py  → ../analysis/carry_shape_score_20261128_29.json"""
import os, sys, json, runpy, hashlib, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
L = runpy.run_path(os.path.join(HERE, 'carry_shape_live.py'), run_name='x')
RT, curve, dawn_of, score, NB, PRE = L['RT'], L['curve'], L['dawn_of'], L['score'], L['NB'], L['PRE']
MIN10 = np.arange(NB) * 10
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
FZ = 'checks/tenmin_forecasts_20261126.json'; F = json.load(open(FZ))
HASH = {'carry_shape_live_20261128.json': '645a1b20431d2f7424aa60cf63a6ae4664b267da14cdb91047bc03342d229848',
        'carry_shape_live_20261129.json': '3fa604cf565fd43e814754f277e9f24e49cb184bccd2eb5315f304af6f99e155'}
for f, h in HASH.items(): assert sha('checks/' + f) == h, f + ' 해시가 커밋본과 다름'
out = dict(written_at=None, prereg='carry_shape_prereg.json (2740ed4)', frozen=FZ, frozen_sha256=sha(FZ),
           h_files=HASH, script_sha256={'carry_shape_live.py': sha(os.path.join(HERE, 'carry_shape_live.py'))}, days={}, pooled={})
acc = {}
for d in PRE['days']:
    H = json.load(open('checks/carry_shape_live_%s.json' % d.replace('-', ''))); v = F['days'][d]
    M = {k: np.array(m, float) for k, m in v['models'].items()}; M.update({k: np.array(m, float) for k, m in H['models'].items()})
    tr = curve(RT, d); m = (MIN10 >= 420) & ~np.isnan(tr)
    day = dict(bins_scored=int(m.sum()), bins_possible=int((MIN10 >= 420).sum()), by_base={})
    for lab, base in (('고정한 새벽 값', v['anchor']), ('그날 새벽 값', dawn_of(RT, d) or v['anchor'])):
        res = score(RT, d, base, M, v['beta']); day['by_base'][lab] = dict(base=round(float(base)), models=res)
        for name, inc in M.items():  # 두 날 합: score와 같은 식으로 Σ|오차|와 Σ실제를 모음
            p = base + inc; p2 = p.copy()
            for k in range(12, NB): p2[k] = p[k] + v['beta'] * ((tr[k - 12] if not np.isnan(tr[k - 12]) else p[k - 12]) - p[k - 12])
            for hz, q in (('내일', p), ('2시간 앞', p2)):
                a = acc.setdefault((lab, name, hz), [0.0, 0.0]); a[0] += float(np.abs(q[m] - tr[m]).sum()); a[1] += float(tr[m].sum())
    out['days'][d] = day
for (lab, name, hz), (e, t) in acc.items(): out['pooled'].setdefault(lab, {}).setdefault(name, {})[hz] = round(100 * (1 - e / t), 1)
C, H50, H75 = 'C 매끈', 'H50 전날 곡선 50%', 'H75 전날 곡선 75%'
g = lambda d, n, hz: out['days'][d]['by_base']['고정한 새벽 값']['models'][n][hz]['acc']
out['primary'] = {d: dict(H50=g(d, H50, '2시간 앞'), C=g(d, C, '2시간 앞'), diff=round(g(d, H50, '2시간 앞') - g(d, C, '2시간 앞'), 1)) for d in PRE['days']}
out['secondary_dawn'] = {d: dict(H75=g(d, H75, '내일'), C=g(d, C, '내일'), diff=round(g(d, H75, '내일') - g(d, C, '내일'), 1)) for d in PRE['days']}
out['h_better_days'] = dict(primary=int(sum(v['diff'] > 0 for v in out['primary'].values())), secondary=int(sum(v['diff'] > 0 for v in out['secondary_dawn'].values())), of=len(PRE['days']))
import pandas as pd; out['written_at'] = pd.Timestamp.now(tz='Asia/Seoul').isoformat(timespec='minutes')
p = os.path.join(HERE, 'carry_shape_score_20261128_29.json'); json.dump(out, open(p, 'w'), ensure_ascii=False, indent=1, default=float)
print(json.dumps(dict(primary=out['primary'], secondary_dawn=out['secondary_dawn'], h_better_days=out['h_better_days'],
                      pooled_fixed={n: out['pooled']['고정한 새벽 값'][n] for n in (H50, H75, C)},
                      bins={d: out['days'][d]['bins_scored'] for d in PRE['days']}), ensure_ascii=False, indent=1))

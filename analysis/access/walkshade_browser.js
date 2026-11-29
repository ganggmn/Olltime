// 산책 코스 그늘 계산 (2026-11-30) — 브라우저에서 실행
// 왜 브라우저: 작업 환경에서는 AWS S3에 닿지 않아서, 나무 높이 지도 파일(약 202MB)을 받지 않고
//   S3 주소(https://dataforgood-fb-data.s3.amazonaws.com/ 아무 페이지)를 연 탭의 콘솔에서 필요한 부분만 읽어요.
// 자료: Meta·WRI High Resolution Canopy Height Maps v2 (CC BY 4.0)
//   s3://dataforgood-fb-data/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1321103201.tif
//   EPSG:3857, 칸 1.1943m(땅 위 약 0.95m), 값 = 나무 높이(m, 0~255 정수)
// 입력: window.__D = walkcourse.py --samples 결과(JSON)
//   courses[].x,y = 첫 점 칸 번호(CHMWIN 왼쪽 위 기준), e = 2m마다 다음 점까지 칸 차이 한 글자((dx+3)*7+(dy+3)+48)
//   sun = [[시, 방위각(북 0°·동 90°), 고도각], ...] (2026-07-15, 올림픽공원)
// 계산: 점마다
//   나무 아래 = 그 칸 나무 높이 3m 이상
//   그늘(시각별) = 나무 아래이거나, 해 쪽으로 1칸씩 60칸(약 57m)까지 가며 나무 높이 > 1.2m + 거리×tan(고도) 인 칸이 있으면
//   (사람 어깨 높이 1.2m에 해가 가리는지. 건물 그림자는 넣지 않았어요)
// 출력: 코스별 나무 아래 비율(%)과 시각별 그늘 비율(%) → analysis/access/walkshade.json
const G = await import('https://cdn.jsdelivr.net/npm/geotiff@2.1.3/+esm');
const tif = await G.fromUrl('/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1321103201.tif');
const im = await tif.getImage(0);
const D = window.__D, W0 = D.win, Wd = W0[2] - W0[0], Hd = W0[3] - W0[1];
const A = (await im.readRasters({ window: W0, samples: [0] }))[0];
const h = (x, y) => { x = Math.round(x); y = Math.round(y); return (x < 0 || y < 0 || x >= Wd || y >= Hd) ? 0 : A[y * Wd + x]; };
const EYE = 1.2, mpp = D.m_per_px;
JSON.stringify(D.courses.map(c => {
  let x = c.x, y = c.y; const P = [[x, y]];
  for (const ch of c.e) { const v = ch.charCodeAt(0) - 48; x += Math.floor(v / 7) - 3; y += v % 7 - 3; P.push([x, y]); }
  let cov = 0; const sh = D.sun.map(() => 0);
  for (const [px, py] of P) {
    const over = h(px, py) >= 3; if (over) cov++;
    D.sun.forEach(([hr, az, el], k) => {
      if (over) { sh[k]++; return; }
      const sa = Math.sin(az * Math.PI / 180), ca = Math.cos(az * Math.PI / 180), te = Math.tan(el * Math.PI / 180);
      for (let s = 1; s <= 60; s++) if (h(px + s * sa, py - s * ca) > EYE + s * mpp * te) { sh[k]++; return; }
    });
  }
  return { n: c.n, m: c.m, cover: +(cov / P.length * 100).toFixed(1), sun: D.sun.map(([hr], k) => [hr, +(sh[k] / P.length * 100).toFixed(1)]) };
}));

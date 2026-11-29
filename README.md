# 올타임

올림픽공원이 지금 얼마나 혼잡한지, 공연 날에는 언제 가고 언제 나오면 덜 혼잡한지 알려 주는 웹 서비스예요. 운영자에게는 공연 날 10분 단위 시간표, 만차·출차 알림, 인력 배치가 필요한 곳을 보여 줘요.

- 사이트: https://olltime.vercel.app
- 미리보기(`design-copy-polish` 브랜치): https://olltime-git-design-copy-polish-sk8292s-projects.vercel.app

한국체육산업개발(주) 「2026년도 공공데이터 활용 경진대회」 출품작이에요. 올림픽공원 공식 서비스가 아니에요.

## 이 문서와 기획서

| 문서 | 읽는 사람 | 담는 것 |
|---|---|---|
| 기획서 | 심사위원, 기관 담당자 | 왜 만들었는지, 무엇을 하는지, 얼마나 맞는지, 기대효과, 2028년까지 운영 계획 |
| 이 README | 소스를 받아 돌리고 고치고 넘겨받을 사람 | 구조, 파일, 자료를 받는 곳, 실행 방법, 검증을 다시 해 보는 방법, 넘겨받을 때 할 일 |

숫자의 근거는 사이트 「운영·검증 → 검증 기록」(21건)에 있고, 어느 스크립트가 어느 숫자를 냈는지는 `analysis/README.md`에 있어요. 이 README에는 결과 숫자를 옮겨 적지 않아요. 결과가 바뀌어도 한곳만 고치면 되게 하려는 거예요.

## 한눈에 보는 구조

```
[자료 받기]  GitHub Actions가 5분마다 /api/collect 호출
     │        (서울시 실시간 인구, 공원 주차 대수, 지하철·버스)
     ▼
[저장]       Supabase 표(samples 등)에 5분마다 한 줄
     │        그때 사이트가 낸 예상은 forecast_log에 (고치기·지우기 막힘)
     ▼
[계산]       model.js · ops_model.js · sim_engine.js
     │        화면과 서버가 같은 파일을 써서 숫자가 어긋나지 않아요
     ▼
[화면]       Vercel이 정적 화면과 서버 함수(api/)를 함께 배포
```

서울시 자료를 못 받으면 한국체육산업개발(주) 자료(주차 대수, 공연 일정)만으로 안내하는 대체 모드로 바뀌어요. 이때는 사람 수를 내지 않아요.

## 화면과 파일

| 화면 | 주소 | 파일 |
|---|---|---|
| 첫 화면(지금 · 방문 계획 · 분실물) | `/` | `index.html` (`src/`의 조각을 합쳐 만듦) |
| 운영·검증 | `/hub` | `hub.html`. 아래 탭을 틀(iframe)로 불러와요 |
| ├ 공연 날 시간표·알림 | `/hub#ops` | `ops.html` |
| ├ 오늘 추이 | `/hub#trend` | `trend.html` |
| ├ 구간 혼잡도 | `/hub#sections` | `sections.html` |
| ├ 예측 정확도 · 사용한 데이터 | `/hub` 안 | `hub.html` |
| ├ 검증 기록 | `/hub#verify` | `verify.html` |
| └ 시뮬레이션 | `/hub#simulate` | `simulate.html` |
| 지난 공연 다시 돌려 보기 | `/sim` | `sim.html` |
| 보행로 5m 칸, KSPO DOME과 이어진 길(검증용) | `/walkgrid`, `/walkdome` | `walkgrid.html`, `walkdome.html` |
| 보행 구간 인원 추정(시안) | `/walkflow` | `walkflow.html` (`analysis/walkgrid/walkflow_page.py`가 만듦) |
| 근처 주차장(시안) | `/nearpark` | `nearpark.html` |
| 개인정보 처리방침, 이용약관 | `/privacy`, `/terms` | `privacy.html`, `terms.html` |

`/ops`, `/trend`, `/sections`, `/verify`, `/simulate`를 바로 열면 운영·검증의 해당 탭으로 옮겨 가요.

## 계산 파일

| 파일 | 하는 일 |
|---|---|
| `model.js` | 예측, 알림(만차·출차 시작·급변), 자동 채점, 보행 밀도. 화면·서버·자동 점검이 같이 써요 |
| `gp.js` | 2025년 문별 주차 대수 모양 |
| `ops_model.js` | 공연 날 10분 시간표와 인력 배치 계산. 운영자 화면과 시뮬레이션이 같이 써요 |
| `sim_engine.js` | 시뮬레이션(하루를 다시 돌려 그 시각 화면 값·알림을 재현) |
| `src/app.js` | 첫 화면 동작 |

## 서버 함수 (`api/`)

Vercel 무료 요금제는 서버 함수를 12개까지 둘 수 있어요. 이름이 `_`로 시작하는 파일은 함수가 아니라 함수들이 같이 쓰는 조각이에요.

| 함수 | 하는 일 |
|---|---|
| `now` | 서울시 실시간 도시데이터(올림픽공원 인구·예보·날씨) |
| `parking` | 동2·남2·북2문 주차장 지금 대수, 대체 모드, 근처 주차장 |
| `collect` | 5분 수집: 인구·주차·지하철을 저장하고 그때의 예상을 `forecast_log`에 남김 |
| `trend` | 그날 쌓인 5분 기록 |
| `score` | 쌓인 기록으로 2시간 전 예상을 다시 채점, 날짜별 알림 기록 |
| `acc` | 서울시 혼잡 예보 적중률(최근 7일) |
| `areas` | 공원 둘레(잠실 관광특구) 사람 수 범위 |
| `shows` | 올림픽공원 누리집 공연 일정(한 시간마다), 공연정보 API 대조 |
| `kopis` | KOPIS 공연장별 판매수 |
| `subway`, `trains`, `buses` | 다음 열차와 승강기 가동 현황, 세 역 열차 기록, 공원 둘레 버스 |

## 저장소 표 (Supabase)

| 표 | 담는 것 |
|---|---|
| `samples` | 5분마다 공원 인구 범위, 주차 대수, 서울시 예보 |
| `area_samples`, `subway_samples`, `train_samples`, `bus_samples` | 공원 둘레 인구, 지하철·열차·버스 기록 |
| `collect_log` | 수집 성공·실패와 실패 이유 |
| `forecast_log` | 5분마다 사이트가 낸 예상과 알림. 고치기·지우기·비우기를 막고 줄마다 앞 줄 지문(sha256)을 이어 붙임. 정의는 `analysis/forecast_log.sql` |

## 자동 작업 (`.github/workflows/`)

| 파일 | 하는 일 |
|---|---|
| `collect.yml` | 5분 수집. `main`에서만 돌아요 |
| `test.yml` | 자동 점검(`npm test`) |
| `fetch-shows.yml`, `fetch-kopis.yml` | 지난 공연 일정, KOPIS 판매수 받기 |
| `fetch-transit.yml`, `fetch-newdata.yml` | 2025년 버스·따릉이, 생활이동·단기외국인·교통량 받기 |
| `probe-data.yml` | 새 공공데이터 응답 모양 확인 |

## 실행하고 고치기

1. Node 20 이상이 필요해요. 설치할 패키지는 없어요.
2. `npm test`로 자동 점검을 돌려요. 화면끼리 숫자가 어긋나지 않는지, 계산이 기대대로 도는지 봐요.
3. 첫 화면은 `src/`(`head.html`, `body.html`, `app.js`)를 고친 뒤 `python3 src/assemble.py`를 돌리면 `index.html`이 다시 만들어져요. `src/`는 배포에서 빠져요.
4. 서버 함수까지 내 컴퓨터에서 돌리려면 아래 환경변수를 넣고 `npx vercel dev`를 써요.
5. 작업은 `design-copy-polish`(미리보기)에서 하고, 확인한 것만 `main`(실제 사이트)에 합쳐요.

## 환경변수

값은 저장소에 없어요. Vercel 프로젝트 Settings → Environment Variables에 이름만 아래와 같이 넣고 **Sensitive**를 켜요. 넣은 뒤 다시 배포해야 적용돼요.

| 이름 | 받는 곳 | 쓰는 함수 |
|---|---|---|
| `SEOUL_KEY` | 서울 열린데이터광장 | `now`, `collect`, 승강기 가동현황, 근처 시영주차장 |
| `SEOUL_SUBWAY_KEY` | 서울 열린데이터광장(지하철 실시간) | `subway`, `trains`, `collect` |
| `DATA_GO_KR_KEY` | 공공데이터포털 | `buses`, 빠른하차정보(교통약자 모드) |
| `KOPIS_KEY` | 공연예술통합전산망 | `kopis` |
| `KCISA_KEY_PERF` | 문화공공데이터광장(공연정보) | `shows` |
| `KAKAO_REST_KEY` | 카카오 개발자 | 도보 경로 |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Supabase 프로젝트 | 저장·조회 |
| `COLLECT_TOKEN` (선택) | 직접 정함 | 정하면 수집 주소를 토큰이 맞을 때만 받아요 |

`COLLECT_TOKEN`을 정했다면 GitHub 저장소 Settings → Secrets and variables → Actions에도 같은 값을 넣어요. 배포 주소가 바뀌면 같은 곳 Variables에 `SITE_URL`을 넣어요.

## 검증을 다시 해 보기

- 검증 기록 번호와 스크립트의 짝은 `analysis/README.md`에 있어요. 기록마다 「재현」 칸에 돌릴 명령이 적혀 있어요.
- 공연 전에 고정한 예측은 `src/forecasts/`(주차 예보)와 `analysis/tenmin_forecasts_*.json`(10분 인원)에 있어요. 고정한 뒤에는 고치지 않고, 바로잡을 일이 생기면 덧붙이는 기록으로 남겨요.
- 실시간 채점은 `/api/score`와 `analysis/live_score.mjs`가 같은 식(`model.js`)을 써요.
- 생활인구·체류인구 같은 원자료는 다시 배포하지 않아서 저장소에 없어요. 서울 열린데이터광장에서 같은 이름으로 받아 `data/`에 두면 돌아가요.

## 넘겨받을 때 할 일

수상하면 원천 소스를 넘기고 2028년까지 운영에 협조해요. 지금은 개인 계정에 묶여 있어서 아래 순서로 옮겨요.

1. **인증키 다시 받기**: 위 「환경변수」 표의 받는 곳에서 기관 명의로 키를 받아요. 개인 키는 옮긴 뒤 폐기해요.
2. **저장소(Supabase)**: 새 프로젝트를 만들고 `analysis/forecast_log.sql`을 SQL 편집기에서 한 번 돌려요. 나머지 표는 수집 함수가 쓰는 열 이름(`api/collect.js`)대로 만들어요.
3. **배포(Vercel)**: 저장소를 연결하고 환경변수를 넣은 뒤 배포해요.
4. **수집**: GitHub Actions의 `collect.yml`이 새 주소를 부르는지(`SITE_URL`), 토큰이 맞는지 확인해요.
5. **확인**: `/api/now`, `/api/parking`이 값을 돌려주는지, 운영·검증 「공연 날 시간표·알림」에 알림이 뜨는지, `npm test`가 통과하는지 봐요.

무료 요금제 한도도 알고 있어야 해요.

| 항목 | 한도 | 대응 |
|---|---|---|
| Vercel 무료 요금제 | 개인·비상업 용도, 서버 함수 12개, 하루 배포 횟수 제한 | 기관과 함께 운영하면 유료 전환 검토. 배포가 막히면 하루 뒤 다시 배포 |
| Supabase 무료 요금제 | 저장 용량 500MB | 가까워지면 오래된 5분 기록을 1시간 단위로 묶어 보관, 그래도 넘으면 유료 전환 검토 |

## 지키는 것

- 인증키는 코드·저장소·대화에 적지 않아요. `.env`와 Vercel 환경변수에만 둬요. `.env`와 `data/`는 저장소에 올리지 않아요.
- 생활인구·체류인구 원자료는 다시 배포하지 않아요.
- 예측은 공식 발표와 구분해 「예상」으로 표시해요.
- 주차 기록에 배수를 곱해 사람 수를 세지 않아요. 주차 기록은 차와 시각을 보는 데만 써요.
- 이상 징후 기준과 인력 배치 기준은 운영자가 정해요. 올타임은 계산과 근거만 보여 줘요.
- 카카오 도보 경로는 화면을 열 때만 불러오고 저장하지 않아요.
- 위성 사진은 확인에만 쓰고 공개 화면에는 넣지 않아요.

## 출처

- 한국체육산업개발(주) 공공데이터
- 서울특별시 공공데이터, 서울특별시·KT 서울시 통신데이터(생활인구·체류인구·생활이동)
- 서울교통공사, 기상청, 공공데이터포털
- 공연예술통합전산망(KOPIS), 문화공공데이터광장(한국문화정보원)
- 카카오맵
- © OpenStreetMap 기여자(ODbL)

전체 목록은 사이트 「운영·검증 → 사용한 데이터」에 있어요.

---
name: 올타임
description: 올림픽공원 방문 시간 안내 — 숫자와 출처가 주인공인 무채색 화면
colors:
  bg: "#FAFAFA"
  surface: "#FFFFFF"
  surface-2: "#F4F4F5"
  ink: "#0A0A0A"
  ink-2: "#6B6B74"
  ink-3: "#A1A1AA"
  line: "#D4D4D8"
  line-weak: "#E5E5E5"
  ok: "#15803D"
  warn: "#8F6300"
  warn-fill: "#FFD64D"
  bad: "#B91C1C"
  bad-fill: "#E76767"
  subway-5: "#8F62A3"
  subway-8: "#E6186C"
  subway-9: "#BDB092"
typography:
  display:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  headline-sm:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.35
  brand:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.75
  title-sm:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.4
  label-lg:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  axis:
    fontFamily: "Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "2px"
  md: "8px"
  lg: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "36px"
  page-mobile: "20px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  tab-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.md}"
    height: "44px"
  tab:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.md}"
    height: "44px"
  box:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
---

# Design System: 올타임

## Overview

**Creative North Star: 탭마다 달라요(미정)**

화면 전체를 하나로 부르는 이름은 정하지 않았어요. 지금·방문 계획·운영·검증처럼 탭마다 성격이 달라서, 작업할 부분이 정해지면 그 부분에 맞춰 정해요.

공통 바탕은 무채색이에요. 숫자·출처·단위가 화면의 주인공이고, 구분은 가는 선과 여백으로 해요. 색은 상태(여유·보통·약간 혼잡·혼잡·만차)와 지하철 노선에만 써요. 설명 문장 대신 수치·출처·단위로 말하고, 처음 보는 사람도 아는 표준어를 써요. 데스크톱 화면부터 설계해요.

**Key Characteristics:**
- 무채색 바탕 + 상태색·노선색만
- Pretendard 보통(400)·굵게(600) 두 가지
- 가는 선(1px)으로 나누고 그림자는 지도 위 떠 있는 표시에만
- 칩·카드 그림자·이모지·꾸밈용 강조색 없음
- 시키지 않은 문구는 넣지 않음

## Colors

무채색 다섯 단계와 상태색 세 가지, 지하철 노선색 세 가지가 전부예요.

### Neutral
- **바탕** (#FAFAFA): 페이지 바탕, 머리띠 바탕.
- **면** (#FFFFFF): 상자·패널·지도 위 표시 바탕.
- **옅은 면** (#F4F4F5): 마우스를 올린 버튼·탭, 선택 안 된 줄의 옅은 강조.
- **먹** (#0A0A0A): 본문 글자, 주요 버튼·선택된 탭 바탕, 초점 테두리.
- **보조 글자** (#6B6B74): 보조 문장, 출처, 단위, 표 머리.
- **흐린 글자** (#A1A1AA): 비활성, 보조 테두리.
- **선** (#D4D4D8): 머리띠 아래, 상자 테두리, 구역을 나누는 선.
- **약한 선** (#E5E5E5): 표·목록의 줄 사이 선.

### 상태색 (색만으로 전하지 않고 단계 이름을 같이 적어요)
- **여유** (#15803D 초록 글자)
- **약간 혼잡** (#8F6300 글자 / #FFD64D 채움)
- **혼잡·만차** (#B91C1C 글자 / #E76767 채움)

### 지하철 노선색
- **5호선** (#8F62A3), **8호선** (#E6186C), **9호선** (#BDB092): 노선 표시에만.

### Named Rules
**색은 상태에만 규칙.** 꾸밈용 강조색을 쓰지 않아요. 색이 보이면 그건 상태나 노선이에요.

## Typography

**글꼴:** Pretendard(400·600 부분 글꼴, 자체 제공), 대체 -apple-system, Apple SD Gothic Neo, Malgun Gothic

**성격:** 한 글꼴로 제목·본문·숫자를 모두 처리해요. 숫자는 표에서 자릿수가 맞게 tabular-nums.

### Hierarchy
- **Display** (600, 40px, 1.2, -0.02em): 첫 화면의 큰 상태 값.
- **Headline** (600, 28px, 1.35, -0.02em): 페이지·구역 제목(폰 22px).
- **Stat** (600, 24px, 1.3): 운영·검증 근거 목록의 숫자, 시뮬레이션 시각.
- **Headline-sm** (600, 22px): 허브 탭 안에 끼운 화면의 제목, 폰 제목.
- **Brand** (600, 20px): 머리띠의 '올타임'.
- **Title** (600, 16–18px): 작은 구역 제목, 목록의 항목 이름.
- **Body** (400, 16px, 1.75): 본문. 문장은 짧게, 줄 길이는 680px 안쪽.
- **Title-sm** (600, 17px): 끼운 화면 안의 구역 제목.
- **Label** (400, 14–15px): 표·목록의 보조 값, 탭 글자.
- **Axis** (400, 12px): 그래프 눈금.
- **Caption** (400, 13px, 1.5): 출처, 단위, 갱신 시각.

## Layout

- 페이지 폭: min(1,600px, max(1,320px, 화면의 75%)). 노트북 1,320px, 32인치 1,600px.
- 바깥 여백: 데스크톱 36px, 폰(≤760px) 20px.
- 간격은 4의 배수(4·8·12·16·24·28·32·36·48). 묶인 것은 좁게, 구역 사이는 넓게.
- 머리띠: 위에 붙음, 높이 64px(폰 56px), 아래 1px 선.
- 목록·표: 줄마다 약한 선으로 나누고, 상자에 넣지 않아요. 넓은 화면에서는 이름·숫자·근거·링크를 한 줄에, 좁은 화면에서는 이름·숫자 한 줄 + 근거 아래.
- 끼워 넣은 화면(?embed=1)은 바깥 머리띠 없이 허브 탭 안에 들어가요.

## Elevation & Depth

평평해요. 깊이는 선과 면 색(바탕 #FAFAFA ↔ 면 #FFFFFF)으로 나눠요.

### Shadow Vocabulary
- **지도 위 표시** (`box-shadow: 0 4px 14px rgba(10,10,10,.12)`): 지도 위에 떠 있는 이름표·도보 시간 표시에만.
- **선택 테두리** (`box-shadow: 0 0 0 1px var(--ink)` 등 그림자 없는 링): 선택·초점 표시.

### Named Rules
**그림자는 지도 위에만 규칙.** 카드·상자·버튼에 그림자를 주지 않아요.

## Shapes

- 버튼·탭·작은 칸 8px, 큰 상자 12px, 지도 위 둥근 표시(도보 N분 등) 999px, 아주 작은 표시 2px.
- 테두리는 1px. 선택은 먹색 테두리나 먹색 바탕으로.

## Components

### Buttons
- **모양:** 높이 44px, 둥근 8px, 좌우 24px(폰 18px), 16px 굵게.
- **주요:** 먹색 바탕 + 바탕색 글자. 마우스를 올리면 흰 바탕 + 먹색 글자, 누르면 살짝 작아짐(0.98).
- **보조:** 투명 바탕 + 1px 테두리, 또는 밑줄 링크.
- **초점:** 2px 먹색 테두리, 2px 띄움.

### Tabs
- 높이 44px 이상, 둥근 8px. 선택 = 먹색 바탕 + 굵게, 나머지 = 보조 글자, 마우스 올리면 옅은 면.

### Containers
- 큰 상자만 1px 선 + 흰 면 + 둥근 12px. 그 안의 묶음은 상자를 겹치지 않고 선과 여백으로.

### Lists & Tables
- 줄 사이 약한 선(#E5E5E5), 맨 위 선(#D4D4D8). 숫자 열은 tabular-nums. 근거 링크는 밑줄 숫자.

### Status
- 단계 이름 글자 + 상태색. 채움색은 막대·지도 칸에만.

## Do's and Don'ts

### Do:
- **Do** 숫자 옆에 출처·단위·기준 시각을 같이 적어요.
- **Do** 묶음은 가는 선과 여백으로 나눠요.
- **Do** 데스크톱 화면부터 만들고 폰은 줄 바꿈으로 맞춰요.
- **Do** 새 문구가 필요하면 시안으로 먼저 보여 주고 물어봐요.

### Don't:
- **Don't** 칩, 카드 그림자, 이모지, 꾸밈용 강조색을 쓰지 않아요.
- **Don't** 큰 숫자 카드를 같은 크기로 늘어놓는 틀을 기본으로 쓰지 않아요.
- **Don't** 제목 위에 작은 회색 머리말을 달지 않아요.
- **Don't** 상자 안에 상자를 겹치지 않아요.
- **Don't** 색만으로 상태를 전하지 않아요.
- **Don't** 손으로 적은 개수·현황(자동 점검 개수 등)처럼 계속 바뀌는 숫자를 화면에 박지 않아요.

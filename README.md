# 천명록 · 내 60갑자 수호 캐릭터 무료 뽑기

생년월일(양력·음력)과 태어난 시각만 넣으면, 태어난 날의 일주(日柱)로
60갑자 수호 캐릭터 엠블럼과 2027년(丁未) 한 줄을 무료로 보여주는 맛보기 페이지입니다.

- 계산: 절기·60갑자·음양력 변환을 모두 브라우저 안에서 처리 (서버 전송 없음)
- 문의: 네이버 스마트스토어 `천명록` (상품 13937044477) · 크몽 @비주얼랩24
- 결제 링크: `TEASER_CONFIG.ctaUrl` = https://smartstore.naver.com/cheonmyeongrok/products/13937044477 — 1·2·3인은 상품 안 '인원' 옵션(1인 5,000 / 2인 9,000 / 3인 12,000원)으로 고르므로 링크는 하나다. (2026-12-09 교체)
- 라이브: https://younggyun2609.github.io/cheonmyeong/ (저장소 `main` 루트, GitHub Pages)

## 파일 구성

- `index.html` — 페이지 본체. **이 폴더의 사본이 곧 라이브 원본**이다(`teaser/`에서 다시 빌드한 파일을 덮어쓰지 말 것 — 03 타고난 그릇·메달리온·폰트가 이 파일에만 들어 있다).
- `assets/zi_00.webp` ~ `zi_12.webp` — 12지지 + 여우, 금박 수묵화 메달리온(600×600, 20~31KB). 원본은 `work/saju-2027/art/final/zi_*.webp`이며 `build_art.py`가 만든다.

## 디자인 기준

- 동물 그림: `mini-apps/saju-2027/index.html`의 `ANIMAL_ART`와 같은 13종. 메달리온은 오행 색 기운 + 금 이중 테두리 + 눈금을 SVG로 겹치고, 그림은 `assets/`에서 불러온다(HTML 용량 150KB 유지).
- 폰트: Pretendard(jsDelivr `pretendardvariable-dynamic-subset.min.css`, variable) + Hahmlet·나눔명조(Google Fonts). 본문 `--sans`, 제목·숫자 `--serif`.
- 생년월일: `<input type="date">` 대신 년·월·일 네이티브 `<select>` 3개. iOS Safari·인앱 웹뷰에서 date 휠 피커가 년/월을 고르는 중에 닫혀 '일'을 고를 수 없던 문제 때문에 바꿨다(2026-12-08). 일 목록은 연·월에 맞춰 다시 만들고, 음력은 윤달까지 반영해 29/30일을 만든다.
- **성별(`#sex`, 남 | 여)**: `태어난 시각` 아래에 둔 `.seg.full` 두 칸 토글(2026-12-11). 두 버튼 사이 세로 실선은 위 년·월·일 셀렉트(`.dpart+.dpart`)와 같은 `1px rgba(230,199,125,.13)`. 기본값은 `남`(`form.sex = 'm'`). 무료 맛보기 계산(일주·타고난 그릇)은 성별과 무관해 남/여 결과가 같고, 이 값은 전체 리포트의 **10년 대운 순행·역행**을 가르는 값이다(`engine.js` `calcDaewoon(P, A, sex, …)`: 양간 년 남자·음간 년 여자가 순행). 페이지 안내 문구도 이렇게 적었다.
- 푸시 후 Pages 반영까지 1분 내외. HTML은 `cache-control: max-age=600`이라 이전 화면이 최대 10분 남을 수 있다.
- 하단 가격은 1·2·3인 선택 카드(`#packs` 안 `button.pk`, `role="radio"`)이고, 고른 인원에 따라 상단 머리글·CTA 버튼 문구·버튼 아래 안내(`#buyLabel`·`#fineNote`·`#packsHead`·`#packsCap`)가 `TIERS` 객체 값으로 바뀐다. 결제 링크(`TEASER_CONFIG.ctaUrl`)는 세 구성이 같으므로 인원별로 나누지 않았다.
- 카드 3개는 `.pk-list`(display:grid, `grid-template-rows:repeat(3,1fr)`, gap 6px) 안에 넣어 **높이를 항상 같게** 둔다. 설명이 1줄/2줄/3줄 어느 쪽이어도 행 높이가 가장 긴 카드에 맞춰지고, 짧은 카드는 `justify-content:center`로 내용이 세로 가운데에 온다(폰트·뷰포트 차이로 Safari에서 줄 수가 달라져도 카드 높이는 어긋나지 않음). 설명은 세 카드 모두 `요약(굵게) + <br> + 구성` 2줄 구조를 유지한다.

## 멍명록 맛보기 (`/meongmyeong/`)

- 자매 상품 **멍명록(犬命錄) · 강아지 사주**의 무료 맛보기. 라이브: https://younggyun2609.github.io/cheonmyeong/meongmyeong/
- 원본은 `work/meongmyeong/web/`(정적 HTML/CSS/JS, 서버 없음). 이 폴더는 그 사본이며, 수정은 원본에서 하고 `cp -r work/meongmyeong/web/. .../deploy/cheonmyeong/meongmyeong/` 로 다시 올린다.
- `art/*.png` 는 PDF 빌드용이라 웹 배포본에는 넣지 않는다(`.webp` 만 씀). `cp -r` 로 올린 뒤 `meongmyeong/art/*.png` 가 딸려 왔는지 확인하고 지운다.
- **성별 토글(`#dogGender`, 남아 | 여아)**: 두 버튼 사이 세로 실선을 `styles.css` `.seg.full button+button{border-left:1px solid rgba(230,199,125,.13)}` 로 넣어 위 년·월·일 셀렉트(`.dpart+.dpart`)와 같은 선으로 맞췄다(2026-12-11).
- 구매 버튼은 같은 스토어의 멍명록 상품 `13942288672`(구성 옵션에서 12장/20장 선택)으로 연결한다 — `meongmyeong/app.js` 의 `BUY`.
- **생일 = 입양일** 인 아이(보호소·유기견, 생일을 몰라 입양일을 생일 자리에 넣은 경우)는 `meong.js` 의 `dog.adoptSame` 으로 분기한다. 원국은 3기둥, 태그는 `三柱 · 인연일 = 생일`, 오행에 `+인연일` 을 더하지 않는다(2026-12-11).
- 가격은 **히어로 바로 아래 `#priceHero`** 섹션이 맡는다(하단 고정 바 `#priceBar` 는 2026-12-11에 제거). 1견 12장 5,000원 / 20장 9,000원 / 추가 +3,000원 카드와 스마트스토어 상품 `13942288672` 바로가기 버튼이 스타일(`.packs`/`.pk`/`.buy`)까지 천명록과 같다.
- 천명록 ↔ 멍명록 교차 배너는 서로의 라이브 주소를 가리킨다. 천명록 쪽은 본문 맨 아래 `.mcross`(`href="./meongmyeong/"`, `id="meongBanner"`)이다(2026-12-11).
- **첫 화면 하단 고정 가격표**(`#priceBar`, `.pricebar`)가 스크롤과 같이 남아 1견 12장 5,000원 / 보호자 궁합 합본 20장 9,000원과 스마트스토어 링크를 보여 준다. 결과를 열면 `body.has-result` 가 붙어 숨는다(결과 화면의 `.pricing` 과 중복 방지). `body` padding-bottom 96px 로 가림을 막는다.
- **보호자 입력은 애칭(호칭)·생년월일·시각만** 받는다(2026-12-11 실명 간 제거). `ownerName` 은 없고 `app.js collect()` 가 애칭을 `owner.name`·`owner.nick` 두 자리에 넣으며, 비면 엔진(`meong.js`)이 '보호자'로 받는다.
- **공유 미리보기** `og-preview.jpg`(1200×630, 92KB) — `work/meongmyeong/build/build_og.py` 가 만들고 `og:image`·`twitter:image` 가 이 파일을 가리킨다. 미리보기 문구를 바꿀 때도 이 스크립트를 고쳐 다시 굽는다.

## 오픈 기념 얼리버드 50% (~12/31) — 2026-12-11

- 두 상품 모두 **12/31 23:59까지 정가의 50%** 로 판매한다(스마트스토어 즉시할인과 같은 기간).
  - 천명록: 1인 `10,000 → 5,000` / 2인 `14,000 → 9,000` / 3인 `17,000 → 12,000`원
  - 멍명록: 1견 `10,000 → 5,000` / 보호자 궁합 합본 `14,000 → 9,000`원, 다견·가족 추가 `+3,000`원(옵션, 할인 없음)
- 정가는 스마트스토어·크몽·재능넷 등록가(`10,000 / 14,000 / 17,000`)와 같다. 크몽은 사주 카테고리 최소 1만원 규정 때문에 정가로만 등록한다.
- 표기: 두 페이지 모두 가격표 위에 `.eb` 배지(`~12/31 얼리버드 50%` + `12/31 23:59까지 · 이후 정가로 돌아갑니다`)를 두고, 각 카드에 `.pk-old`(취소선 정가) + `.pk-p`(할인가)를 함께 보여 준다. 멍명록 결과 화면 `#pricing` 은 `.pc-price` 안 `<s>` 취소선을 쓴다.
- 기간이 끝나면 `.eb` 배지·`.pk-old`·`<s>` 를 지우고 `TIERS` 문구(천명록 `#packsHead`/`#packsCap`)를 정가로 되돌린다.
- 멍명록 `app.js` 의 `ACCOUNT` 를 `@cheonmyeong.studio` 로 통일한 최신본을 배포 폴더에 동기화했다(이전 배포본은 `@meongmyeong.2027`).

### 2026-12-11 추가: 가격표 위치·구성 변경 (멍명록)

- 가격표 `#priceHero` 를 **히어로 바로 아래 → 무료 맛보기(입력·결과) 아래, `howto` 안내 위**로 내렸다. 첫 화면은 무료 체험만 보이고, 가격은 스크롤해야 나온다(사용자 요청 "무료를 위로, 가격표는 아래로").
- 결과 화면에는 자체 `#pricing` 이 있어 `#result:not([hidden])~#priceHero{display:none}` 으로 가격표 중복을 막는다.
- 3번째 카드를 **옵션(+3,000원) → 3단 정액**으로 바꿔 천명록과 사다리를 맞췄다: 1견 12장 `10,000 → 5,000` / 보호자 궁합 합본 20장 `14,000 → 9,000` / 다견·가족 합본 26~30장 `17,000 → 12,000`. 결과 화면 `#pricing` 도 같은 3장 카드로 교체.
- 스마트스토어 멍명록(13942288672) 옵션은 ‘구성’(12장 5,000 / 궁합합본 20장 9,000) + ‘추가 옵션’(다견 추가 +3,000 · 보호자·가족 추가 +3,000) 구조다. 그래서 3번째 카드(26~30장 12,000원)는 **궁합합본 + 다견·가족 추가**를 함께 고른 금액(9,000+3,000=12,000, 정가 14,000+3,000=17,000)이다. 페이지 안내 문구도 이 순서대로 적었다(2026-12-11).
- 크몽 멍명록(#908691) 프리미엄은 18,000원(합본 14,000 + 강아지 1마리 +4,000)으로 등록돼 있어, 위 3단(17,000원)과 다르다. 정가 라인을 맞추려면 크몽 프리미엄을 17,000원으로 조정한다.

## 냥명록(고양이) 토글 + `/nyangmyeong/` 직통 경로 — 2026-12-11

- **한 페이지, 두 모드.** `meongmyeong/` 상단의 `#petSwitch`(🐶 강아지 | 🐱 고양이)를 누르면 이름표·문장·가격표가 통째로 바뀐다. 계산은 `meong.js` 하나가 그대로 하고(삼주·묘연일·스탯 값·케미 점수 동일), 화면에 찍히는 글자만 갈린다.
- **고양이 문구는 `meongmyeong/nyang.js` 한 파일**에 모았다 — `CAT_STATS`(츤데레·식탐·도도함·예민함·골골송 / 키는 강아지와 같은 charm·eat·stub·fear·attach), `CAT_TITLES`(오행×스탯 25개), `CAT_LETTER`, `CAT_TOC12/20`, `YEAR_LINE_CAT`(2027 한 줄), 그리고 `localize()`(강아지→고양이·보호자→집사·인연일→묘연일·견생→묘생·견종→묘종 낱말 치환).
- **정적 문구는 HTML 의 `data-dog` / `data-cat`** 속성에 두 벌로 적고 `app.js applyCopy()` 가 한 번에 갈아 끼운다. 태그가 섞인 문장은 `data-html-dog` / `data-html-cat`.
- **`/nyangmyeong/`** 은 처음부터 고양이 모드. `meongmyeong/` 을 `<base href="../meongmyeong/">` 로 공유하는 얇은 페이지라 스크립트·이미지·CSS를 복제하지 않는다. `meongmyeong/index.html` 을 고치면 `python3 work/saju-2027/build/nyangmyeong-gen.py` 로 다시 뽑는다(생성 파일이므로 직접 고치지 않는다). `?pet=cat` 으로도 고양이 모드가 열린다.
- **구매 링크**: 멍명록은 기존 상품 `13942288672`. 냥명록은 아직 상품이 없어 `app.js` 의 **`NYANG_BUY_URL = 'https://smartstore.naver.com/cheonmyeongrok'`**(스토어 홈)로 보낸다 — 상품을 등록하면 이 한 줄만 상품 주소로 바꾸면 된다.
- **가격**: 두 모드 모두 `~12/31 50% 얼리버드`, 정가 10,000 / 14,000 / 17,000원 → 5,000 / 9,000 / 12,000원 3단. 20장 카드는 모드에 따라 '보호자 궁합 합본' ↔ '집사 궁합 합본'으로 표기만 바뀐다.
- **무료 결과**: 수호 캐릭터 + **칭호**(`#rTitle`, 스탯 카드와 같은 `TITLES`) + 스탯 5종 + **2027 한 줄**(`#yearLine`) + 집사(보호자) 생년월일을 넣으면 케미 점수.
- **공유 미리보기**: `meongmyeong/og-preview.jpg`(강아지 먼저) · `nyangmyeong/og-preview.jpg`(고양이 먼저) · 루트 `og-preview.jpg`(천명록 메인용)를 `work/meongmyeong/build/og_pair.py` 가 두 아이가 함께 든 금박 카드로 굽는다. 천명록 `index.html` 에도 `og:image`·`twitter:image` 를 새로 넣었다.
- **천명록 메인 배너**: `.mcross` 문구를 `우리 강아지·고양이 사주도 보기` / `멍명록 · 냥명록 무료 맛보기` 로 바꿨다(엔진은 손대지 않음).
- 원본은 여전히 `work/meongmyeong/web/` 이다 — 이 배포본과 같은 내용으로 맞춰 두었다.

## 3종 스위처(천명록 · 멍명록 · 냥명록) + 인스타 계정명 교체 — 2026-12-12

- **세 페이지 모두 맨 위에 같은 3칸 스위처**를 둔다. 왼쪽부터 `✨ 사람 사주 / 천명록` · `🐶 강아지 / 멍명록` · `🐱 고양이 / 냥명록`, 두 번째 줄 이탤릭 자리에 작은 상품명을 넣는다.
  - 천명록 `index.html`: `.psw`(`#productSwitch`). 세 칸 모두 `<a>` 이고 현재 페이지 칸만 `.on` + `aria-current="page"`.
    - `./` · `./meongmyeong/` · `./nyangmyeong/`
  - 멍명록 `meongmyeong/index.html`: 기존 `#petSwitch` 를 3칸으로 넓혔다. 사람 사주는 `<a href="../">`, 강아지·고양이는 예전처럼 `<button data-pet>` 이라 **페이지 이동 없이 그 자리에서 모드가 바뀐다**(`app.js bindPetSwitch`·`syncSwitch` 는 `#petSwitch button` 만 잡으므로 링크가 섞여도 그대로 동작한다).
  - 냥명록 `nyangmyeong/index.html` 은 `build/nyangmyeong-gen.py` 로 다시 뽑으므로 따로 고치지 않는다. `<base href="../meongmyeong/">` 때문에 `../` 가 `/cheonmyeong/` 로, `./` 가 `/cheonmyeong/meongmyeong/` 로 풀려 세 페이지 링크가 모두 맞는다.
- **모바일 한 줄 보장**: `grid-template-columns:repeat(3,1fr)`, 라벨은 `사람 사주`/`강아지`/`고양이`(한 줄, 넘치면 말줄임), 상품명은 `em` 8px. 320·390px 에서 `scrollWidth == innerWidth`, 칸 높이 61~66px, 줄바꿈·겹침 없음(2026-12-12 확인).
- **인스타 계정명**: 옛 핸들(`cheonmyeong.2027`) → **`@cheonmyeong.studio`**. 멍명록·냥명록 결과 카드에 찍히는 핸들은 `meongmyeong/app.js` 의 `ACCOUNT` 한 줄(또는 `window.__MM_ACCOUNT`)이다. 원본 `work/meongmyeong/web/app.js` 도 같이 바꿨다.

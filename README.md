# 창이 고른 화분

화분을 사기 직전, 놓을 창 앞에 선 사람이 휴대폰으로 여는 웹 서비스입니다. 건너편 지붕 높이를 끌어 맞추거나 폰으로 지붕선을 훑으면 볕이 드는 시각과 1년 밝기를 계산해, AI가 권한 식물 가운데 그 자리에서 1년을 버티는 것만 남깁니다.

- 배포: https://thek-piano-cloud.github.io/window-pot/
- 출처: GenRank.com (식물 및 가드닝 질문 4개의 주간 AI 답) · 농촌진흥청 농사로 실내식물 광도 기준

## 휴대폰 화면

크롬의 휴대폰 화면 모드(390×844)에서 찍은 실제 화면입니다. 그림 파일은 `docs/`에 있습니다.

| 첫 화면 | 창 조건 고르기 | AI가 권한 식물 목록 |
|---|---|---|
| <img src="docs/phone-home.jpg" width="250" alt="휴대폰 첫 화면. 제목 '사려는 화분, 그 창 앞에서 살까' 아래 한 줄 설명, 화면 폭을 다 쓰는 창 그림에 건너편 지붕과 해가 지나는 길, 선반 위 화분 다섯 개와 '1년 내내' '철 따라' 판정, 지붕 높이 막대, '오늘 볕은 11:00~14:10에 화분에 닿습니다' 한 줄"> | <img src="docs/phone-controls.jpg" width="250" alt="'창 앞에서 폰으로 재기' 버튼, 창이 보는 쪽 여덟 방향, 화분 놓을 자리 세 칸, 창 크기 두 칸, 지역, '꽃집에 보낼 글'과 '이 창 저장' 버튼, 1년 밝기 막대 그림"> | <img src="docs/phone-list.jpg" width="250" alt="목록 위에 '출처: GenRank.com 식물 및 가드닝, 12월 20일 주 측정'과 질문 네 개의 GenRank 링크, '지난주와 달라진 것', '새 주 알림을 달력에 넣기' 버튼. 식물마다 한 줄에 이름, 'GenRank 답 13개' 링크, '300lx부터'"> |

| 식물마다 한 쪽 | 질문마다 한 쪽 | 센서가 없을 때 |
|---|---|---|
| <img src="docs/phone-plant.jpg" width="250" alt="/plant/금전수/ 쪽. 화분 그림과 제목 '금전수, 어느 창에서 살까', '800lx부터 자랍니다', 창 방향과 자리별로 버티는 지붕 높이 한계 표, AI가 빛에 대해 적은 문장"> | <img src="docs/phone-question.jpg" width="250" alt="/q/plants-best-general-3/ 쪽. 제목 '거실에 두기 좋은 큰 식물 뭐 있어?', '출처: GenRank.com 이 질문의 답 전문, 12월 20일 주 측정', 식물·GenRank 답 수·빛 기준·1.5m 안쪽 판정 표"> | <img src="docs/phone-measure.jpg" width="250" alt="기울기 센서를 쓸 수 없을 때 화면 아래에 붙는 '주먹으로 재기' 창. 주먹 개수 입력과 '이 높이로' 버튼"> |

넓은 화면(860px부터)에서는 창 그림과 조작부가 두 단으로 놓입니다: [docs/wide-home.jpg](docs/wide-home.jpg)

화면을 이렇게 정했습니다(`src/style.css`, `src/view.mjs`).

- **순서**: 제목 한 줄 → 무엇을 하는지 한 줄 → 창 그림(휴대폰에서는 화면 폭 전체) → 지붕 높이 막대 → 결과 한 줄(볕 드는 시각, 버티는 식물 수) → 폰으로 재기 → 방향·자리·창 크기·지역 → 1년 밝기 → 식물 목록. 설명을 읽지 않아도 지붕을 끌면 선반의 화분이 바로 바뀝니다.
- **판정을 그림으로**: 버티는 화분은 서 있고, 어떤 철에만 버티는 화분은 기울며 잎이 누레지고, 못 버티는 화분은 쓰러집니다.
- **한 손 조작**: 버튼과 고르는 칸, 목록 줄은 높이가 44~48px입니다(버튼 48px, 고르는 칸과 목록 줄 46px, 막대 44px).
- **글꼴**: Gothic A1 두 굵기(본문 500, 제목과 버튼 800)만 씁니다. 한글 2,350자와 기본 라틴만 남긴 woff2 두 개(각 120KB쯤)를 직접 싣습니다.
- **글자 크기**: 본문 16px에 줄 높이 1.62, 결과 한 줄 18px(넓은 화면 21px), 제목 27px(넓은 화면 42px), 소제목 21px, 출처 14~15px. `word-break: keep-all`로 낱말 가운데서 줄이 끊기지 않습니다.
- **색**: 벽 `#DCE3DC`, 글자 `#17251C`, 볕 `#FFD84A`, 보조 글자 `#46554B`, 줄 `#A9B5AB`, 화분 `#A85B3A`를 바탕으로 씁니다(`:root` 변수). 창 그림에만 하늘, 건물, 잎 색이 더 있습니다. 강조색은 볕 노랑 하나이고, 그라데이션과 카드 격자는 쓰지 않았습니다.
- **재기 창**: 휴대폰에서는 화면 전체(`100dvh`)를 쓰고 아래 안전 영역만큼 띄웁니다. 센서가 없으면 화면 아래에 붙는 작은 창으로 바뀝니다.
- 움직임 줄이기 설정(`prefers-reduced-motion`)을 따르고, 키보드 초점 테두리가 보입니다.

## 주소 구조: 식물·질문·창 방향마다 따로 열리는 쪽

정적 생성입니다. `tools/build.mjs`의 `page(path, { title, desc, ogLine, body })` 한 번이 쪽 하나를 만들고, 목록과 숫자가 모두 첫 HTML에 들어 있습니다. 2026-12-25 기준 68쪽입니다.

| 주소 | 무엇 | 쪽 수 | 제목(title) |
|---|---|---|---|
| `/` | 내 창에 맞추는 첫 화면 | 1 | 창이 고른 화분 \| 사려는 화분, 그 창 앞에서 살까 |
| `/plant/<식물>/` | GenRank 답에 나온 식물마다 한 쪽 | 57 | 금전수는 어느 창에서 살까 \| 창이 고른 화분 |
| `/q/<질문>/` | GenRank 질문마다 한 쪽 | 4 | 거실에 두기 좋은 큰 식물 뭐 있어? 창 빛으로 다시 보기 \| 창이 고른 화분 |
| `/window/<방향>/` | 남향·동향·서향·북향마다 한 쪽 | 4 | 남향 거실에 둘 화분 \| 창이 고른 화분 |
| `/week/` | 이번 주 AI가 권한 화분 | 1 | 12월 20일 주 AI가 권한 화분 38종 \| 창이 고른 화분 |
| `/how/` | 계산법 | 1 | 볕과 밝기를 계산하는 법 \| 창이 고른 화분 |

바로 열어 볼 주소:

- 식물: [/plant/금전수/](https://thek-piano-cloud.github.io/window-pot/plant/금전수/), [/plant/몬스테라/](https://thek-piano-cloud.github.io/window-pot/plant/몬스테라/), [/plant/산세베리아/](https://thek-piano-cloud.github.io/window-pot/plant/산세베리아/)
- 질문: [/q/plants-best-general-3/](https://thek-piano-cloud.github.io/window-pot/q/plants-best-general-3/), [/q/houseplants-easiest-care-ko/](https://thek-piano-cloud.github.io/window-pot/q/houseplants-easiest-care-ko/), [/q/plants-indoor-air-quality-ko/](https://thek-piano-cloud.github.io/window-pot/q/plants-indoor-air-quality-ko/), [/q/plants-best-general-2/](https://thek-piano-cloud.github.io/window-pot/q/plants-best-general-2/)
- 창 방향: [/window/south/](https://thek-piano-cloud.github.io/window-pot/window/south/), [/window/north/](https://thek-piano-cloud.github.io/window-pot/window/north/)
- 모든 쪽의 주소: [/sitemap.xml](https://thek-piano-cloud.github.io/window-pot/sitemap.xml), 새 주 소식: [/feed.xml](https://thek-piano-cloud.github.io/window-pot/feed.xml)

쪽마다 제목, 설명, 공유 그림이 다릅니다. `/plant/금전수/`의 첫 HTML에 들어가는 값입니다.

```html
<title>금전수는 어느 창에서 살까 | 창이 고른 화분</title>
<meta name="description" content="금전수 빛 기준은 800lx부터입니다. 남향·동향·서향·북향 거실에서 건너편 건물이 몇 도일 때까지 버티는지, AI는 뭐라고 했는지 봅니다.">
<link rel="canonical" href="https://thek-piano-cloud.github.io/window-pot/plant/%EA%B8%88%EC%A0%84%EC%88%98/">
<meta property="og:image" content="https://thek-piano-cloud.github.io/window-pot/og/plant_%EA%B8%88%EC%A0%84%EC%88%98.png">
```

공유 그림은 `tools/og.py`가 쪽마다 제목과 한 줄을 넣어 1200×630으로 그립니다. `test/site.test.mjs`가 쪽마다 제목과 설명이 서로 다른지, 식물·질문·창 방향 쪽이 모두 사이트맵에 들어 있는지 검사합니다. `noindex`와 robots.txt 차단은 없습니다.

첫 화면 주소 뒤에 붙는 `#f=180&e=25…`는 쪽 주소가 아닙니다. 내가 맞춘 창(방향, 지붕 높이, 자리)을 꽃집이나 달력에 보내는 링크에 담는 값입니다.

## GenRank.com 연결: 자료 옆의 링크와 측정 주

GenRank에서 온 자료를 보여 주는 자리마다 그 자료가 나온 GenRank.com 페이지 링크와 측정 주를 같이 적습니다.

| 화면 | 보여 주는 자료 | 옆에 다는 GenRank.com 링크 |
|---|---|---|
| 첫 화면 목록 머리 | 이번 주 답 수, 질문 4개, 측정 주 | 카테고리 `/c/animals-plants`, 질문 `/q/<질문>` 4개 |
| 첫 화면 목록의 줄마다 | 그 식물이 나온 답 수 ‘GenRank 답 n개’ | 식물 `/e/<식물>` |
| 인용문(어두워도 된다던 화분, AI가 되물은 말, 식물 쪽) | 답한 모델, 질문, 측정 주 | 질문 `/q/<질문>` |
| `/plant/<식물>/`의 자료 | 이번 주 답 수, 나온 주 수, 질문별 답 수 | 식물 `/e/<식물>`, 질문 `/q/<질문>` |
| `/q/<질문>/` 표 | 식물별 답 수, 측정 주 | 질문 `/q/<질문>`, 식물 `/e/<식물>` |
| `/week/` 표 | 식물별 답 수, 측정 주 | 카테고리 `/c/animals-plants`, 식물 `/e/<식물>` |
| `/window/<방향>/` | 식물 이름, 측정 주 | 카테고리 `/c/animals-plants` |
| 모든 쪽 아래 | ‘출처: GenRank.com’, 받은 주 수 | 카테고리 `/c/animals-plants` |

링크의 앞부분은 모두 `https://www.genrank.com/ko-kr`입니다(`src/config.mjs`의 `GR`). `test/site.test.mjs`가 GenRank 자료가 있는 쪽마다 GenRank 링크와 측정 주가 같이 있는지 검사합니다.

## 자료가 비었거나, 느리거나, 실패할 때 화면에 알리는 것

화면이 GenRank API를 직접 부르지 않습니다. 주마다 한 번 받아 둔 자료로 쪽을 만들어 두므로, API가 느리거나 실패해도 지난주 자료로 열립니다. 그때 무슨 일이 있었는지는 화면에 적습니다.

| 상황 | 화면에 보이는 것 | 코드 |
|---|---|---|
| API 오류(키 거절 401, 429·5xx가 네 번 이어짐, 20초 안에 답 없음, 키 없음) | 모든 쪽 아래와 첫 화면 목록 위에 “GenRank 자료 확인 12월 27일: 새 주 자료를 받아 오지 못했습니다(사유). 12월 20일 주 자료로 엽니다.” | `tools/fetch.mjs`의 `mark()`가 결과를 남기고 `src/view.mjs`의 `notice()`가 적음 |
| 빈 결과(받아 둔 주가 없음) | 선반에 “이번 주 AI 추천 화분을 아직 받지 못했습니다”, 목록 자리에 “AI 추천 목록은 아직 비어 있습니다”와 사유. 볕 시각과 밝기 계산은 그대로 쓸 수 있고 가짜 목록으로 채우지 않음 | `src/view.mjs`의 `emptyList()`, `scene()` |
| 묵은 자료(새 주가 늦음) | 측정 주가 9일 넘게 지났으면(일·월·화 세 번을 모두 놓친 때) 목록 위에 알림. 만들 때 이미 묵었으면 “가장 새 측정이 n일 전(12월 20일 주)입니다.”, 만든 뒤 묵었으면 여는 순간 “이 목록은 n일 전(12월 20일 주) 측정입니다. 새 주 자료를 아직 받지 못했습니다.” | `notice()`, `src/app.mjs` 맨 아래 |
| 느린 응답, 스크립트를 받지 못함, 스크립트 오류 | 5초 안에 화면이 움직이지 않으면(받지 못했거나 오류가 나면 바로) “화면이 아직 움직이지 않습니다…”와 ‘다시 열기’. 아래 숫자가 어떤 창 기준인지 적음 | `src/view.mjs`의 `slowNote()` |
| 스크립트가 꺼져 있음 | “스크립트가 꺼져 있어 지붕을 끌 수 없습니다…” | `slowNote()`의 `noscript` |
| 식물에 빛 기준이 없음 | ‘빛 기준을 못 찾았습니다’ 묶음에 ‘자료 없음’ 또는 ‘종마다 다름’ | `src/view.mjs`의 `rows()` |
| 폰에 기울기 센서가 없거나 거절함 | ‘주먹으로 재기’로 바뀜 | `src/app.mjs`의 `byFist()` |
| 자동 복사나 저장이 막힘 | 직접 복사할 글 상자, “이 브라우저는 저장을 막고 있습니다…” | `src/app.mjs`의 `copy()`, `store` |
| 없는 주소 | “없는 주소입니다”와 이번 주 화분으로 가는 버튼 | `tools/build.mjs`의 `404/` |

| 새 주를 받지 못한 날 | 받아 둔 주가 없을 때 | 스크립트를 받지 못했을 때 |
|---|---|---|
| <img src="docs/state-fetch-failed.jpg" width="250" alt="목록 위 상자에 'GenRank 자료 확인 12월 27일: 새 주 자료를 받아 오지 못했습니다(GenRank 응답을 받지 못함: /runs (503)). 12월 20일 주 자료로 엽니다.' 그 아래 지난주 자료의 목록이 그대로 보임"> | <img src="docs/state-empty.jpg" width="250" alt="1년 밝기 막대 아래 'AI 추천 목록은 아직 비어 있습니다. GenRank에서 이번 주 답을 받지 못했습니다(GenRank가 키를 받아들이지 않음(401)).' 광도 구간 세 줄, 쪽 아래 같은 사유"> | <img src="docs/state-script-failed.jpg" width="250" alt="제목 아래 상자에 '화면이 아직 움직이지 않습니다. 연결이 느리거나 스크립트를 받지 못했을 수 있습니다. 아래 밝기와 목록은 서울 남향 거실 큰 창, 유리에서 1.5m, 건너편 지붕 25° 기준으로 12월 25일에 셈해 둔 것이라 그대로 읽을 수 있습니다.'와 '다시 열기' 버튼"> |

이 문구들은 `test/build.test.mjs`가 임시 폴더에 쪽을 실제로 만들어 검사합니다(받아 둔 주가 없을 때, 새 주를 못 받은 날, 묵은 자료, 첫 화면의 안내).

## 다시 올 이유

- **이 창 저장**: 다시 열면 저장한 창으로 시작합니다. 그사이 새 주가 올라왔으면 맨 위에 “저장한 창에 맞는 새 화분: …”을 알립니다.
- **지난주와 달라진 것**: 목록 위에 새로 나온 이름과 빠진 이름을 적습니다(12월 20일 주에는 새 이름 9종, 빠진 이름 4종).
- **새 주 알림을 달력에 넣기**: 월요일 아침마다 알리는 달력 파일(.ics)을 만듭니다. 알림의 링크에 맞춰 둔 창이 들어 있습니다.
- **옮길 날 달력에 넣기**: 철이 바뀌어 빛이 모자라지는 날을 달력 파일로 받습니다.
- **새 주 소식**: `/feed.xml`(Atom)에 주마다 새로 나온 이름이 올라옵니다.

## 실행

Node 22 이상, Python 3(미리보기 그림용 `pip install pillow`). npm 패키지는 쓰지 않습니다.

```
npm test                              # 계산, 문장 판별, API 오류 처리, 자료 상태별 화면
GENRANK_API_KEY=… npm run fetch       # 새 주를 받아 data/weeks/ 에 저장
SITE_URL=https://…/ npm run build     # dist/ 에 정적 HTML
npm run check                         # 링크, 쪽별 제목·설명, 주소, 출처, 키 노출 검사
npm run serve                         # http://localhost:4510
```

키가 없으면 `fetch`는 아무것도 받지 않고 끝나고, 화면은 받아 둔 주(없으면 창 계산만)로 열리며 못 받은 사유를 적습니다. 가짜 자료로 채우지 않습니다.

폰 센서와 카메라는 https 주소에서만 열립니다. 센서가 없거나 거절하면 주먹으로 각도를 세는 방법으로 바뀝니다.

## 쓰는 GenRank API

기본 주소 `https://www.genrank.com/api/v2`

| 경로 | 쓰는 값 |
|---|---|
| `GET /runs?language=ko` | 측정이 끝난 주 `week_start` |
| `GET /questions/{slug}/results?language=ko&week=YYYY-MM-DD` | 답마다 `entities`(식물 이름), `response_text`(빛을 적은 문장), `models`, `measured_at` |

질문: `plants-best-general-3`, `houseplants-easiest-care-ko`, `plants-indoor-air-quality-ko`, `plants-best-general-2`

주마다 요청 4번입니다. 받은 주는 다시 부르지 않고, 429는 `Retry-After`만큼 기다립니다. 키는 환경변수로만 읽고 브라우저로 보내지 않습니다. 답 전문은 `data/raw/`에만 두고 저장소에서 뺍니다. 저장소에는 식물 이름과 빛 문장만 추린 `data/weeks/`가 들어갑니다.

`.github/workflows/weekly.yml`이 일·월·화 아침에 새 주를 확인해 다시 만들고 배포합니다. 저장소 비밀값 `GENRANK_API_KEY`가 필요합니다. 받기에 실패해도 배포는 이어지고, 실패 사유가 화면에 적힙니다.

## 구성

- `src/engine.mjs` 태양 위치, 창으로 보이는 하늘, 1년 밝기, 폰 방향. 빌드와 브라우저가 같은 파일을 씁니다.
- `src/derive.mjs` 답에서 식물과 빛 문장 추리기
- `src/config.mjs` GenRank 이름과 농사로 번호를 손으로 이은 표, GenRank 주소
- `src/view.mjs` 화면 조각: 창 그림, 목록, 자료 상태 안내. 빌드(첫 HTML)와 브라우저가 같이 씁니다.
- `src/app.mjs` 첫 화면의 움직임: 지붕 끌기, 폰으로 재기, 저장, 달력 파일
- `src/style.css` 색, 글꼴, 배치
- `tools/fetch.mjs`, `tools/build.mjs`, `tools/og.py` 받기, 쪽 만들기, 쪽별 공유 그림
- `tools/nongsaro.py` 농사로 광도 구간 읽기 (2026-12-25에 한 번 읽음, 사이트의 robots.txt가 허용한 경로)
- `data/source/rda_light.json` 이 사이트에 쓰는 식물의 이름, 학명, 광도 구간. 구간 이름과 숫자는 원문 그대로
- `test/unit.test.mjs`, `test/build.test.mjs`, `test/site.test.mjs` 계산과 오류 처리, 자료 상태별 화면, 만들어진 쪽 검사
- `docs/` 이 문서에 넣은 화면 그림

## 계산에서 어림한 것

낮 9시~15시 평균이며 맑은 날과 흐린 날을 반씩 섞습니다. 유리 투과율 70%, 건물 벽 밝기는 하늘의 10%로 칩니다. 실내 반사광, 방충망, 커튼, 위층 발코니는 넣지 않습니다. 자세한 순서는 사이트의 계산법 페이지에 있습니다.

## 자료와 글꼴

빛 기준의 출처는 농촌진흥청 농사로 [잎을 관상하는 실내식물](https://www.nongsaro.go.kr/portal/ps/psz/psza/contentMain.ps?menuId=PS00376)입니다. 설명 글과 사진은 가져오지 않았습니다. 농사로 자료에는 이 저장소의 사용 허락이 적용되지 않으며, 다시 쓰려면 농사로의 이용 조건을 따라야 합니다.

글꼴 Gothic A1은 SIL Open Font License(`fonts/OFL.txt`)를 따릅니다.

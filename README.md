# 창이 고른 화분

화분을 사기 직전, 놓을 창 앞에 선 사람이 휴대폰으로 여는 웹 서비스입니다. 건너편 지붕 높이를 끌어 맞추거나 폰으로 지붕선을 훑으면 볕이 드는 시각과 1년 밝기를 계산해, AI가 권한 식물 가운데 그 자리에서 1년을 버티는 것만 남깁니다.

- 배포: https://thek-piano-cloud.github.io/window-pot/
- 출처: GenRank.com (식물 및 가드닝 질문 4개의 주간 AI 답) · 농촌진흥청 농사로 실내식물 광도 기준

## 실행

Node 22 이상, Python 3(미리보기 그림용 `pip install pillow`). npm 패키지는 쓰지 않습니다.

```
npm test                               # 계산, 문장 판별, API 오류 처리, 자료 상태별 화면
GENRANK_API_KEY=내_키 npm run fetch    # GenRank API에서 새 주를 받아 data/weeks/ 에 저장
SITE_URL=https://내주소/ npm run build  # dist/ 에 정적 HTML과 쪽별 공유 그림
npm run check                          # 링크, 쪽별 제목·설명, 주소, 출처, 키 노출 검사
npm run serve                          # http://localhost:4510
```

키가 없으면 `fetch`는 받지 않고 끝나고, 화면은 받아 둔 주로 열리며 못 받은 사유를 적습니다. 가짜 자료로 채우지 않습니다.

## 쓰는 GenRank.com API 경로

기본 주소 `https://www.genrank.com/api/v2`. 부르는 코드는 `tools/fetch.mjs` 하나입니다.

| 경로 | 쓰는 값 |
|---|---|
| `GET /runs?language=ko` | 측정이 끝난 주 `week_start` |
| `GET /questions/{slug}/results?language=ko&week=YYYY-MM-DD` | 답마다 `entities`(식물 이름), `response_text`(빛을 적은 문장), `models`, `measured_at` |

질문 slug는 `plants-best-general-3`, `houseplants-easiest-care-ko`, `plants-indoor-air-quality-ko`, `plants-best-general-2`이고 주마다 요청 4번입니다.

- **저장해 두고 씀**: 받은 주는 `data/weeks/<주>.json`으로 저장하고 다시 부르지 않습니다. 브라우저는 API를 부르지 않습니다.
- **새 주 자동 갱신**: `.github/workflows/weekly.yml`이 일·월·화 오전 9시 20분(한국 시간, cron `20 0 * * 0,1,2`)에 `/runs`로 새 주를 확인해 받고, 다시 만들어 검사한 뒤, 받은 주를 커밋하고 배포합니다. 받기에 실패해도 배포는 이어지고 사유가 화면에 적힙니다.
- **키**: 환경변수 `GENRANK_API_KEY`(GitHub에서는 저장소 Secrets)로만 읽고 저장소와 화면에 넣지 않습니다. 429는 `Retry-After`만큼 기다립니다. 답 전문(`data/raw/`)은 저장소에서 뺍니다.

## 휴대폰 화면

휴대폰(폭 390px)부터 짠 배치입니다. 창 그림이 화면 폭을 다 쓰고 조작부가 아래로 이어지며, 860px부터만 두 단이 됩니다(`src/style.css` 맨 아래 `@media(min-width:860px)`). 크롬 휴대폰 모드(390×844)에서 찍은 실제 화면입니다.

| 첫 화면 | 창 조건 고르기 | AI가 권한 식물 목록 |
|---|---|---|
| <img src="docs/phone-home.jpg" width="250" alt="제목과 한 줄 설명 아래 화면 폭을 다 쓰는 창 그림, 선반의 화분 다섯 개와 판정, 지붕 높이 막대, 오늘 볕 드는 시각 한 줄"> | <img src="docs/phone-controls.jpg" width="250" alt="폰으로 재기 버튼, 창 방향 여덟 칸, 화분 자리 세 칸, 창 크기, 지역, 꽃집에 보낼 글과 이 창 저장 버튼, 1년 밝기 막대"> | <img src="docs/phone-list.jpg" width="250" alt="출처와 측정 주, 질문 네 개의 GenRank 링크, 지난주와 달라진 것, 새 주 알림 버튼, 식물마다 이름과 GenRank 답 수 링크와 빛 기준 한 줄"> |

| 식물마다 한 쪽 | 질문마다 한 쪽 | 센서가 없을 때 |
|---|---|---|
| <img src="docs/phone-plant.jpg" width="250" alt="/plant/금전수/ 쪽. 800lx부터 자란다는 기준, 창 방향과 자리별 지붕 높이 한계 표, AI가 빛에 대해 적은 문장"> | <img src="docs/phone-question.jpg" width="250" alt="/q/plants-best-general-3/ 쪽. 질문 제목, 출처와 측정 주, 식물별 GenRank 답 수와 빛 기준과 판정 표"> | <img src="docs/phone-measure.jpg" width="250" alt="기울기 센서가 없을 때 화면 아래에 붙는 주먹으로 재기 창"> |

배포 주소의 다섯 쪽(첫 화면, 식물, 질문, 창 방향, 이번 주)을 폭 360, 390, 430, 768, 1280px로 열어 잰 값입니다(2026-12-25).

| 잰 것 | 값 |
|---|---|
| 가로 넘침 | 다섯 폭, 다섯 쪽 모두 없음 |
| 누르는 자리 | 첫 화면에서 누르는 것 21개(버튼, 고르는 칸, 막대) 가운데 가장 낮은 것이 44px. 큰 버튼 48px, 고르는 칸과 목록 줄 46px |
| 글자 | 본문 16px(줄 높이 1.62), 제목 27px(1280px에서 42px), 결과 한 줄 18px(넓은 화면 21px) |
| 단 | 768px까지 한 단, 1280px에서 두 단([그림](docs/wide-home.jpg)) |

- **순서**: 제목 → 하는 일 한 줄 → 창 그림 → 지붕 높이 막대 → 결과 한 줄(볕 드는 시각, 버티는 식물 수) → 폰으로 재기 → 방향·자리·창 크기·지역 → 1년 밝기 → 식물 목록. 설명을 읽지 않아도 지붕을 끌면 선반의 화분이 바로 바뀝니다.
- **판정을 그림으로**: 버티는 화분은 서 있고, 철 따라 버티는 화분은 기울며 잎이 누레지고, 못 버티는 화분은 쓰러집니다.
- **글꼴과 색**: Gothic A1 두 굵기(본문 500, 제목과 버튼 800)를 한글 2,350자만 남긴 woff2로 직접 싣습니다. 벽 `#DCE3DC`, 글자 `#17251C`, 볕 `#FFD84A`, 화분 `#A85B3A`. 강조색은 볕 노랑 하나이고 그라데이션과 카드 격자는 쓰지 않았습니다. `word-break: keep-all`로 낱말 가운데서 줄이 끊기지 않습니다.
- **재기 창**: 휴대폰에서는 화면 전체(`100dvh`)를 쓰고 아래 안전 영역만큼 띄웁니다. 움직임 줄이기 설정을 따르고 키보드 초점 테두리가 보입니다.

## 주소: 식물·질문·창 방향마다 따로 열리는 쪽

정적 생성입니다. `tools/build.mjs`의 `page(path, { title, desc, ogLine, body })` 한 번이 쪽 하나를 만들고 목록과 숫자가 첫 HTML에 들어 있습니다. 2026-12-25 기준 68쪽이고 모두 [/sitemap.xml](https://thek-piano-cloud.github.io/window-pot/sitemap.xml)에 있습니다.

| 주소 | 쪽 수 | 제목(title) |
|---|---|---|
| [/](https://thek-piano-cloud.github.io/window-pot/) 내 창에 맞추는 첫 화면 | 1 | 창이 고른 화분 \| 사려는 화분, 그 창 앞에서 살까 |
| 식물마다 [/plant/금전수/](https://thek-piano-cloud.github.io/window-pot/plant/금전수/), [/plant/몬스테라/](https://thek-piano-cloud.github.io/window-pot/plant/몬스테라/) | 57 | 금전수는 어느 창에서 살까 \| 창이 고른 화분 |
| 질문마다 [/q/plants-best-general-3/](https://thek-piano-cloud.github.io/window-pot/q/plants-best-general-3/) | 4 | 거실에 두기 좋은 큰 식물 뭐 있어? 창 빛으로 다시 보기 \| 창이 고른 화분 |
| 창 방향마다 [/window/south/](https://thek-piano-cloud.github.io/window-pot/window/south/) | 4 | 남향 거실에 둘 화분 \| 창이 고른 화분 |
| [/week/](https://thek-piano-cloud.github.io/window-pot/week/) 이번 주 | 1 | 12월 20일 주 AI가 권한 화분 38종 \| 창이 고른 화분 |
| [/how/](https://thek-piano-cloud.github.io/window-pot/how/) 계산법 | 1 | 볕과 밝기를 계산하는 법 \| 창이 고른 화분 |

설명(meta description)과 공유 그림(og:image)도 쪽마다 다릅니다. `/plant/금전수/`의 첫 HTML에 들어가는 값입니다.

```html
<title>금전수는 어느 창에서 살까 | 창이 고른 화분</title>
<meta name="description" content="금전수 빛 기준은 800lx부터입니다. 남향·동향·서향·북향 거실에서 건너편 건물이 몇 도일 때까지 버티는지, AI는 뭐라고 했는지 봅니다.">
<meta property="og:image" content="https://thek-piano-cloud.github.io/window-pot/og/plant_%EA%B8%88%EC%A0%84%EC%88%98.png">
```

공유 그림은 `tools/og.py`가 쪽의 제목과 한 줄을 넣어 1200×630으로 쪽마다 따로 그립니다. `test/site.test.mjs`가 쪽마다 제목과 설명이 서로 다른지, 식물·질문·창 방향 쪽이 모두 사이트맵에 있는지 검사합니다. `noindex`와 robots.txt 차단은 없습니다. 첫 화면 주소 뒤의 `#f=180&e=25…`는 쪽 주소가 아니라 맞춘 창을 꽃집이나 달력에 보내는 링크에 담는 값입니다.

## GenRank.com 연결: 자료 옆의 링크와 측정 주

GenRank에서 온 자료를 보여 주는 자리마다 그 자료가 나온 GenRank.com 페이지로 가는 링크와 측정 주를 같이 적습니다. 링크는 모두 `https://www.genrank.com/ko-kr`로 시작하는 `<a href>`입니다(`src/config.mjs`의 `GR`). 12월 20일 주 첫 화면의 첫 HTML에는 48개가 들어 있습니다.

| 화면 | 보여 주는 자료 | 옆에 다는 GenRank.com 링크 |
|---|---|---|
| 첫 화면 목록 머리 | 이번 주 답 수, 질문 4개, 측정 주 | 카테고리 `/c/animals-plants`, 질문 `/q/<질문>` 4개 |
| 목록의 식물 줄마다 | 그 식물이 나온 답 수 ‘GenRank 답 n개’ | 식물 `/e/<식물>` |
| 인용문마다 | 답한 모델, 질문, 측정 주 | 질문 `/q/<질문>` |
| `/plant/…/`, `/q/…/`, `/week/`의 표 | 식물별, 질문별 답 수와 측정 주 | 식물 `/e/<식물>`, 질문 `/q/<질문>`, 카테고리 |
| 모든 쪽 아래 | ‘출처: GenRank.com’, 받은 주 수 | 카테고리 `/c/animals-plants` |

`test/site.test.mjs`가 GenRank 자료가 있는 쪽마다 GenRank 링크와 측정 주가 같이 있는지 검사합니다.

## 자료가 비었거나, 느리거나, 실패할 때 화면에 알리는 것

화면은 받아 둔 주 자료로 열리므로 API가 느리거나 실패해도 지난주 자료로 열립니다. 그때 무슨 일이 있었는지를 화면에 적습니다.

| 상황 | 화면에 보이는 것 | 코드 |
|---|---|---|
| API 오류(키 거절 401, 429·5xx가 네 번 이어짐, 20초 안에 답 없음, 키 없음) | 첫 화면 목록 위와 모든 쪽 아래에 “GenRank 자료 확인 12월 27일: 새 주 자료를 받아 오지 못했습니다(사유). 12월 20일 주 자료로 엽니다.” | `tools/fetch.mjs`의 `mark()`, `src/view.mjs`의 `notice()` |
| 빈 결과(받아 둔 주가 없음) | “AI 추천 목록은 아직 비어 있습니다”와 사유. 창 계산은 그대로 쓸 수 있고 가짜 목록으로 채우지 않음 | `src/view.mjs`의 `emptyList()`, `scene()` |
| 묵은 자료(측정 주가 9일 넘게 지남) | 목록 위에 “이 목록은 n일 전(12월 20일 주) 측정입니다. 새 주 자료를 아직 받지 못했습니다.” | `notice()`, `src/app.mjs` 맨 아래 |
| 느린 응답, 스크립트를 받지 못함, 스크립트 오류나 꺼짐 | 5초 안에 화면이 움직이지 않으면 “화면이 아직 움직이지 않습니다…”와 ‘다시 열기’, 아래 숫자가 어떤 창 기준인지 | `src/view.mjs`의 `slowNote()` |
| 센서 없음, 복사나 저장이 막힘, 없는 주소, 빛 기준이 없는 식물 | ‘주먹으로 재기’, 직접 복사할 글 상자, “없는 주소입니다”와 돌아갈 버튼, ‘자료 없음’ 묶음 | `src/app.mjs`의 `byFist()`와 `copy()`, `tools/build.mjs`의 `404/`, `src/view.mjs`의 `rows()` |

| 새 주를 받지 못한 날 | 받아 둔 주가 없을 때 | 스크립트를 받지 못했을 때 |
|---|---|---|
| <img src="docs/state-fetch-failed.jpg" width="250" alt="목록 위 상자에 새 주 자료를 받아 오지 못한 사유와 12월 20일 주 자료로 연다는 안내"> | <img src="docs/state-empty.jpg" width="250" alt="AI 추천 목록은 아직 비어 있습니다와 사유, 광도 구간 세 줄"> | <img src="docs/state-script-failed.jpg" width="250" alt="화면이 아직 움직이지 않습니다 안내와 다시 열기 버튼"> |

이 문구들은 `test/build.test.mjs`가 임시 폴더에 쪽을 실제로 만들어 검사합니다.

## 다시 올 이유

- **이 창 저장**: 다시 열면 저장한 창으로 시작하고, 그사이 새 주가 올라왔으면 맨 위에 “저장한 창에 맞는 새 화분: …”을 알립니다.
- **지난주와 달라진 것**: 목록 위에 새로 나온 이름과 빠진 이름을 적습니다(12월 20일 주에는 새 이름 9종, 빠진 이름 4종).
- **새 주 알림을 달력에 넣기**: 월요일 아침마다 알리는 달력 파일(.ics)을 만듭니다. 알림의 링크에 맞춰 둔 창이 들어 있습니다.
- **옮길 날 달력에 넣기**: 철이 바뀌어 빛이 모자라지는 날을 달력 파일로 받습니다.
- **새 주 소식**: [/feed.xml](https://thek-piano-cloud.github.io/window-pot/feed.xml)(Atom)에 주마다 새로 나온 이름이 올라옵니다.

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

낮 9시~15시 평균이며 맑은 날과 흐린 날을 반씩 섞습니다. 유리 투과율 70%, 건물 벽 밝기는 하늘의 10%로 칩니다. 실내 반사광, 방충망, 커튼, 위층 발코니는 넣지 않습니다. 자세한 순서는 사이트의 계산법 페이지에 있습니다. 폰 센서와 카메라는 https 주소에서만 열립니다.

## 자료와 글꼴

빛 기준의 출처는 농촌진흥청 농사로 [잎을 관상하는 실내식물](https://www.nongsaro.go.kr/portal/ps/psz/psza/contentMain.ps?menuId=PS00376)입니다. 설명 글과 사진은 가져오지 않았습니다. 농사로 자료에는 이 저장소의 사용 허락이 적용되지 않으며, 다시 쓰려면 농사로의 이용 조건을 따라야 합니다.

글꼴 Gothic A1은 SIL Open Font License(`fonts/OFL.txt`)를 따릅니다.

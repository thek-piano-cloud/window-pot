# 창이 고른 화분

화분을 사기 직전, 놓을 창 앞에 선 사람이 쓰는 휴대폰 웹 서비스입니다. 건너편 지붕 높이를 끌어 맞추거나 폰으로 지붕선을 훑으면 볕이 드는 시각과 1년 밝기를 계산합니다. AI가 권한 식물 가운데 그 자리에서 1년을 버티는 것만 선반에 남습니다.

출처: GenRank.com (식물 및 가드닝 질문 4개의 주간 AI 답) · 농촌진흥청 농사로 실내식물 광도 기준

## 실행

Node 22 이상, Python 3(미리보기 그림용 `pip install pillow`). npm 패키지는 쓰지 않습니다.

```
npm test                              # 계산, 문장 판별, API 오류 처리
GENRANK_API_KEY=… npm run fetch       # 새 주를 받아 data/weeks/ 에 저장
SITE_URL=https://…/ npm run build     # dist/ 에 정적 HTML
npm run check                         # 링크, 제목, 출처, 키 노출 검사
npm run serve                         # http://localhost:4510
```

키가 없으면 `fetch`는 아무것도 받지 않고 끝나고, 화면은 창 계산만 되는 상태로 나옵니다. 가짜 자료로 채우지 않습니다.

폰 센서와 카메라는 https 주소에서만 열립니다. 센서가 없거나 거절하면 주먹으로 각도를 세는 방법으로 바뀝니다.

## 쓰는 GenRank API

기본 주소 `https://www.genrank.com/api/v2`

| 경로 | 쓰는 값 |
|---|---|
| `GET /runs?language=ko` | 측정이 끝난 주 `week_start` |
| `GET /questions/{slug}/results?language=ko&week=YYYY-MM-DD` | 답마다 `entities`(식물 이름), `response_text`(빛을 적은 문장), `models`, `measured_at` |

질문: `plants-best-general-3`, `houseplants-easiest-care-ko`, `plants-indoor-air-quality-ko`, `plants-best-general-2`

주마다 요청 4번입니다. 받은 주는 다시 부르지 않고, 429는 `Retry-After`만큼 기다립니다. 키는 환경변수로만 읽고 브라우저로 보내지 않습니다. 답 전문은 `data/raw/`에만 두고 저장소에서 뺍니다. 저장소에는 식물 이름과 빛 문장만 추린 `data/weeks/`가 들어갑니다.

`.github/workflows/weekly.yml`이 일·월·화 아침에 새 주를 확인합니다. 저장소 비밀값 `GENRANK_API_KEY`가 필요합니다.

## 구성

- `src/engine.mjs` 태양 위치, 창으로 보이는 하늘, 1년 밝기, 폰 방향. 빌드와 브라우저가 같은 파일을 씁니다.
- `src/derive.mjs` 답에서 식물과 빛 문장 추리기
- `src/config.mjs` GenRank 이름과 농사로 번호를 손으로 이은 표
- `src/view.mjs`, `src/app.mjs`, `src/style.css` 화면
- `tools/fetch.mjs`, `tools/build.mjs`, `tools/og.py` 받기, 만들기, 미리보기 그림
- `tools/nongsaro.py` 농사로 광도 구간 읽기 (2026-12-25에 한 번 읽음, 사이트의 robots.txt가 허용한 경로)
- `data/source/rda_light.json` 이 사이트에 쓰는 식물의 이름, 학명, 광도 구간. 구간 이름과 숫자는 원문 그대로

## 계산에서 어림한 것

낮 9시~15시 평균이며 맑은 날과 흐린 날을 반씩 섞습니다. 유리 투과율 70%, 건물 벽 밝기는 하늘의 10%로 칩니다. 실내 반사광, 방충망, 커튼, 위층 발코니는 넣지 않습니다. 자세한 순서는 사이트의 계산법 페이지에 있습니다.

## 자료와 글꼴

빛 기준의 출처는 농촌진흥청 농사로 [잎을 관상하는 실내식물](https://www.nongsaro.go.kr/portal/ps/psz/psza/contentMain.ps?menuId=PS00376)입니다. 설명 글과 사진은 가져오지 않았습니다. 농사로 자료에는 이 저장소의 사용 허락이 적용되지 않으며, 다시 쓰려면 농사로의 이용 조건을 따라야 합니다.

글꼴 Gothic A1은 SIL Open Font License(`fonts/OFL.txt`)를 따릅니다.

# Korea License Exchange Check — v1

영문 정적 사이트 1페이지. "내 외국 운전면허로 한국 면허 교환되나? 학과시험 봐야 하나?"를 133개국·미국 주·캐나다 주·인도 주 단위로 바로 확인해 준다.

- 서버·DB·백엔드 없음. `index.html`을 그냥 열면 동작.
- 근거: 경찰청고시 제2026-6호(2026-04-06 시행) 「국내면허 인정국가 고시」 원문 PDF + KoROAD 교환 안내(한/영) + 외교부 0404 페이지. 확인일 2026-12-31.

## 폴더 구조

```
index.html                 사이트 본문 (build.py가 목록·표·FAQ·JSON-LD 블록을 채움)
styles.css                 스타일 (모바일 퍼스트)
app.js                     검색·결과 카드 UI (의존성 0)
data.js                    ⚙자동 생성: data/source.json + tools/engine.js
data/source.json           ⚙원본 데이터 (133개국, 부분 인정 주/주, 별칭, FAQ, 메모)
data/official_notice_20260406.pdf   공식 고시 첨부 PDF (근거 보관)
tools/engine.js            조회 엔진 (정규화·별칭·검색·판정)
tools/build.py             data.js 생성 + index.html 블록 채움/검사
tools/make_og_image.py     og-image.png 재생성
tools/set_domain.py        https://YOUR-DOMAIN 자리표시자 치환
tests/test_logic.mjs       엔진/데이터 로직 테스트 (node)
tests/dom_test.mjs         jsdom으로 UI 흐름 테스트 (선택; jsdom 없으면 skip)
tests/validate_site.py     HTML·SEO·JSON-LD·링크·빌드 신선도·PDF 대조 검증 (python)
og-image.png, favicon.svg, robots.txt, sitemap.xml
DEPLOY_AND_MONETIZE.md     배포 절차·수익화·유지보수 노트
```

## 로컬에서 보기

`index.html`을 브라우저로 열면 끝. (`file://`에서도 동작. 딥링크는 `index.html?q=us-oregon` 형태.)

## 빌드 & 테스트

```bash
python3 tools/build.py            # source.json / engine.js 수정 후 반드시
python3 tools/build.py --check    # 최신 상태인지 확인
node tests/test_logic.mjs         # 89개 로직 검사
python3 tests/validate_site.py    # 오프라인 검증 (89건)
python3 tests/validate_site.py --online   # 외부 출처 링크 200 확인까지 (94건)
node tests/dom_test.mjs           # (선택) jsdom이 있으면 UI 흐름 22건 검사, 없으면 skipped
```
(node가 없으면 `validate_site.py`가 JS 검사를 건너뛰고 안내를 출력한다.)

## 데이터 갱신 (매년 4월 고시 개정)

1. KoROAD 「국내면허 인정국가」 팝업에서 첨부 PDF(예: `국내면허 인정국가 고시(전문)(20260406).pdf`)를 받아 `data/official_notice_20260406.pdf`로 저장(날짜 바뀌면 파일명도).
2. `data/source.json`의 `notice`(고시번호·시행일·lastChecked), `entries`/`subunits` 수정.
3. `python3 tools/build.py` → 테스트 2종 실행 → 실제 사이트 파일 재배포.
4. `index.html` 안의 "checked 31 Dec 2026" 문구, `app.js`의 결과 카드 출처 문구, `sitemap.xml` lastmod도 새 날짜로.

자세한 체크리스트, 수익화, 데이터 불일치 처리 메모는 [DEPLOY_AND_MONETIZE.md](DEPLOY_AND_MONETIZE.md).

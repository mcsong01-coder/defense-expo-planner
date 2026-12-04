# defense-expo-planner — 작업 노트

방산·특수분야 전시회 출장 플래너. React 19 + Vite + TypeScript, 저장은 브라우저(localStorage) 또는 Supabase(로그인 시 동기화), Vercel 배포.

## 배포
- 운영: https://defense-expo-planner.vercel.app (main 브랜치 push → 자동 배포)
- 미리보기: `feat/supabase-auth-sync` 브랜치 (현재 main과 같은 내용으로 맞춰 둠). 미리보기 주소는 Vercel 로그인 보호가 걸려 있음
- CI: `.github/workflows/ci.yml` — `npm ci && npm run lint && npm test && npm run build`
- Vercel 함수 리전: `icn1`(서울). `vercel.json` 의 SPA rewrite는 `/api/` 를 제외함

## 환경 변수 (Vercel)
- `VITE_DATA_BACKEND=supabase`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — 없으면 브라우저 저장으로 동작
- `EXIM_API_KEY` — 한국수출입은행 환율 API 인증키 (Production·Preview 모두 설정됨)

## 2026-12-04 작업 내역
1. **휴대폰 탭 레이아웃** (`src/styles.css` 하단 "Mobile tab layout", `Radar.tsx`, `Planner.tsx`)
   - 780px 이하: 상단 메뉴 → 하단 탭 바. 전시회 레이더는 `필터·관심 / 목록 / 상세` 탭(`data-mtab`), 전시회를 누르면 상세 탭으로 이동
   - 860px 이하: 출장 계획은 `작성 / 예산 요약` 탭, 단계 버튼 sticky
   - PC 레이아웃은 그대로
2. **항공편 입력칸 겹침 수정** — `.leg` 가 640px 이하에서 2열(편명은 한 줄 전체)
3. **환율 자동 입력**
   - `api/fx.ts`: `GET /api/fx?date=YYYY-MM-DD` → 수출입은행 `oapi.koreaexim.go.kr` 에서 USD `tts`(송금 보낼 때=전신환매도율), `ttb`, `deal_bas_r`(매매기준율)를 돌려줌. 비영업일·고시 전(오전 11시경)이면 최대 10일 앞으로 거슬러 감
   - `src/lib/fx.ts`: 클라이언트 호출, 작성일을 KST 날짜로 변환
   - `Planner.tsx`: 출장안을 처음 열 때 `budget.fxNote` 가 기본값(`PLACEHOLDER_FX_NOTE`)이고 작성 중이면 계획 작성일(`createdAt`) 기준 tts 를 넣음. 예산 단계에 "작성일 환율 다시 가져오기" 버튼

## 검토 중 / 다음 할 일
- 인사혁신처 FAQ: 국외여비 환산 시점은 **국외출장 신청 시점**, 환율은 언론사·금융기관 제공 환율정보 기준(종류는 지정 없음). 현재는 '송금 보낼 때'를 씀
- 제안해 둔 것: 예산 화면에서 **송금 보낼 때 / 매매기준율 선택** 기능 (API가 두 값을 이미 반환). 사용자 결정 대기
- 운영 주소에서 Supabase 로그인을 쓰려면 Supabase Authentication → URL Configuration 에 운영 주소 추가 필요할 수 있음

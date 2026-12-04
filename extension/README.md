# StepGuide Recorder (Chrome / Edge 확장)

iorad처럼 **확장만**으로 클릭 → 스크린샷 → 핫스팟을 StepGuide로 보냅니다.  
세션 ID 복사·붙여넣기 **불필요**.

## 설치 (최초 1회)

1. `chrome://extensions` → 개발자 모드 → **압축해제된 확장 프로그램 로드** → 이 폴더 선택
2. 팝업 **StepGuide 주소** 확인 (기본값: 프로덕션 `https://stepguide.wogud32215.workers.dev`)

## 로컬 개발 E2E

1. `npm run dev` → `http://localhost:3000`
2. 확장 팝업에서 StepGuide 주소를 `http://localhost:3000` 으로 바꾼 뒤 녹화 시작 (한 번 저장됨)
3. **데모할 웹페이지 탭**에서 확장 → **녹화 시작**
4. `/record` 탭이 백그라운드에서 열림 → 데모 탭에서 클릭 → `/record` 미리보기에 스텝 추가
5. **편집기로 이동**으로 확인

## 프로덕션 E2E (`https://stepguide.wogud32215.workers.dev`)

Cloudflare Workers 배포가 완료되고 `EXTENSION_RELAY` KV 가 연결된 상태를 전제합니다.

1. 확장을 로드한 뒤 팝업 **StepGuide 주소**가 `https://stepguide.wogud32215.workers.dev` 인지 확인 (다른 값이 저장돼 있으면 삭제 후 다시 입력)
2. **데모할 https 웹 탭** (예: 일반 사이트)을 연다 — StepGuide `/record` 탭이 아님
3. 확장 아이콘 → **녹화 시작**
4. 백그라운드에서  
   `https://stepguide.wogud32215.workers.dev/record?mode=extension&session=…&autolisten=1`  
   탭이 열리는지 확인 (포커스는 데모 탭 유지)
5. 데모 탭에서 클릭 → 화면에 **«캡처 완료»** → 프로덕션 `/record` 미리보기에 스텝이 쌓이는지 확인
6. **스텝 미리보기 열기** 또는 `/record` 탭에서 **편집기로 이동**
7. 확장 팝업 → **중지**

### 프로덕션 문제 해결

| 증상 | 확인 |
|------|------|
| POST는 되는데 스텝이 안 보임 | Workers `EXTENSION_RELAY` KV 바인딩, `NEXT_PUBLIC_SITE_URL` 빌드 변수 |
| CORS 오류 (임의 웹에서 API 호출) | `/api/extension/step` 은 배포 도메인·확장만 허용 (의도된 동작) |
| /record가 안 열림 | 팝업 주소가 `https://stepguide.wogud32215.workers.dev` 인지, 배포 URL 접속 가능 여부 |

배포·환경 변수: [docs/deploy-cloudflare.md](../docs/deploy-cloudflare.md)

## 녹화 (매번)

1. **데모할 웹페이지 탭**을 연다 (StepGuide `/record` 탭이 아님)
2. 확장 아이콘 → **녹화 시작**
3. StepGuide **/record** 탭이 **백그라운드**에서 자동으로 열림 (포커스는 데모 탭 유지)
4. **데모 탭**에서 클릭 → 클릭 위치에 **«캡처 완료»** 표시 → `/record` 미리보기에 스텝 추가 (빠른 연속 클릭도 큐로 순서대로 처리)
5. **스텝 미리보기 열기**(녹화 중 팝업) 또는 `/record` 탭에서 확인 → **편집기로 이동**

## 중지

확장 팝업 → **중지**

## 설정

팝업의 **StepGuide 주소** 기본값은 프로덕션  
`https://stepguide.wogud32215.workers.dev` (로컬은 `http://localhost:3000` 으로 변경)

## 문제 해결

| 증상 | 해결 |
|------|------|
| /record가 안 열림 | StepGuide 주소·서버(로컬 `npm run dev` 또는 프로덕션 URL) 확인 |
| `Cannot access chrome:// URL` | **chrome://extensions** 등 내부 페이지가 아닌 **https 데모 탭**에서 녹화 시작 |
| `image readback failed` | v0.1.2+: /record가 포커스를 빼앗지 않음. 그래도 실패 시 확장 새로고침 후 데모 탭 F5 |
| 클릭해도 스텝 없음 | 녹화를 **데모 탭**에서 시작했는지 (StepGuide 화면 X) |
| 잘못된 화면 | 녹화 시작을 데모 탭에서 다시 실행 |
| 확장 업데이트 후 안 됨 | `chrome://extensions`에서 확장 **새로고침** → **데모 탭 F5** |

확장을 다시 로드한 뒤에는 반드시 **녹화할 페이지를 새로고침**하세요. (Extension context invalidated 방지)

Manifest V3 · `captureVisibleTab` · 클릭 수집 content script
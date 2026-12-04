# StepGuide Recorder (Chrome / Edge 확장)

iorad처럼 **확장만**으로 클릭 → 스크린샷 → 핫스팟을 StepGuide로 보냅니다.  
세션 ID 복사·붙여넣기 **불필요**.

## 설치 (최초 1회)

1. `npm run dev` → `http://localhost:3000`
2. `chrome://extensions` → 개발자 모드 → **압축해제된 확장 프로그램 로드** → 이 폴더 선택

## 녹화 (매번)

1. **데모할 웹페이지 탭**을 연다 (StepGuide `/record` 탭이 아님)
2. 확장 아이콘 → **녹화 시작**
3. StepGuide **/record** 탭이 **백그라운드**에서 자동으로 열림 (포커스는 데모 탭 유지)
4. **데모 탭**에서 클릭 → 클릭 위치에 **«캡처 완료»** 표시 → `/record` 미리보기에 스텝 추가 (빠른 연속 클릭도 큐로 순서대로 처리)
5. **스텝 미리보기 열기**(녹화 중 팝업) 또는 `/record` 탭에서 확인 → **편집기로 이동**

## 중지

확장 팝업 → **중지**

## 설정

팝업의 **StepGuide 주소**는 기본 `http://localhost:3000` (한 번 저장됨)

## 문제 해결

| 증상 | 해결 |
|------|------|
| /record가 안 열림 | `npm run dev` 실행 여부, 주소가 맞는지 |
| `Cannot access chrome:// URL` | **chrome://extensions** 등 내부 페이지가 아닌 **https 데모 탭**에서 녹화 시작 |
| `image readback failed` | v0.1.2+: /record가 포커스를 빼앗지 않음. 그래도 실패 시 확장 새로고침 후 데모 탭 F5 |
| 클릭해도 스텝 없음 | 녹화를 **데모 탭**에서 시작했는지 (StepGuide 화면 X) |
| 잘못된 화면 | 녹화 시작을 데모 탭에서 다시 실행 |
| 확장 업데이트 후 안 됨 | `chrome://extensions`에서 확장 **새로고침** → **데모 탭 F5** |

확장을 다시 로드한 뒤에는 반드시 **녹화할 페이지를 새로고침**하세요. (Extension context invalidated 방지)

Manifest V3 · `captureVisibleTab` · 클릭 수집 content script
# StepGuide — 클라우드 동기화 (Phase 3)

게스트는 기존과 같이 **IndexedDB(idb-keyval)만** 사용합니다. **로그인(Google OAuth) 사용자만** D1 + R2 동기화 API를 쓸 수 있습니다. 로그인 시 **Composite `TutorialRepository`**(클라우드 정본 + IndexedDB 캐시)가 활성화됩니다.

프로덕션: `https://stepguide.wogud32215.workers.dev`

---

## D1: Auth DB와 튜토리얼 테이블

| 항목 | 값 |
|------|-----|
| Cloudflare D1 이름 | `stepguide-auth` |
| Wrangler binding | `DB` |
| Auth 테이블 | `users`, `accounts`, `sessions`, `verification_tokens` (`@auth/d1-adapter`) |
| 동기화 테이블 | `tutorials`, `tutorial_steps` (마이그레이션 `0003_tutorial_cloud_sync.sql`) |

**별도 DB `stepguide-data` 대신 같은 D1에 튜토리얼 테이블을 둔 이유:** Worker에 D1 바인딩을 하나(`DB`)만 두면 Auth·동기화 API가 동일 런타임에서 `user_id`로 일관되게 조회할 수 있고, 무료 플랜에서 DB 인스턴스 수를 늘리지 않아도 됩니다.

### 스키마 요약

- **`tutorials`**: `id`, `user_id` (Auth `users.id`), `title`, `created_at`, `updated_at` (epoch ms)
- **`tutorial_steps`**: `id`, `tutorial_id`, `sort_order`, `instruction`, `hotspot_json`, `blurs_json`, `image_r2_key`, `image_width`, `image_height`
  - `hotspot_json` / `blurs_json` 은 이미지 기준 **0–100%** (`RectPercent`). 픽셀 좌표는 저장하지 않습니다.
  - 스텝 이미지는 D1에 넣지 않고 **R2 object key** 만 `image_r2_key` 에 둡니다.

R2 key 패턴:

```text
media/{userId}/{tutorialId}/{stepId}.webp
```

---

## R2: 스텝 이미지

| 항목 | 값 |
|------|-----|
| 버킷 이름 | `stepguide-media` |
| Wrangler binding | `MEDIA` |

클라이언트는 Canvas로 **WebP, 최대 너비 1440px, 품질 0.75** 압축 후 업로드합니다. API는 JSON body의 `imageDataUrl` (`data:image/webp;base64,...`) 을 받아 Worker에서 R2에 `put` 합니다.

### 버킷 생성·바인딩

```bash
cd stepguide
npx wrangler login
npx wrangler r2 bucket create stepguide-media
```

`wrangler.jsonc` 에 `MEDIA` → `stepguide-media` 바인딩이 있어야 합니다. 로컬 타입: `npm run cf-typegen`.

### D1 마이그레이션

```bash
npm run db:migrate:local    # 로컬
npm run db:migrate:remote   # 프로덕션 (배포 전)
```

---

## Phase 3-B: 동기화 API

모든 라우트는 `auth()` 로 세션을 확인합니다. 세션이 없거나 D1 `users` 행을 찾을 수 없으면 **401**. 다른 사용자의 `tutorialId` 는 **404/403** 으로 보이지 않습니다.

바인딩은 `getCloudflareContext().env` 에서 **`DB`**, **`MEDIA`**, Auth 시크릿(`AUTH_*`)을 읽습니다 (`src/lib/api/require-auth.ts`). `session.user.id`(Google `sub`)는 `accounts` 조인으로 D1 `users.id`에 매핑됩니다.

서버 저장소: `createD1TutorialRepository({ db, media, userId })` — `TutorialRepository`와 동일한 메서드 (`src/lib/storage/d1-tutorial-repository.ts`).

| 메서드 | 경로 | 설명 |
|--------|------|------|
| `GET` | `/api/tutorials` | 본인 튜토리얼 목록 (`TutorialSummary[]`) |
| `POST` | `/api/tutorials` | 튜토리얼 생성 (본문: `Tutorial` JSON, 스텝에 WebP data URL 포함) |
| `GET` | `/api/tutorials/[id]` | 단건 조회 (R2 이미지 → data URL로 복원) |
| `PATCH` | `/api/tutorials/[id]` | `title` 및/또는 `steps` 갱신 |
| `DELETE` | `/api/tutorials/[id]` | D1 삭제 + 해당 스텝 R2 객체 삭제 |
| `GET` | `/api/tutorials/[id]/images/[stepId]` | 스텝 이미지 바이너리 (`image/webp`) |
| `PUT` | `/api/tutorials/[id]/images/[stepId]` | 스텝 이미지만 교체 (`imageDataUrl`, `imageWidth`, `imageHeight`) |

`POST` / `PATCH` 스텝 예시 필드:

```json
{
  "id": "tutorial-uuid",
  "title": "제목",
  "createdAt": 1730000000000,
  "updatedAt": 1730000000000,
  "steps": [
    {
      "id": "step-uuid",
      "order": 0,
      "instruction": "설명",
      "imageDataUrl": "data:image/webp;base64,...",
      "imageWidth": 1280,
      "imageHeight": 720,
      "hotspot": { "x": 10, "y": 20, "width": 30, "height": 15 },
      "blurs": []
    }
  ]
}
```

---

## 수동 테스트

### 1. 사전 조건

1. `npm run db:migrate:remote` 로 `0003_tutorial_cloud_sync.sql` 적용
2. R2 버킷 `stepguide-media` + Worker에 `MEDIA` 바인딩
3. Google 로그인 설정 ([auth-google.md](./auth-google.md))
4. 배포 또는 `npm run preview:cf` 로 Worker 런타임에서 실행 (`next dev` 만으로는 D1/R2 바인딩이 없을 수 있음)

### 2. 브라우저에서 로그인

1. `https://stepguide.wogud32215.workers.dev` 접속
2. Google 로그인
3. DevTools → **Application** → **Cookies** 에서 `authjs.session-token`(또는 `__Secure-authjs.session-token`) 값 확인

### 3. curl (세션 쿠키 포함)

`COOKIE` 변수에 위 세션 쿠키 전체 문자열을 넣습니다 (`authjs.session-token=...`).

**목록 (비로그인 → 401):**

```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  https://stepguide.wogud32215.workers.dev/api/tutorials
```

**목록 (로그인 → 200):**

```bash
curl -s -H "Cookie: $COOKIE" \
  https://stepguide.wogud32215.workers.dev/api/tutorials
```

**생성 (최소 1스텝, WebP data URL 필요):**

앱에서 캡처한 튜토리얼 JSON을 `tutorial.json`으로 저장한 뒤:

```bash
curl -s -X POST -H "Cookie: $COOKIE" -H "Content-Type: application/json" \
  -d @tutorial.json \
  https://stepguide.wogud32215.workers.dev/api/tutorials
```

**단건 조회 / 삭제:**

```bash
curl -s -H "Cookie: $COOKIE" \
  https://stepguide.wogud32215.workers.dev/api/tutorials/TUTORIAL_ID

curl -s -X DELETE -H "Cookie: $COOKIE" -o /dev/null -w "%{http_code}\n" \
  https://stepguide.wogud32215.workers.dev/api/tutorials/TUTORIAL_ID
```

**스텝 이미지 GET (바이너리):**

```bash
curl -s -H "Cookie: $COOKIE" \
  https://stepguide.wogud32215.workers.dev/api/tutorials/TUTORIAL_ID/images/STEP_ID \
  -o step.webp
```

### 4. 로컬 빌드 확인

```bash
cd stepguide
npm run build
```

TypeScript·Next 빌드가 통과하면 라우트 핸들러 타입은 유효합니다. D1/R2 동작은 Cloudflare preview/프로덕션에서만 검증합니다.

---

## 배포 순서

1. R2 버킷 생성
2. `npm run db:migrate:remote`
3. `npm run build:cf` 후 `npm run deploy:cf`
4. 위 수동 테스트로 API 확인
5. E2E는 **[Phase 3-E: 배포·검증 체크리스트](#phase-3-e-배포검증-체크리스트)** (게스트·A/B기기·리사이즈)

---

## Phase 3-C: Composite repository

로그인 후 `bindTutorialRepositoryToSession(true)` 가 **Composite** 를 켭니다 (`src/lib/storage/composite-tutorial-repository.ts`).

- **읽기**: 클라우드 우선, 성공 시 IndexedDB 캐시 갱신. 네트워크·401·5xx 는 로컬 캐시로 폴백.
- **쓰기**: 로컬 먼저 저장 후 클라우드 `POST`/`DELETE` 동기화 (일시적 오류는 로컬 유지).

게스트는 변경 없이 IndexedDB 전용 (`src/lib/storage/local-tutorial-repository.ts`).

---

## Phase 3-D: 로그인 직후 1회 백업 (IndexedDB → 클라우드)

### 동작

1. Google 로그인 직후, `localStorage` 키 **`sync-migrated-v1`** 이 `1` 이 아니면 자동 백업을 **한 번** 실행합니다 (`CloudBackupAutoRunner`).
2. IndexedDB 인덱스의 각 튜토리얼을 불러 `POST /api/tutorials` 로 업로드합니다 (스텝 WebP data URL → Worker → R2, 메타 → D1).
3. 성공 시(실패 항목 0개) `sync-migrated-v1=1` 을 저장해 **중복 자동 업로드를 막습니다**.
4. 실패 시 플래그를 쓰지 않으며, 다음 방문·페이지 로드 시 다시 시도하거나 헤더 **«클라우드에 백업»** 으로 수동 재시도할 수 있습니다 (토스트 진행 표시·재시도 액션).

구현: `src/lib/sync/cloud-backup.ts`, `src/lib/sync/migration-flags.ts`, `src/components/layout/cloud-backup.tsx`.

### ID 정책 (중복 방지)

- **로컬 `tutorial.id` 를 클라우드 ID로 그대로 유지**합니다. 별도 `idb id → cloud id` 매핑 테이블은 두지 않습니다.
- D1 `saveTutorial` 은 동일 ID가 본인 `user_id` 소유이면 **UPSERT**(제목·`updated_at`·스텝 전체 교체) 합니다.
- 스텝 ID도 유지하며 R2 키 `media/{userId}/{tutorialId}/{stepId}.webp` 와 일치합니다.

### 충돌 정책 v1: last-write-wins (`updatedAt`)

백업·수동 «클라우드에 백업» 시, 클라우드에 이미 같은 ID가 있으면:

| 조건 | 동작 |
|------|------|
| `cloud.updatedAt >= local.updatedAt` | 업로드 **생략** (클라우드가 최신 또는 동시간) |
| `local.updatedAt > cloud.updatedAt` | 로컬 본문으로 **덮어쓰기** (POST UPSERT) |

양방향 실시간 동기화·병합 UI는 이후 단계에서 확장할 수 있습니다. 당분간 정본은 로그인 사용자 **클라우드 목록(Composite 읽기)** 입니다.

### UI

- 헤더(로그인 시): **클라우드에 백업** 버튼
- 자동 백업: Sonner 토스트 (`백업 중 (n/m)`, 완료·실패·재시도)

### 개발자: 플래그 초기화

자동 백업을 다시 테스트하려면 DevTools → Application → Local Storage에서 `sync-migrated-v1` 삭제 후 다시 로그인합니다.

---

## Phase 3-E: 배포·검증 체크리스트

Phase 3 전체(동기화 API·Composite·로그인 백업)를 **Cloudflare 무료만**으로 프로덕션에 올린 뒤, 아래를 순서대로 확인합니다. Vercel·Supabase는 사용하지 않습니다.

**프로덕션 URL:** `https://stepguide.wogud32215.workers.dev`  
**Auth:** Auth.js v5 + Google · D1 `stepguide-auth` · 바인딩 `DB`  
**저장소 인터페이스:** `src/lib/storage/tutorial-repo.ts` → 로컬 `local-tutorial-repository` / 로그인 시 `composite-tutorial-repository` + `d1-tutorial-repository`

검증은 브라우저 E2E를 기준으로 합니다. API 상태는 `/api/auth/status` 만 참고하면 되며, 별도 diagnostics 엔드포인트는 두지 않습니다.

### A. 배포 전 — Wrangler R2 / D1 바인딩

`stepguide/wrangler.jsonc` 와 대시보드(Workers → stepguide → Settings → Bindings)가 아래와 **이름·대상이 일치**하는지 확인합니다.

| 바인딩 이름 | 종류 | 프로덕션 대상 | 코드에서 읽는 곳 |
|-------------|------|---------------|------------------|
| `DB` | D1 | 데이터베이스 **`stepguide-auth`** | `require-auth.ts`, `d1-tutorial-repository.ts` |
| `MEDIA` | R2 | 버킷 **`stepguide-media`** | 스텝 이미지 `put` / `get` |
| `AUTH_URL` (var) | 변수 | `https://stepguide.wogud32215.workers.dev` | OAuth 콜백 기준 URL |
| `AUTH_*` | Secret | Google OAuth + `AUTH_SECRET` | [auth-google.md](./auth-google.md) — **Build 변수만이 아니라 Worker Secret** |

- [ ] `d1_databases[].binding` = `DB`, `database_name` = `stepguide-auth`, `migrations_dir` = `migrations`
- [ ] `r2_buckets[].binding` = `MEDIA`, `bucket_name` = `stepguide-media` (없으면 `npx wrangler r2 bucket create stepguide-media`)
- [ ] `npm run db:migrate:remote` 로 `0003_tutorial_cloud_sync.sql` 포함 마이그레이션 적용 완료
- [ ] `npm run cf-typegen` 후 `cloudflare-env.d.ts` 에 `DB`, `MEDIA` 타입 반영 (선택·CI)
- [ ] Google OAuth 리디렉트 URI가 프로덕션 `AUTH_URL` 과 일치 ([auth-google.md](./auth-google.md))
- [ ] `npm run build:cf` 성공 후 `npm run deploy:cf` 또는 Git 파이프 `opennextjs-cloudflare build` + `deploy` ([deploy-cloudflare.md](./deploy-cloudflare.md))
- [ ] (선택) `wrangler deployments list` / 대시보드에서 최신 배포가 **Bindings** 에 `DB`, `MEDIA` 표시

**빠른 API 스모크 (세션 없음):**

```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  https://stepguide.wogud32215.workers.dev/api/tutorials
# 기대: 401
```

로그인 후 DevTools → Application → Cookies 에서 `authjs.session-token`(또는 `__Secure-authjs.session-token`) 으로 `GET /api/tutorials` 가 **200** + JSON 배열인지 확인 (상세 curl은 위 «수동 테스트» 참고).

---

### B. 검증 — 로그아웃(게스트): 튜토리얼 CRUD는 로컬만

게스트는 **IndexedDB(idb-keyval)** 전용이며 클라우드 API를 호출하지 않아야 합니다.

| 단계 | 기대 결과 |
|------|-----------|
| 시크릿/게스트 창에서 프로덕션 접속, **로그인하지 않음** | 홈·에디터·재생 정상 |
| 새 튜토리얼 생성·제목 수정·스텝 추가·삭제 | 목록에 반영, 새로고침 후에도 유지 (IndexedDB) |
| DevTools → **Network** 필터 `api/tutorials` | **요청 없음** (또는 로그인 유도 UI만, 동기화 API 미호출) |
| DevTools → **Application** → IndexedDB | StepGuide 관련 DB에 튜토리얼 데이터 존재 |
| `curl` 로 `GET/POST /api/tutorials` (쿠키 없음) | **401** |

- [ ] 게스트 CRUD 전 구간에서 `/api/tutorials` 호출 없음
- [ ] 게스트가 만든 데이터는 해당 브라우저 프로필에만 존재 (다른 기기·계정과 공유 안 됨)

---

### C. 검증 — A기기 저장 → 로그아웃 → B기기 로그인: 동일 목록·재생

**전제:** A·B는 **같은 Google 계정**. B는 처음 접속하는 브라우저/프로필(또는 IndexedDB·Local Storage 초기화)이면 클라우드 정본만 보는 시나리오에 가깝습니다.

**A기기 (로그인)**

1. Google 로그인.
2. 튜토리얼 1개 이상 생성 (스텝 2개 이상, 캡처 이미지·핫스팟·블러 포함 권장).
3. 제목을 구분 가능한 문자열로 저장 (예: `E2E-sync-날짜`).
4. 목록에 표시되고 재생(플레이어)이 끝까지 되는지 확인.
5. (선택) 헤더 **«클라우드에 백업»** 또는 로그인 직후 자동 백업 토스트가 성공했는지 확인.
6. DevTools → Network: `POST` 또는 이후 `GET /api/tutorials` 가 **200** 인지 확인.
7. **로그아웃** (세션 쿠키 제거 확인).

**B기기 (동일 계정 로그인)**

1. 다른 브라우저·시크릿 창·또는 IndexedDB 삭제 후 같은 URL 접속.
2. **같은 Google 계정**으로 로그인.
3. 홈 목록에 A에서 만든 튜토리얼·제목이 **동일하게** 보이는지 확인.
4. 재생: 모든 스텝 이미지·설명·핫스팟 동작이 A와 같아야 함.
5. B에서 제목만 수정 → A에 다시 로그인 후 목록/재생에 반영되면 Composite 쓰기·읽기 경로 정상 (선택 심화).

- [ ] B 목록 ⊇ A에서 생성한 튜토리얼 (ID·제목 일치)
- [ ] B 재생 시 스텝 수·이미지·핫스팟이 A와 동일
- [ ] A 로그아웃 후에도 클라우드 데이터는 유지 (`GET /api/tutorials` 로그인 시 200)

**실패 시 점검:** `MEDIA` 바인딩 누락(이미지 404), `db:migrate:remote` 미적용, Worker `AUTH_*` Secret 미설정, `sync-migrated-v1` 때문에 로컬만 남은 경우(B는 빈 IndexedDB면 Composite **클라우드 우선 읽기**로 목록이 채워져야 함).

---

### D. 검증 — 이미지·핫스팟: 창 리사이즈 후에도 오버레이 정렬

좌표는 **이미지 기준 0–100%** (`RectPercent`)로만 저장·전송됩니다. px 저장은 하지 않습니다.

| 단계 | 기대 결과 |
|------|-----------|
| 핫스팟·블러가 있는 스텝이 있는 튜토리얼 재생(또는 에디터 미리보기) | 박스가 클릭 대상과 겹침 |
| 브라우저 창 너비를 크게 줄였다 늘림 (반복) | 핫스팟·블러가 **이미지와 함께** 스케일, 상대 위치 유지 |
| 로그인 사용자: B기기에서도 동일 테스트 | 클라우드에서 받은 스텝도 동일 (R2 WebP + JSON 퍼센트) |
| (선택) DevTools → D1 / API 응답의 `hotspot` | `x`,`y`,`width`,`height` 가 대략 0–100 범위, px 단위 거대값 없음 |

- [ ] 데스크톱 넓은 창 ↔ 좁은 창에서 정렬 유지
- [ ] 모바일 뷰포트(DevTools device toolbar)에서도 스텝 이미지 wrapper 기준으로 오버레이 일치
- [ ] 업로드 이미지는 클라이언트 WebP(최대 너비 1440px, 품질 0.75); R2 객체는 `image/webp`

---

### E. Phase 3-E 완료 요약 (한 페이지 체크)

| # | 항목 | 완료 |
|---|------|:----:|
| 1 | Wrangler `DB` → `stepguide-auth`, `MEDIA` → `stepguide-media` | ☐ |
| 2 | `db:migrate:remote` + Auth Worker Secret + `deploy:cf` | ☐ |
| 3 | 게스트: CRUD 로컬만, `/api/tutorials` 미사용 | ☐ |
| 4 | A 저장 → 로그아웃 → B 동일 계정: 목록·재생 일치 | ☐ |
| 5 | 리사이즈 후 핫스팟·블러·이미지 정렬 | ☐ |

위 5항이 프로덕션 URL에서 모두 통과하면 Phase 3-E **배포·검증**을 완료한 것으로 봅니다. API·curl 상세는 본 문서 «수동 테스트», 인프라 공통 항목은 [deploy-cloudflare.md](./deploy-cloudflare.md) 를 따릅니다.

---

## 다음 단계

- 클라우드에서 로컬로 «가져오기» / 양방향 동기화 고도화

관련 타입: `src/types/tutorial.ts` (`RectPercent`, `Step`, `Tutorial`).
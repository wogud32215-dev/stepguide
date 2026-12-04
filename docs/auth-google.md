# Google 로그인 (Auth.js + D1)

StepGuide Phase 2: 게스트는 **IndexedDB** 그대로, 로그인은 **선택**(헤더 Google 버튼).

## 1. Cloudflare D1

```bash
cd stepguide
npx wrangler login
npx wrangler d1 create stepguide-auth
```

출력된 `database_id` 를 [`wrangler.jsonc`](../wrangler.jsonc) 의 `<D1_DATABASE_ID>` 자리에 넣습니다.

마이그레이션 (원격):

```bash
npm run db:migrate:remote
```

로컬 Workers 프리뷰용:

```bash
npm run db:migrate:local
```

첫 로그인 시 [`up()`](../src/lib/auth/route-handlers.ts) 도 테이블을 만들려고 시도합니다. 마이그레이션을 권장합니다.

**Workers 빌드**: 대시보드에서 이 Worker에 **D1 바인딩 `DB`** → `stepguide-auth` 가 연결돼 있어야 합니다 (`wrangler.jsonc`와 동일).

## 2. Cloudflare Secrets / Variables

| 이름 | 종류 | 설명 |
|------|------|------|
| `AUTH_SECRET` | Secret | `openssl rand -base64 32` 등 랜덤 문자열 |
| `AUTH_GOOGLE_ID` | Secret | GCP OAuth 클라이언트 ID |
| `AUTH_GOOGLE_SECRET` | Secret | GCP 클라이언트 시크릿 |
| `AUTH_URL` | Variable (**권장**) | `https://stepguide.wogud32215.workers.dev` |

Cloudflare **Secrets**는 빌드 시 번들에 포함되지 않습니다. Auth는 Worker `env`에서 읽습니다. Secrets 저장 후 **반드시 재배포**하세요.
| `NEXT_PUBLIC_SITE_URL` | Variable | 동일 URL (CORS·확장과 맞춤) |

로컬 개발 (`.dev.vars`, git에 비밀 넣지 말 것):

```
NEXTJS_ENV=development
AUTH_SECRET=개발용-긴랜덤문자열
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_URL=http://localhost:3000
```

## 3. Google Cloud Console

1. [Google Cloud Console](https://console.cloud.google.com/) → 프로젝트 → **APIs & Services** → **OAuth consent screen** (외부, 테스트 사용자에 본인 Gmail 추가)
2. **Credentials** → **Create OAuth client ID** → **Web application**
3. **Authorized redirect URIs**:
   - `https://stepguide.wogud32215.workers.dev/api/auth/callback/google`
   - 로컬: `http://localhost:3000/api/auth/callback/google`
4. Client ID / Secret 을 Cloudflare Secrets 에 저장

## 4. 배포 후 확인

1. 헤더 **Google 로그인** → 계정 선택 → 홈으로 돌아와 이름/아바타 표시
2. 로그아웃 후에도 **튜토리얼 목록(IndexedDB)** 이 그대로인지 확인 (게스트 모드 유지)
3. Phase 3 전까지 클라우드에 가이드를 올리지 **않음**

## 5. 문제 해결

| 증상 | 확인 |
|------|------|
| Configuration / redirect_uri_mismatch | GCP redirect URI 와 `AUTH_URL` 도메인 일치 |
| 로그인 직후 500 | D1 `DB` 바인딩, 마이그레이션, Secrets |
| 로컬만 안 됨 | `.dev.vars` 의 `AUTH_*`, `npx wrangler login` |
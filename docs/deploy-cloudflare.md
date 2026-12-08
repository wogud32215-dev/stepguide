# StepGuide — Cloudflare Pages(Workers) 배포 가이드

StepGuide는 **[@opennextjs/cloudflare](https://opennext.js.org/cloudflare/get-started)** 로 빌드한 뒤 Cloudflare **Workers + 정적 Assets** 로 서빙됩니다. (대시보드에서는 Workers / Pages 통합 빌드 UI를 사용합니다.)

Vercel·Supabase는 사용하지 않습니다. 확장 프로그램 릴레이는 **Workers KV** (`EXTENSION_RELAY`) 를 사용합니다.

---

## 사전 준비

- [Cloudflare](https://dash.cloudflare.com) 계정 (무료 플랜)
- Node.js 20+
- Git 저장소 (GitHub / GitLab 권장)

---

## 1. KV 네임스페이스 (EXTENSION_RELAY)

Chrome 확장 → `/api/extension/step` POST와 `/record` 폴링이 **같은 세션 데이터**를 보려면 KV가 필요합니다.

```bash
cd stepguide
npx wrangler login
npx wrangler kv namespace create EXTENSION_RELAY
npx wrangler kv namespace create EXTENSION_RELAY --preview
```

명령 출력의 **id** / **preview id** 를 복사해 루트 `wrangler.jsonc` 의 `kv_namespaces` 에 넣습니다.

```jsonc
"kv_namespaces": [
  {
    "binding": "EXTENSION_RELAY",
    "id": "프로덕션_id",
    "preview_id": "프리뷰_id"
  }
]
```

`binding` 이름은 코드의 `env.EXTENSION_RELAY` 와 **반드시 동일**해야 합니다.

타입 갱신 (선택):

```bash
npm run cf-typegen
```

---

## 2. 로컬 개발

```bash
npm install
npm run dev
```

- 튜토리얼 데이터: 브라우저 **IndexedDB** (로컬 우선).
- `next.config.ts` 의 `initOpenNextCloudflareForDev()` 로 로컬에서도 Wrangler 바인딩(KV) 시뮬레이션이 가능합니다.
- `.dev.vars` 에 `NEXTJS_ENV=development` 가 있습니다.

Workers 런타임에 가깝게 보려면:

```bash
npm run preview:cf
```

---

## 3. 빌드 명령 정리

| 스크립트 | 용도 |
|----------|------|
| `npm run build` | 표준 **Next.js** 프로덕션 빌드 (CI·타입 검증용) |
| `npm run build:cf` | OpenNext → `.open-next` (Cloudflare 배포용) |
| `npm run deploy:cf` | 로컬에서 빌드 후 `wrangler deploy` |
| `npm run preview:cf` | 로컬 Workers 미리보기 |
| `npm run cf-typegen` | `cloudflare-env.d.ts` 생성 |
| `npm run db:migrate:local` | D1 로컬 마이그레이션 (`stepguide-auth`) |
| `npm run db:migrate:remote` | D1 프로덕션 마이그레이션 |

Cloudflare 쪽 **빌드**는 `npm run build:cf` (=`opennextjs-cloudflare build`) 를 사용합니다. 내부에서 `next build` 가 실행됩니다.

---

## 4. Git 저장소 연결 (Workers Builds / Pages)

1. Cloudflare 대시보드 → **Workers & Pages** → **Create**
2. **Connect to Git** 으로 저장소 선택
3. **프로젝트 루트**: 저장소 루트가 `stepguide/` 인 경우  
   - 루트 디렉터리를 `stepguide` 로 지정하거나  
   - 모노레포면 별도 프로젝트로 `stepguide` 만 연결
4. **Build command** (⚠️ `npm run build` 만 쓰면 Workers에서 500 — OpenNext 필수):

   ```bash
   npm ci && npm run build:cf
   ```

5. **Deploy command** (필드가 있으면 **반드시** 설정):

   ```bash
   npx opennextjs-cloudflare deploy
   ```

   Deploy 없이 `next build`만 하면 `.open-next/worker.js` 가 갱신되지 않아 **Internal Server Error** 가 납니다.

6. **Node.js 버전**: 20 이상

배포 시 사용하는 설정 파일은 저장소의 **`wrangler.jsonc`** 입니다. 대시보드에서 KV를 따로 붙일 때도 바인딩 이름 `EXTENSION_RELAY` 로 맞춥니다.

---

## 5. 환경 변수 (env)

| 변수 | 노출 | 설명 |
|------|------|------|
| `NEXTJS_ENV` | Workers 빌드 | `production` 권장. Next `.env.production` 로딩에 사용 ([OpenNext 문서](https://opennext.js.org/cloudflare/get-started)) |
| `NEXT_PUBLIC_SITE_URL` | 빌드·API | 공개 사이트 URL (슬래시 없이). 예: `https://stepguide.wogud32215.workers.dev` — `/api/extension/step` CORS·확장 팝업 기본값과 맞출 것 |
| `NEXT_PUBLIC_EXTENSION_POLL_MS` | 클라이언트 | `/record` 확장 폴링 간격(ms). **미설정 시 프로덕션 500ms**, 개발 200ms. 200 이상 권장 |

Cloudflare 빌드 설정 → **Environment variables** 에 추가합니다.

**Workers KV**(`EXTENSION_RELAY`)는 env 문자열이 아니라 **`wrangler.jsonc` 바인딩**으로 연결합니다.

**Google OAuth·D1 Auth** 는 [auth-google.md](./auth-google.md) 를 참고합니다. **클라우드 동기화용 R2·D1 튜토리얼 테이블** 은 [cloud-sync.md](./cloud-sync.md) (버킷 생성, `MEDIA` 바인딩, `npm run db:migrate:remote`).

로컬 전용:

- `.dev.vars` — Wrangler 로컬/프리뷰용 (비밀 없음, 저장소에 커밋 가능)
- `.env.local` — `next dev`용 (gitignore)

---

## 6. 커스텀 도메인

1. Workers & Pages → 해당 프로젝트 → **Settings** → **Domains & Routes**
2. **Custom domain** 추가 후 DNS 안내에 따라 CNAME/네임서버 설정
3. Chrome 확장 팝업의 **StepGuide 주소**를 `https://your-domain.example` 으로 저장

HTTPS는 Cloudflare가 자동 처리합니다.

---

## 7. 배포 후 체크리스트

- [ ] `wrangler.jsonc` 에 실제 KV `id` / `preview_id` 입력
- [ ] (동기화 사용 시) R2 `stepguide-media` + `npm run db:migrate:remote` ([cloud-sync.md](./cloud-sync.md))
- [ ] Git 빌드가 `opennextjs-cloudflare build` 로 성공
- [ ] `GET /api/extension/step?session=…` 이 빈 배열이 아닌 응답 (확장 POST 후)
- [ ] `/record?mode=extension&session=…` 에서 스텝이 쌓이는지 확인
- [ ] `NEXT_PUBLIC_SITE_URL` = 배포 URL (예: `https://stepguide.wogud32215.workers.dev`)
- [ ] 확장 프로그램 StepGuide URL = 배포 도메인 ([extension/README.md](../extension/README.md) 프로덕션 E2E)
- [ ] (선택) `NEXT_PUBLIC_EXTENSION_POLL_MS=500` 설정

---

## 8. CLI로만 배포할 때

```bash
# wrangler.jsonc 의 KV id 를 채운 뒤
npm run deploy:cf
```

---

## 9. R2 (스텝 이미지, 선택 동기화)

로그인 사용자 클라우드 동기화용 버킷 **`stepguide-media`**, 바인딩 **`MEDIA`**. 상세 절차는 [cloud-sync.md](./cloud-sync.md).

```bash
npx wrangler r2 bucket create stepguide-media
```

---

## 10. 무료 플랜 참고

- Workers + KV + D1 + R2 무료 한도 내에서 운영 ([Cloudflare 요금표](https://developers.cloudflare.com/workers/platform/pricing/) 참고)
- OpenNext용 R2 증분 캐시는 **설정하지 않음**

---

## 문제 해결

| 증상 | 확인 |
|------|------|
| POST 성공인데 폴링이 비어 있음 | KV 바인딩 누락/이름 불일치, 또는 로컬 메모리 스토어만 쓰는 경우 (멀티 인스턴스) |
| `getCloudflareContext` 오류 | `export const dynamic = "force-dynamic"` 인 API 확인, OpenNext 1.3+ |
| 빌드만 실패 | 로컬에서 `npm run build` 로 Next 오류 분리 후 `npm run build:cf` 재시도 |
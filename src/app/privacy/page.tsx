import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://stepguide.wogud32215.workers.dev";

/** 스토어 제출 전 연락처 — 본인 이메일로 바꾸세요. */
const CONTACT_EMAIL = "privacy@example.com";

export const metadata: Metadata = {
  title: "개인정보 처리방침 — StepGuide",
  description: "StepGuide 및 StepGuide Recorder 확장 프로그램의 개인정보 처리 안내",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← 홈으로
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          개인정보 처리방침
        </h1>
        <p className="text-sm text-muted-foreground">
          최종 갱신일: 2026년 12월 4일
        </p>
      </div>

      <p className="text-sm leading-relaxed">
        StepGuide(서비스)와 Chrome 확장 StepGuide Recorder(확장)는 사용자가 웹
        화면을 단계별 가이드로 만드는 도구입니다. 본 방침은 이용 시 어떤
        데이터가 처리되는지 설명합니다.
      </p>

      <Section title="1. 수집·처리하는 정보">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-foreground">녹화 시 화면 이미지</strong>:
            확장이 데모 중인 탭의 스크린샷을 캡처합니다.
          </li>
          <li>
            <strong className="text-foreground">클릭 위치(핫스팟)</strong>: 클릭
            요소 기준 좌표(이미지 대비 백분율)를 저장합니다.
          </li>
          <li>
            <strong className="text-foreground">일시적 릴레이 데이터</strong>:
            녹화 세션 동안 서버(Workers KV)에 최대 약 24시간 보관 후 자동
            삭제됩니다.
          </li>
          <li>
            <strong className="text-foreground">튜토리얼 본문</strong>: 기본적으로
            브라우저 IndexedDB에만 저장됩니다(현재 로그인·클라우드 동기화 없음).
          </li>
        </ul>
        <p>
          <strong className="text-foreground">Google 로그인(선택)</strong> 시
          이름·이메일·프로필 사진은 Auth.js를 통해 Cloudflare D1에 OAuth 계정
          연동용으로 저장됩니다. 로그인하지 않아도 게스트로 이용할 수
          있습니다.
        </p>
      </Section>

      <Section title="2. 전송 대상">
        <p>
          확장은 사용자가 지정한 StepGuide 주소(기본{" "}
          <a
            className="text-primary underline-offset-4 hover:underline"
            href={SITE_URL}
          >
            {SITE_URL}
          </a>
          )로만 전송합니다. 운영은 Cloudflare Workers를 사용합니다.
        </p>
      </Section>

      <Section title="3. 이용 목적">
        <ul className="list-disc space-y-1 pl-5">
          <li>녹화 스텝의 편집·재생</li>
          <li>확장과 웹 앱 간 스텝 전달</li>
          <li>서비스 안정성·오용 방지</li>
        </ul>
      </Section>

      <Section title="4. 보관 기간">
        <ul className="list-disc space-y-1 pl-5">
          <li>릴레이: 약 24시간 후 삭제</li>
          <li>IndexedDB: 사용자 삭제 또는 브라우저 데이터 삭제 시까지</li>
        </ul>
        <p>향후 클라우드 동기화 도입 시 본 방침을 갱신합니다.</p>
      </Section>

      <Section title="5. 제3자 제공">
        <p>
          법령 요구를 제외하고 데이터를 판매하거나 마케팅 목적으로 제공하지
          않습니다.
        </p>
      </Section>

      <Section title="6. 사용자 권리">
        <p>
          앱에서 튜토리얼을 삭제하거나 브라우저 사이트 데이터를 지우면 로컬
          가이드가 제거됩니다.
        </p>
      </Section>

      <Section title="7. 문의">
        <p>
          <a
            className="text-primary underline-offset-4 hover:underline"
            href={`mailto:${CONTACT_EMAIL}`}
          >
            {CONTACT_EMAIL}
          </a>
        </p>
      </Section>
    </article>
  );
}
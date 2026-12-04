import { StartActions } from "@/components/home/start-actions";
import { TutorialList } from "@/components/home/tutorial-list";

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            새 튜토리얼 만들기
          </h1>
          <p className="text-sm text-muted-foreground">
            로그인 없이 이 브라우저(IndexedDB)에만 저장됩니다. Google
            로그인은 선택이며, 클라우드 동기화는 추후 제공됩니다.
          </p>
        </div>
        <StartActions />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight">내 튜토리얼</h2>
        <TutorialList />
      </section>
    </div>
  );
}

"use client";

import Link from "next/link";
import { LayersIcon, PencilIcon, PlayIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { useTutorialStore } from "@/store/useTutorialStore";
import type { TutorialSummary } from "@/types/tutorial";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function TutorialCard({ summary }: { summary: TutorialSummary }) {
  const deleteTutorial = useTutorialStore((s) => s.deleteTutorial);

  async function handleDelete() {
    if (!window.confirm(`"${summary.title}" 튜토리얼을 삭제할까요?`)) return;
    await deleteTutorial(summary.id);
    toast.success("튜토리얼을 삭제했습니다.");
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-xl bg-card text-sm ring-1 ring-foreground/10">
      <Link
        href={`/edit/${summary.id}`}
        aria-label={`${summary.title} 편집`}
        className="relative block aspect-video bg-muted"
      >
        {summary.coverImageDataUrl ? (
          // data URL이라 next/image 최적화 대상이 아님
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={summary.coverImageDataUrl}
            alt=""
            className="absolute inset-0 size-full object-cover object-top"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-muted-foreground">
            스텝 없음
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="truncate font-medium" title={summary.title}>
          {summary.title}
        </h3>
        <p className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <LayersIcon className="size-3.5" />
            {summary.stepCount}개 스텝
          </span>
          <span>{dateFormat.format(summary.updatedAt)}</span>
        </p>
      </div>

      <div className="flex items-center gap-1 border-t bg-muted/50 px-3 py-2">
        <Link
          href={`/edit/${summary.id}`}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <PencilIcon />
          편집
        </Link>
        {summary.stepCount > 0 && (
          <Link
            href={`/play/${summary.id}`}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <PlayIcon />
            재생
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="ml-auto text-muted-foreground hover:text-destructive"
          aria-label="삭제"
          onClick={handleDelete}
        >
          <Trash2Icon />
        </Button>
      </div>
    </article>
  );
}

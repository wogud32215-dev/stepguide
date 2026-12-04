"use client";

import Link from "next/link";
import { PencilIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PlayHeaderProps {
  tutorialId: string;
  title: string;
  current: number;
  total: number;
  completed: boolean;
}

export function PlayHeader({
  tutorialId,
  title,
  current,
  total,
  completed,
}: PlayHeaderProps) {
  const displayCurrent = completed ? total : Math.min(current + 1, total);
  const progress = total > 0 ? (displayCurrent / total) * 100 : 0;

  return (
    <header className="sticky top-14 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold tracking-tight">
              {title}
            </h1>
          </div>
          <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
            {displayCurrent} / {total}
          </span>
          <Link
            href={`/edit/${tutorialId}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <PencilIcon />
            편집으로 돌아가기
          </Link>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full bg-primary transition-[width] duration-300",
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </header>
  );
}
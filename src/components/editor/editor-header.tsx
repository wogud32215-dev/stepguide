"use client";

import Link from "next/link";
import { CloudCheckIcon, Loader2Icon, PlayIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface EditorHeaderProps {
  tutorialId: string;
  title: string;
  saveStatus: "saved" | "saving";
  onTitleChange: (title: string) => void;
}

export function EditorHeader({
  tutorialId,
  title,
  saveStatus,
  onTitleChange,
}: EditorHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
      <Input
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        className="min-w-[12rem] max-w-md flex-1 text-base font-semibold"
        aria-label="튜토리얼 제목"
      />
      <div
        className={cn(
          "flex items-center gap-1.5 text-sm text-muted-foreground",
          saveStatus === "saving" && "text-foreground",
        )}
      >
        {saveStatus === "saving" ? (
          <Loader2Icon className="size-4 animate-spin" />
        ) : (
          <CloudCheckIcon className="size-4 text-emerald-600" />
        )}
        {saveStatus === "saving" ? "저장 중…" : "저장됨"}
      </div>
      <Link
        href={`/play/${tutorialId}`}
        className={buttonVariants({ variant: "outline" })}
      >
        <PlayIcon />
        미리보기 (Play)
      </Link>
    </header>
  );
}
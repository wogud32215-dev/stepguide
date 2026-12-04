import Link from "next/link";
import { FootprintsIcon, PlusIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <FootprintsIcon className="size-5 text-primary" />
          StepGuide
        </Link>
        <Link href="/record" className={buttonVariants({ size: "sm" })}>
          <PlusIcon />
          새 튜토리얼
        </Link>
      </div>
    </header>
  );
}

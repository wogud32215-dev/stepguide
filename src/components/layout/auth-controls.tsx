"use client";

import Image from "next/image";
import { signIn, signOut, useSession } from "next-auth/react";

import { CloudBackupButton } from "@/components/layout/cloud-backup";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AuthControls() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <span className="text-sm text-muted-foreground" aria-hidden>
        …
      </span>
    );
  }

  if (!session?.user) {
    return (
      <button
        type="button"
        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        onClick={() => signIn("google")}
      >
        Google 로그인
      </button>
    );
  }

  const { user } = session;
  return (
    <div className="flex items-center gap-2">
      <CloudBackupButton />
      {user.image ? (
        <Image
          src={user.image}
          alt=""
          width={28}
          height={28}
          className="size-7 rounded-full"
          unoptimized
        />
      ) : null}
      <span className="hidden max-w-32 truncate text-sm text-muted-foreground sm:inline">
        {user.name ?? user.email}
      </span>
      <button
        type="button"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        onClick={() => signOut()}
      >
        로그아웃
      </button>
    </div>
  );
}
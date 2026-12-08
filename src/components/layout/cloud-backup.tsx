"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { buttonVariants } from "@/components/ui/button";
import { backupLocalTutorialsToCloud } from "@/lib/sync/cloud-backup";
import {
  isAutoCloudMigrationDone,
  markAutoCloudMigrationDone,
} from "@/lib/sync/migration-flags";
import { cn } from "@/lib/utils";
import { useTutorialStore } from "@/store/useTutorialStore";

const TOAST_ID = "cloud-backup";

/** React Strict Mode 이중 effect 방지 */
let autoMigrationInFlight = false;

async function runCloudBackupWithToast(options: {
  markAutoOnSuccess?: boolean;
}): Promise<boolean> {
  toast.loading("클라우드 백업 준비 중…", { id: TOAST_ID });

  try {
    const result = await backupLocalTutorialsToCloud({
      onProgress: ({ current, total, title }) => {
        const label = title ? `: ${title}` : "";
        toast.loading(`백업 중 (${current}/${total})${label}`, { id: TOAST_ID });
      },
    });

    if (result.failed.length === 0) {
      if (options.markAutoOnSuccess) {
        markAutoCloudMigrationDone();
      }
      if (result.uploaded > 0) {
        await useTutorialStore.getState().init({ force: true });
      }
      toast.success(
        `백업 완료 — 업로드 ${result.uploaded}개, 건너뜀 ${result.skipped}개`,
        { id: TOAST_ID },
      );
      return true;
    }

    toast.error(
      `백업 실패 ${result.failed.length}개 — 다시 시도해 주세요.`,
      {
        id: TOAST_ID,
        action: {
          label: "재시도",
          onClick: () => {
            void runCloudBackupWithToast(options);
          },
        },
      },
    );
    return false;
  } catch {
    toast.error("클라우드 백업에 실패했습니다.", {
      id: TOAST_ID,
      action: {
        label: "재시도",
        onClick: () => {
          void runCloudBackupWithToast(options);
        },
      },
    });
    return false;
  }
}

/** 로그인 직후 1회: IndexedDB → 클라우드 자동 백업 (`sync-migrated-v1`). */
export function CloudBackupAutoRunner() {
  const { status } = useSession();

  useEffect(() => {
    if (status !== "authenticated") return;
    if (isAutoCloudMigrationDone()) return;
    if (autoMigrationInFlight) return;
    autoMigrationInFlight = true;

    void runCloudBackupWithToast({ markAutoOnSuccess: true })
      .finally(() => {
        autoMigrationInFlight = false;
      })
      .then(() => useTutorialStore.getState().init({ force: true }));
  }, [status]);

  return null;
}

export function CloudBackupButton() {
  const { status } = useSession();
  const [busy, setBusy] = useState(false);

  const onBackup = useCallback(() => {
    if (busy) return;
    setBusy(true);
    void runCloudBackupWithToast({ markAutoOnSuccess: false }).finally(() => {
      setBusy(false);
    });
  }, [busy]);

  if (status !== "authenticated") return null;

  return (
    <button
      type="button"
      disabled={busy}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      onClick={onBackup}
    >
      {busy ? "백업 중…" : "클라우드에 백업"}
    </button>
  );
}
"use client";

import { useSession } from "next-auth/react";
import { useEffect, useRef } from "react";

import { bindTutorialRepositoryToSession } from "@/lib/storage/tutorial-repository-client";
import {
  isAutoCloudMigrationDone,
} from "@/lib/sync/migration-flags";
import { useTutorialStore } from "@/store/useTutorialStore";

export function StoreHydrator() {
  const { status } = useSession();
  const init = useTutorialStore((s) => s.init);
  const prevAuthenticatedRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (status === "loading") return;

    const authenticated = status === "authenticated";
    const authModeChanged = prevAuthenticatedRef.current !== authenticated;
    prevAuthenticatedRef.current = authenticated;

    bindTutorialRepositoryToSession(authenticated);

    // 로그인 직후 자동 백업이 목록을 읽기 전에 cloud loadIndex가 로컬 index 를 비우지 않도록,
    // 첫 마이그레이션 전에는 init 을 잠시 미룬다 (CloudBackupAutoRunner 가 백업 후 init).
    if (
      authenticated &&
      authModeChanged &&
      !isAutoCloudMigrationDone()
    ) {
      return;
    }

    void init(authModeChanged ? { force: true } : undefined);
  }, [status, init]);

  return null;
}
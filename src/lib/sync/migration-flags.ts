/** 로그인 직후 자동 IndexedDB → 클라우드 1회 업로드 완료 여부 */
export const SYNC_MIGRATED_V1_KEY = "sync-migrated-v1";

export function isAutoCloudMigrationDone(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(SYNC_MIGRATED_V1_KEY) === "1";
  } catch {
    return true;
  }
}

export function markAutoCloudMigrationDone(): void {
  try {
    localStorage.setItem(SYNC_MIGRATED_V1_KEY, "1");
  } catch {
    // ignore quota / private mode
  }
}
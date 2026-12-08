"use client";

import type { TutorialSummary } from "@/types/tutorial";

import { createCloudTutorialRepository } from "@/lib/storage/cloud-tutorial-repository";
import { getLocalTutorialRepository } from "@/lib/storage/tutorial-repository-client";

export type CloudBackupProgress = {
  current: number;
  total: number;
  title?: string;
};

export type CloudBackupFailure = { id: string; title: string; error: string };

export type CloudBackupResult = {
  uploaded: number;
  skipped: number;
  failed: CloudBackupFailure[];
};

function cloudWinsConflict(
  local: TutorialSummary,
  cloud: TutorialSummary | undefined,
): boolean {
  if (!cloud) return false;
  return cloud.updatedAt >= local.updatedAt;
}

/**
 * IndexedDB 튜토리얼을 클라우드(D1+R2)로 업로드한다.
 * ID 정책: 로컬 tutorial.id 를 클라우드에 그대로 사용 (별도 매핑 테이블 없음).
 * 충돌 v1: updatedAt 기준 last-write-wins — 클라우드가 같거나 더 최신이면 업로드 생략.
 */
export async function backupLocalTutorialsToCloud(options?: {
  onProgress?: (progress: CloudBackupProgress) => void;
}): Promise<CloudBackupResult> {
  const local = getLocalTutorialRepository();
  const cloud = createCloudTutorialRepository();

  const summaries = await local.loadIndex();
  const total = summaries.length;

  let cloudById = new Map<string, TutorialSummary>();
  try {
    const cloudList = await cloud.loadIndex();
    cloudById = new Map(cloudList.map((s) => [s.id, s]));
  } catch {
    // 오프라인 등: 충돌 비교 없이 업로드 시도 (실패는 failed에 기록)
  }

  const result: CloudBackupResult = { uploaded: 0, skipped: 0, failed: [] };

  for (let i = 0; i < summaries.length; i++) {
    const summary = summaries[i];
    options?.onProgress?.({
      current: i + 1,
      total,
      title: summary.title,
    });

    if (cloudById.size > 0 && cloudWinsConflict(summary, cloudById.get(summary.id))) {
      result.skipped += 1;
      continue;
    }

    const tutorial = await local.loadTutorial(summary.id);
    if (!tutorial) {
      result.failed.push({
        id: summary.id,
        title: summary.title,
        error: "로컬에서 튜토리얼을 읽을 수 없습니다",
      });
      continue;
    }

    try {
      await cloud.saveTutorial(tutorial);
      result.uploaded += 1;
      cloudById.set(summary.id, {
        ...summary,
        updatedAt: tutorial.updatedAt,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "알 수 없는 오류";
      result.failed.push({ id: summary.id, title: summary.title, error: message });
    }
  }

  return result;
}
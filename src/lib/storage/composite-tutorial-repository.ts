import type { Tutorial, TutorialSummary } from "@/types/tutorial";

import { CloudTutorialRepositoryError } from "@/lib/storage/cloud-tutorial-repository";
import type { LocalTutorialRepository } from "@/lib/storage/local-tutorial-repository";
import {
  sortSummaries,
  type TutorialRepository,
} from "@/lib/storage/tutorial-repo";

function mergeSummaries(
  cloud: TutorialSummary[],
  local: TutorialSummary[],
): TutorialSummary[] {
  const byId = new Map<string, TutorialSummary>();
  for (const s of local) byId.set(s.id, s);
  for (const s of cloud) {
    const prev = byId.get(s.id);
    if (!prev || s.updatedAt >= prev.updatedAt) byId.set(s.id, s);
  }
  return sortSummaries([...byId.values()]);
}

function shouldFallbackRead(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error instanceof CloudTutorialRepositoryError) {
    return (
      error.status === 401 ||
      error.status === 408 ||
      error.status === 429 ||
      error.status >= 500
    );
  }
  return false;
}

function isTransientCloudError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error instanceof CloudTutorialRepositoryError) {
    return (
      error.status === 408 ||
      error.status === 429 ||
      error.status >= 500
    );
  }
  return false;
}

/**
 * 로그인 사용자: 클라우드가 정본, IndexedDB는 목록·본문 캐시(오프라인·응답 속도).
 * 네트워크/API 실패 시 읽기는 로컬 캐시로 폴백한다.
 */
export function createCompositeTutorialRepository(
  local: LocalTutorialRepository,
  cloud: TutorialRepository,
): TutorialRepository {
  async function cacheTutorial(tutorial: Tutorial) {
    await local.saveTutorial(tutorial);
  }

  async function cacheIndexFromCloud(summaries: TutorialSummary[]) {
    await local.replaceIndex(summaries);
  }

  return {
    async loadIndex() {
      const localList = await local.loadIndex();
      try {
        const cloudList = await cloud.loadIndex();
        // 클라우드가 비었을 때 replaceIndex([]) 하면 로컬 목록이 사라져 자동 백업이 실패한다.
        if (cloudList.length === 0 && localList.length > 0) {
          return localList;
        }
        const merged =
          cloudList.length === 0
            ? localList
            : mergeSummaries(cloudList, localList);
        await cacheIndexFromCloud(merged);
        return merged;
      } catch (error) {
        if (!shouldFallbackRead(error)) throw error;
        console.warn("[stepguide] cloud loadIndex failed, using local cache", error);
        return localList;
      }
    },

    async loadTutorial(id) {
      try {
        const tutorial = await cloud.loadTutorial(id);
        if (tutorial) await cacheTutorial(tutorial);
        return tutorial;
      } catch (error) {
        if (!shouldFallbackRead(error)) throw error;
        console.warn(
          `[stepguide] cloud loadTutorial(${id}) failed, using local cache`,
          error,
        );
        return local.loadTutorial(id);
      }
    },

    async saveTutorial(tutorial) {
      await local.saveTutorial(tutorial);
      try {
        await cloud.saveTutorial(tutorial);
      } catch (error) {
        if (!isTransientCloudError(error)) throw error;
        console.warn("[stepguide] cloud saveTutorial failed; kept local copy", error);
      }
    },

    async deleteTutorial(id) {
      await local.deleteTutorial(id);
      try {
        await cloud.deleteTutorial(id);
      } catch (error) {
        if (!isTransientCloudError(error)) throw error;
        console.warn("[stepguide] cloud deleteTutorial failed; removed locally", error);
      }
    },
  };
}
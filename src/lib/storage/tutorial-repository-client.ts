"use client";

import { createCloudTutorialRepository } from "@/lib/storage/cloud-tutorial-repository";
import { createCompositeTutorialRepository } from "@/lib/storage/composite-tutorial-repository";
import { createLocalTutorialRepository } from "@/lib/storage/local-tutorial-repository";
import type { TutorialRepository } from "@/lib/storage/tutorial-repo";

const localSingleton = createLocalTutorialRepository();

let activeRepository: TutorialRepository = localSingleton;

/**
 * 게스트: IndexedDB 전용(기존과 동일 경로).
 * 로그인: Composite(클라우드 정본 + 로컬 캐시).
 */
export function resolveTutorialRepository(
  authenticated: boolean,
): TutorialRepository {
  if (!authenticated) return localSingleton;
  return createCompositeTutorialRepository(
    localSingleton,
    createCloudTutorialRepository(),
  );
}

export function getTutorialRepository(): TutorialRepository {
  return activeRepository;
}

export function setTutorialRepository(repo: TutorialRepository): void {
  activeRepository = repo;
}

export function bindTutorialRepositoryToSession(authenticated: boolean): void {
  setTutorialRepository(resolveTutorialRepository(authenticated));
}

/** IndexedDB 전용 싱글톤 (클라우드 백업·마이그레이션용). */
export function getLocalTutorialRepository() {
  return localSingleton;
}

/** 세션에 바인딩된 활성 repository (`getTutorialRepository`와 동일 인스턴스). */
export const tutorialRepository: TutorialRepository = {
  loadIndex: () => getTutorialRepository().loadIndex(),
  loadTutorial: (id) => getTutorialRepository().loadTutorial(id),
  saveTutorial: (tutorial) => getTutorialRepository().saveTutorial(tutorial),
  deleteTutorial: (id) => getTutorialRepository().deleteTutorial(id),
};
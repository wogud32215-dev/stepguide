import type { Tutorial, TutorialSummary } from "@/types/tutorial";

export interface TutorialRepository {
  loadIndex(): Promise<TutorialSummary[]>;
  loadTutorial(id: string): Promise<Tutorial | undefined>;
  /** tutorial:{id} 문서와 index 요약을 한 트랜잭션에서 함께 갱신한다. */
  saveTutorial(tutorial: Tutorial): Promise<void>;
  deleteTutorial(id: string): Promise<void>;
}

export function toSummary(tutorial: Tutorial): TutorialSummary {
  return {
    id: tutorial.id,
    title: tutorial.title,
    createdAt: tutorial.createdAt,
    updatedAt: tutorial.updatedAt,
    stepCount: tutorial.steps.length,
    coverImageDataUrl: tutorial.steps[0]?.imageDataUrl ?? null,
  };
}

export function sortSummaries(list: TutorialSummary[]): TutorialSummary[] {
  return [...list].sort((a, b) => b.updatedAt - a.updatedAt);
}

export type { D1TutorialRepositoryDeps } from "@/lib/storage/d1-tutorial-repository";
export { createD1TutorialRepository } from "@/lib/storage/d1-tutorial-repository";
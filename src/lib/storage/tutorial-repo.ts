import {
  createStore,
  get,
  promisifyRequest,
  type UseStore,
} from "idb-keyval";

import type { Tutorial, TutorialSummary } from "@/types/tutorial";

export interface TutorialRepository {
  loadIndex(): Promise<TutorialSummary[]>;
  loadTutorial(id: string): Promise<Tutorial | undefined>;
  /** tutorial:{id} 문서와 index 요약을 한 트랜잭션에서 함께 갱신한다. */
  saveTutorial(tutorial: Tutorial): Promise<void>;
  deleteTutorial(id: string): Promise<void>;
}

const INDEX_KEY = "index";
const tutorialKey = (id: string) => `tutorial:${id}`;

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

/** index 키를 같은 트랜잭션 안에서 읽고 고쳐 쓴다. */
function updateIndexInTx(
  store: IDBObjectStore,
  updater: (list: TutorialSummary[]) => TutorialSummary[],
) {
  const req = store.get(INDEX_KEY);
  req.onsuccess = () => {
    const current = (req.result as TutorialSummary[] | undefined) ?? [];
    store.put(sortSummaries(updater(current)), INDEX_KEY);
  };
}

export function createIdbTutorialRepository(): TutorialRepository {
  // createStore는 첫 요청 시점에만 IndexedDB를 연다 (SSR 안전).
  const store: UseStore = createStore("stepguide", "kv");

  return {
    async loadIndex() {
      const list = await get<TutorialSummary[]>(INDEX_KEY, store);
      return sortSummaries(list ?? []);
    },

    loadTutorial(id) {
      return get<Tutorial>(tutorialKey(id), store);
    },

    saveTutorial(tutorial) {
      const summary = toSummary(tutorial);
      return store("readwrite", (s) => {
        s.put(tutorial, tutorialKey(tutorial.id));
        updateIndexInTx(s, (list) => [
          summary,
          ...list.filter((item) => item.id !== tutorial.id),
        ]);
        return promisifyRequest(s.transaction);
      });
    },

    deleteTutorial(id) {
      return store("readwrite", (s) => {
        s.delete(tutorialKey(id));
        updateIndexInTx(s, (list) => list.filter((item) => item.id !== id));
        return promisifyRequest(s.transaction);
      });
    },
  };
}

export const tutorialRepository: TutorialRepository =
  createIdbTutorialRepository();

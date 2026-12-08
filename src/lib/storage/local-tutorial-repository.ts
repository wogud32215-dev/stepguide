import {
  createStore,
  get,
  promisifyRequest,
  set,
  type UseStore,
} from "idb-keyval";

import type { Tutorial, TutorialSummary } from "@/types/tutorial";

import {
  sortSummaries,
  toSummary,
  type TutorialRepository,
} from "@/lib/storage/tutorial-repo";

const INDEX_KEY = "index";
const tutorialKey = (id: string) => `tutorial:${id}`;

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

export type LocalTutorialRepository = TutorialRepository & {
  /** 목록 캐시만 갱신 (클라우드 index 동기화용). */
  replaceIndex(summaries: TutorialSummary[]): Promise<void>;
};

export function createLocalTutorialRepository(): LocalTutorialRepository {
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

    replaceIndex(summaries) {
      return set(INDEX_KEY, sortSummaries(summaries), store);
    },
  };
}

/** @deprecated Use `createLocalTutorialRepository` */
export const createIdbTutorialRepository = createLocalTutorialRepository;
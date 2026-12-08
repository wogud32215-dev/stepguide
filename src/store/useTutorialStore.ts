import { toast } from "sonner";
import { create } from "zustand";

import { clampRect } from "@/lib/geometry";
import { createId } from "@/lib/id";
import { getTutorialRepository } from "@/lib/storage/tutorial-repository-client";
import { sortSummaries, toSummary } from "@/lib/storage/tutorial-repo";
import type {
  Hotspot,
  NewStepInput,
  RectPercent,
  Step,
  StepPatch,
  Tutorial,
  TutorialSummary,
} from "@/types/tutorial";

const SAVE_DEBOUNCE_MS = 400;
const DEFAULT_TITLE = "제목 없는 튜토리얼";

interface TutorialState {
  hydrated: boolean;
  /** updatedAt 내림차순 */
  summaries: TutorialSummary[];
  /** loadTutorial / createTutorial로 메모리에 올라온 문서 캐시 */
  tutorials: Record<string, Tutorial>;

  init(options?: { force?: boolean }): Promise<void>;
  loadTutorial(id: string): Promise<Tutorial | null>;

  createTutorial(input?: { title?: string; steps?: NewStepInput[] }): string;
  renameTutorial(id: string, title: string): void;
  deleteTutorial(id: string): Promise<void>;

  addSteps(id: string, steps: NewStepInput[]): void;
  updateStep(id: string, stepId: string, patch: StepPatch): void;
  removeStep(id: string, stepId: string): void;
  reorderStep(id: string, from: number, to: number): void;

  setHotspot(id: string, stepId: string, rect: Hotspot | null): void;
  addBlur(id: string, stepId: string, rect: RectPercent): string;
  updateBlur(
    id: string,
    stepId: string,
    blurId: string,
    rect: RectPercent,
  ): void;
  removeBlur(id: string, stepId: string, blurId: string): void;
}

function buildStep(input: NewStepInput, order: number): Step {
  return {
    id: createId(),
    order,
    imageDataUrl: input.imageDataUrl,
    imageWidth: input.imageWidth,
    imageHeight: input.imageHeight,
    instruction: input.instruction ?? "",
    hotspot: input.hotspot ? clampRect(input.hotspot) : null,
    blurs: (input.blurs ?? []).map((b) => ({ ...clampRect(b), id: b.id })),
  };
}

function normalizeOrder(steps: Step[]): Step[] {
  return steps.map((step, index) =>
    step.order === index ? step : { ...step, order: index },
  );
}

function mapStep(
  tutorial: Tutorial,
  stepId: string,
  fn: (step: Step) => Step,
): Tutorial {
  return {
    ...tutorial,
    steps: tutorial.steps.map((s) => (s.id === stepId ? fn(s) : s)),
  };
}

// --- 자동 저장 -------------------------------------------------------------
// 모든 IndexedDB 쓰기는 writeQueue로 직렬화해 저장/삭제 순서가 뒤바뀌지 않게 한다.

const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
let writeQueue: Promise<void> = Promise.resolve();
let initPromise: Promise<void> | null = null;

function enqueueWrite(task: () => Promise<void>): Promise<void> {
  writeQueue = writeQueue.then(task).catch((error) => {
    console.error("[stepguide] IndexedDB write failed", error);
    toast.error("로컬 저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.");
  });
  return writeQueue;
}

function saveNow(id: string): Promise<void> {
  const timer = saveTimers.get(id);
  if (timer) clearTimeout(timer);
  saveTimers.delete(id);

  return enqueueWrite(async () => {
    const tutorial = useTutorialStore.getState().tutorials[id];
    if (tutorial) await getTutorialRepository().saveTutorial(tutorial);
  });
}

function scheduleSave(id: string) {
  const existing = saveTimers.get(id);
  if (existing) clearTimeout(existing);
  saveTimers.set(
    id,
    setTimeout(() => void saveNow(id), SAVE_DEBOUNCE_MS),
  );
}

function flushPendingSaves() {
  for (const id of [...saveTimers.keys()]) void saveNow(id);
}

function registerFlushListeners() {
  window.addEventListener("pagehide", flushPendingSaves);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPendingSaves();
  });
}

// --- 스토어 ----------------------------------------------------------------

export const useTutorialStore = create<TutorialState>()((set, get) => {
  /** 캐시된 튜토리얼에 변경을 적용하고 order·updatedAt·요약 동기화 후 저장을 예약한다. */
  function mutate(id: string, fn: (tutorial: Tutorial) => Tutorial) {
    const current = get().tutorials[id];
    if (!current) {
      console.warn(`[stepguide] tutorial ${id} is not loaded`);
      return;
    }

    const next: Tutorial = {
      ...fn(current),
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: Date.now(),
    };
    next.steps = normalizeOrder(next.steps);

    set((state) => ({
      tutorials: { ...state.tutorials, [id]: next },
      summaries: sortSummaries([
        toSummary(next),
        ...state.summaries.filter((s) => s.id !== id),
      ]),
    }));
    scheduleSave(id);
  }

  return {
    hydrated: false,
    summaries: [],
    tutorials: {},

    init(options) {
      if (options?.force) {
        initPromise = null;
        set({ hydrated: false, summaries: [], tutorials: {} });
      }
      if (!initPromise) {
        registerFlushListeners();
        initPromise = getTutorialRepository()
          .loadIndex()
          .then((summaries) => set({ summaries, hydrated: true }))
          .catch((error) => {
            console.error("[stepguide] failed to load index", error);
            toast.error("저장된 튜토리얼을 불러오지 못했습니다.");
            set({ hydrated: true });
          });
      }
      return initPromise;
    },

    async loadTutorial(id) {
      const cached = get().tutorials[id];
      if (cached) return cached;

      const tutorial = await getTutorialRepository().loadTutorial(id);
      if (!tutorial) return null;

      // 로드 도중 다른 경로로 캐시가 채워졌다면 그쪽(더 최신)을 유지한다.
      const latest = get().tutorials[id];
      if (latest) return latest;

      set((state) => ({ tutorials: { ...state.tutorials, [id]: tutorial } }));
      return tutorial;
    },

    createTutorial(input) {
      const now = Date.now();
      const tutorial: Tutorial = {
        id: createId(),
        title: input?.title?.trim() || DEFAULT_TITLE,
        createdAt: now,
        updatedAt: now,
        steps: (input?.steps ?? []).map(buildStep),
      };

      set((state) => ({
        tutorials: { ...state.tutorials, [tutorial.id]: tutorial },
        summaries: sortSummaries([toSummary(tutorial), ...state.summaries]),
      }));
      scheduleSave(tutorial.id);
      return tutorial.id;
    },

    renameTutorial(id, title) {
      mutate(id, (t) => ({ ...t, title: title.trim() || DEFAULT_TITLE }));
    },

    deleteTutorial(id) {
      const timer = saveTimers.get(id);
      if (timer) clearTimeout(timer);
      saveTimers.delete(id);

      set((state) => {
        const tutorials = { ...state.tutorials };
        delete tutorials[id];
        return {
          tutorials,
          summaries: state.summaries.filter((s) => s.id !== id),
        };
      });
      return enqueueWrite(() => getTutorialRepository().deleteTutorial(id));
    },

    addSteps(id, steps) {
      if (steps.length === 0) return;
      mutate(id, (t) => ({
        ...t,
        steps: [
          ...t.steps,
          ...steps.map((input, i) => buildStep(input, t.steps.length + i)),
        ],
      }));
    },

    updateStep(id, stepId, patch) {
      mutate(id, (t) =>
        mapStep(t, stepId, (step) => ({
          ...step,
          ...patch,
          hotspot:
            patch.hotspot === undefined
              ? step.hotspot
              : patch.hotspot && clampRect(patch.hotspot),
          blurs:
            patch.blurs === undefined
              ? step.blurs
              : patch.blurs.map((b) => ({ ...clampRect(b), id: b.id })),
        })),
      );
    },

    removeStep(id, stepId) {
      mutate(id, (t) => ({
        ...t,
        steps: t.steps.filter((s) => s.id !== stepId),
      }));
    },

    reorderStep(id, from, to) {
      mutate(id, (t) => {
        const count = t.steps.length;
        if (from === to || from < 0 || to < 0 || from >= count || to >= count) {
          return t;
        }
        const steps = [...t.steps];
        const [moved] = steps.splice(from, 1);
        steps.splice(to, 0, moved);
        return { ...t, steps };
      });
    },

    setHotspot(id, stepId, rect) {
      mutate(id, (t) =>
        mapStep(t, stepId, (step) => ({
          ...step,
          hotspot: rect && clampRect(rect),
        })),
      );
    },

    addBlur(id, stepId, rect) {
      const blurId = createId();
      mutate(id, (t) =>
        mapStep(t, stepId, (step) => ({
          ...step,
          blurs: [...step.blurs, { ...clampRect(rect), id: blurId }],
        })),
      );
      return blurId;
    },

    updateBlur(id, stepId, blurId, rect) {
      mutate(id, (t) =>
        mapStep(t, stepId, (step) => ({
          ...step,
          blurs: step.blurs.map((b) =>
            b.id === blurId ? { ...clampRect(rect), id: blurId } : b,
          ),
        })),
      );
    },

    removeBlur(id, stepId, blurId) {
      mutate(id, (t) =>
        mapStep(t, stepId, (step) => ({
          ...step,
          blurs: step.blurs.filter((b) => b.id !== blurId),
        })),
      );
    },
  };
});

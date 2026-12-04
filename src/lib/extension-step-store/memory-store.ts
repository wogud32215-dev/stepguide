import { appendStepToList, listStepsAfter } from "./logic";
import type { ExtensionStepPayload, ExtensionStepStore } from "./types";

const sessions = new Map<string, ExtensionStepPayload[]>();

export const memoryExtensionStepStore: ExtensionStepStore = {
  async appendExtensionStep(sessionId, step) {
    const list = sessions.get(sessionId) ?? [];
    const { list: next, entry, deduped } = appendStepToList(list, step);
    sessions.set(sessionId, next);
    return { entry, deduped };
  },

  async listExtensionSteps(sessionId, after) {
    const list = sessions.get(sessionId) ?? [];
    return listStepsAfter(list, after);
  },
};
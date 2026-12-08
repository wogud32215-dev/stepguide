import type { Tutorial, TutorialSummary } from "@/types/tutorial";

import { sortSummaries, type TutorialRepository } from "@/lib/storage/tutorial-repo";

export class CloudTutorialRepositoryError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`Cloud tutorial API failed (${status})`);
    this.name = "CloudTutorialRepositoryError";
  }
}

async function readErrorBody(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return "";
  }
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    throw new CloudTutorialRepositoryError(res.status, await readErrorBody(res));
  }
  return res.json() as Promise<T>;
}

export function createCloudTutorialRepository(): TutorialRepository {
  return {
    async loadIndex() {
      const data = await apiJson<{ tutorials: TutorialSummary[] }>(
        "/api/tutorials",
      );
      return sortSummaries(data.tutorials ?? []);
    },

    async loadTutorial(id) {
      const res = await fetch(`/api/tutorials/${encodeURIComponent(id)}`, {
        credentials: "same-origin",
      });
      if (res.status === 404) return undefined;
      if (!res.ok) {
        throw new CloudTutorialRepositoryError(res.status, await readErrorBody(res));
      }
      const data = (await res.json()) as { tutorial: Tutorial };
      return data.tutorial;
    },

    async saveTutorial(tutorial) {
      await apiJson<{ tutorial: Tutorial }>("/api/tutorials", {
        method: "POST",
        body: JSON.stringify(tutorial),
      });
    },

    async deleteTutorial(id) {
      const res = await fetch(`/api/tutorials/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (res.status === 404 || res.status === 204) return;
      if (!res.ok) {
        throw new CloudTutorialRepositoryError(res.status, await readErrorBody(res));
      }
    },
  };
}
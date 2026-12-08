import type { Tutorial, TutorialSummary } from "@/types/tutorial";

import {
  parseWebpDataUrl,
  stepImageR2Key,
  webpBufferToDataUrl,
} from "@/lib/storage/tutorial-media";
import { sortSummaries, type TutorialRepository } from "@/lib/storage/tutorial-repo";

export type D1TutorialRepositoryDeps = {
  db: D1Database;
  media: R2Bucket;
  userId: string;
};

type TutorialRow = {
  id: string;
  user_id: string;
  title: string;
  created_at: number;
  updated_at: number;
};

type StepRow = {
  id: string;
  tutorial_id: string;
  sort_order: number;
  instruction: string;
  hotspot_json: string | null;
  blurs_json: string;
  image_r2_key: string;
  image_width: number;
  image_height: number;
};

type SummaryRow = TutorialRow & {
  step_count: number;
  cover_step_id: string | null;
};

async function assertOwned(
  db: D1Database,
  tutorialId: string,
  userId: string,
): Promise<boolean> {
  const row = await db
    .prepare("SELECT id FROM tutorials WHERE id = ? AND user_id = ?")
    .bind(tutorialId, userId)
    .first<{ id: string }>();
  return Boolean(row?.id);
}

async function putStepImage(
  media: R2Bucket,
  key: string,
  imageDataUrl: string,
): Promise<void> {
  const bytes = parseWebpDataUrl(imageDataUrl);
  if (!bytes) throw new Error("invalid webp data url");
  await media.put(key, bytes, {
    httpMetadata: { contentType: "image/webp" },
  });
}

async function rowToStep(
  media: R2Bucket,
  row: StepRow,
): Promise<Tutorial["steps"][number]> {
  const obj = await media.get(row.image_r2_key);
  let imageDataUrl = "";
  if (obj) {
    const buf = await obj.arrayBuffer();
    imageDataUrl = webpBufferToDataUrl(buf);
  }
  return {
    id: row.id,
    order: row.sort_order,
    imageDataUrl,
    imageWidth: row.image_width,
    imageHeight: row.image_height,
    instruction: row.instruction,
    hotspot: row.hotspot_json ? JSON.parse(row.hotspot_json) : null,
    blurs: JSON.parse(row.blurs_json || "[]"),
  };
}

export function createD1TutorialRepository({
  db,
  media,
  userId,
}: D1TutorialRepositoryDeps): TutorialRepository {
  return {
    async loadIndex() {
      const { results } = await db
        .prepare(
          `SELECT t.id, t.user_id, t.title, t.created_at, t.updated_at,
            (SELECT COUNT(*) FROM tutorial_steps s WHERE s.tutorial_id = t.id) AS step_count,
            (SELECT s.id FROM tutorial_steps s WHERE s.tutorial_id = t.id
              ORDER BY s.sort_order ASC LIMIT 1) AS cover_step_id
           FROM tutorials t
           WHERE t.user_id = ?
           ORDER BY t.updated_at DESC`,
        )
        .bind(userId)
        .all<SummaryRow>();

      const list: TutorialSummary[] = [];
      for (const row of results ?? []) {
        let coverImageDataUrl: string | null = null;
        if (row.cover_step_id) {
          const key = stepImageR2Key(userId, row.id, row.cover_step_id);
          const obj = await media.get(key);
          if (obj) {
            coverImageDataUrl = webpBufferToDataUrl(await obj.arrayBuffer());
          }
        }
        list.push({
          id: row.id,
          title: row.title,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          stepCount: row.step_count,
          coverImageDataUrl,
        });
      }
      return sortSummaries(list);
    },

    async loadTutorial(id) {
      const tutorialRow = await db
        .prepare(
          "SELECT id, user_id, title, created_at, updated_at FROM tutorials WHERE id = ? AND user_id = ?",
        )
        .bind(id, userId)
        .first<TutorialRow>();
      if (!tutorialRow) return undefined;

      const { results: stepRows } = await db
        .prepare(
          `SELECT id, tutorial_id, sort_order, instruction, hotspot_json, blurs_json,
            image_r2_key, image_width, image_height
           FROM tutorial_steps WHERE tutorial_id = ? ORDER BY sort_order ASC`,
        )
        .bind(id)
        .all<StepRow>();

      const steps = [];
      for (const row of stepRows ?? []) {
        steps.push(await rowToStep(media, row));
      }

      return {
        id: tutorialRow.id,
        title: tutorialRow.title,
        createdAt: tutorialRow.created_at,
        updatedAt: tutorialRow.updated_at,
        steps,
      };
    },

    async saveTutorial(tutorial) {
      const existing = await db
        .prepare("SELECT user_id FROM tutorials WHERE id = ?")
        .bind(tutorial.id)
        .first<{ user_id: string }>();

      if (existing && existing.user_id !== userId) {
        throw new Error("forbidden");
      }

      const statements: D1PreparedStatement[] = [];

      if (existing) {
        statements.push(
          db
            .prepare(
              `UPDATE tutorials SET title = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
            )
            .bind(tutorial.title, tutorial.updatedAt, tutorial.id, userId),
        );
      } else {
        statements.push(
          db
            .prepare(
              `INSERT INTO tutorials (id, user_id, title, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?)`,
            )
            .bind(
              tutorial.id,
              userId,
              tutorial.title,
              tutorial.createdAt,
              tutorial.updatedAt,
            ),
        );
      }

      statements.push(
        db
          .prepare("DELETE FROM tutorial_steps WHERE tutorial_id = ?")
          .bind(tutorial.id),
      );

      for (const step of tutorial.steps) {
        const key = stepImageR2Key(userId, tutorial.id, step.id);
        await putStepImage(media, key, step.imageDataUrl);
        statements.push(
          db
            .prepare(
              `INSERT INTO tutorial_steps (
                id, tutorial_id, sort_order, instruction,
                hotspot_json, blurs_json, image_r2_key, image_width, image_height
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
              step.id,
              tutorial.id,
              step.order,
              step.instruction,
              step.hotspot ? JSON.stringify(step.hotspot) : null,
              JSON.stringify(step.blurs ?? []),
              key,
              step.imageWidth,
              step.imageHeight,
            ),
        );
      }

      await db.batch(statements);
    },

    async deleteTutorial(id) {
      if (!(await assertOwned(db, id, userId))) return;

      const { results } = await db
        .prepare("SELECT image_r2_key FROM tutorial_steps WHERE tutorial_id = ?")
        .bind(id)
        .all<{ image_r2_key: string }>();

      await db.prepare("DELETE FROM tutorials WHERE id = ? AND user_id = ?").bind(id, userId).run();

      await Promise.all(
        (results ?? []).map((row) => media.delete(row.image_r2_key)),
      );
    },
  };
}

/** PATCH: title·steps 일부만 갱신할 때 기존 튜토리얼과 병합 */
export async function patchTutorial(
  deps: D1TutorialRepositoryDeps,
  id: string,
  patch: {
    title?: string;
    updatedAt?: number;
    steps?: Tutorial["steps"];
  },
): Promise<Tutorial | undefined> {
  const repo = createD1TutorialRepository(deps);
  const current = await repo.loadTutorial(id);
  if (!current) return undefined;

  const next: Tutorial = {
    ...current,
    title: patch.title?.trim() || current.title,
    updatedAt: patch.updatedAt ?? Date.now(),
    steps: patch.steps ?? current.steps,
  };
  next.steps = next.steps.map((s, i) => ({ ...s, order: i }));
  await repo.saveTutorial(next);
  return repo.loadTutorial(id);
}

export async function putTutorialStepImage(
  deps: D1TutorialRepositoryDeps,
  tutorialId: string,
  stepId: string,
  image: {
    imageDataUrl: string;
    imageWidth: number;
    imageHeight: number;
  },
): Promise<boolean> {
  if (!(await assertOwned(deps.db, tutorialId, deps.userId))) return false;

  const stepRow = await deps.db
    .prepare(
      "SELECT id FROM tutorial_steps WHERE id = ? AND tutorial_id = ?",
    )
    .bind(stepId, tutorialId)
    .first<{ id: string }>();
  if (!stepRow) return false;

  const key = stepImageR2Key(deps.userId, tutorialId, stepId);
  await putStepImage(deps.media, key, image.imageDataUrl);

  await deps.db
    .prepare(
      `UPDATE tutorial_steps SET image_r2_key = ?, image_width = ?, image_height = ?
       WHERE id = ? AND tutorial_id = ?`,
    )
    .bind(key, image.imageWidth, image.imageHeight, stepId, tutorialId)
    .run();

  await deps.db
    .prepare("UPDATE tutorials SET updated_at = ? WHERE id = ? AND user_id = ?")
    .bind(Date.now(), tutorialId, deps.userId)
    .run();

  return true;
}

export async function getTutorialStepImageBytes(
  deps: D1TutorialRepositoryDeps,
  tutorialId: string,
  stepId: string,
): Promise<ArrayBuffer | null> {
  if (!(await assertOwned(deps.db, tutorialId, deps.userId))) return null;

  const row = await deps.db
    .prepare(
      "SELECT image_r2_key FROM tutorial_steps WHERE id = ? AND tutorial_id = ?",
    )
    .bind(stepId, tutorialId)
    .first<{ image_r2_key: string }>();
  if (!row) return null;

  const obj = await deps.media.get(row.image_r2_key);
  if (!obj) return null;
  return obj.arrayBuffer();
}
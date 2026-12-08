import { requireTutorialCloudEnv } from "@/lib/api/require-auth";
import {
  createD1TutorialRepository,
  patchTutorial,
} from "@/lib/storage/d1-tutorial-repository";
import { parseTutorialPayload } from "@/lib/storage/parse-tutorial-payload";
import type { Step } from "@/types/tutorial";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const ctx = await requireTutorialCloudEnv();
  if (ctx instanceof Response) return ctx;

  const { id } = await context.params;
  const repo = createD1TutorialRepository(ctx);
  const tutorial = await repo.loadTutorial(id);
  if (!tutorial) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ tutorial });
}

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = await requireTutorialCloudEnv();
  if (ctx instanceof Response) return ctx;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const patch: {
    title?: string;
    updatedAt?: number;
    steps?: Step[];
  } = {};

  if (body && typeof body === "object" && body !== null) {
    const record = body as Record<string, unknown>;
    if (typeof record.title === "string" && record.title.trim()) {
      patch.title = record.title.trim();
    }
    if (Array.isArray(record.steps)) {
      const full = parseTutorialPayload({ ...record, id });
      if (!full.ok) {
        return Response.json({ error: full.error }, { status: 400 });
      }
      patch.steps = full.tutorial.steps;
    }
  }

  if (!patch.title && !patch.steps) {
    return Response.json({ error: "Nothing to update" }, { status: 400 });
  }

  patch.updatedAt = Date.now();
  const tutorial = await patchTutorial(ctx, id, patch);
  if (!tutorial) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ tutorial });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const ctx = await requireTutorialCloudEnv();
  if (ctx instanceof Response) return ctx;

  const { id } = await context.params;
  const repo = createD1TutorialRepository(ctx);
  const existing = await repo.loadTutorial(id);
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  await repo.deleteTutorial(id);
  return new Response(null, { status: 204 });
}
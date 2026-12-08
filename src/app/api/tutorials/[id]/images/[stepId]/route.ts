import { requireTutorialCloudEnv } from "@/lib/api/require-auth";
import {
  getTutorialStepImageBytes,
  putTutorialStepImage,
} from "@/lib/storage/d1-tutorial-repository";
import { parseStepImagePayload } from "@/lib/storage/parse-tutorial-payload";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string; stepId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const ctx = await requireTutorialCloudEnv();
  if (ctx instanceof Response) return ctx;

  const { id, stepId } = await context.params;
  const bytes = await getTutorialStepImageBytes(ctx, id, stepId);
  if (!bytes) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return new Response(bytes, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=3600",
    },
  });
}

export async function PUT(request: Request, context: RouteContext) {
  const ctx = await requireTutorialCloudEnv();
  if (ctx instanceof Response) return ctx;

  const { id, stepId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = parseStepImagePayload(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const ok = await putTutorialStepImage(ctx, id, stepId, parsed);
  if (!ok) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ ok: true });
}
import { requireTutorialCloudEnv } from "@/lib/api/require-auth";
import { createD1TutorialRepository } from "@/lib/storage/d1-tutorial-repository";
import { parseTutorialPayload } from "@/lib/storage/parse-tutorial-payload";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await requireTutorialCloudEnv();
  if (ctx instanceof Response) return ctx;

  const repo = createD1TutorialRepository(ctx);
  const tutorials = await repo.loadIndex();
  return Response.json({ tutorials });
}

export async function POST(request: Request) {
  const ctx = await requireTutorialCloudEnv();
  if (ctx instanceof Response) return ctx;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = parseTutorialPayload(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const tutorial = {
    ...parsed.tutorial,
    updatedAt: Date.now(),
    createdAt: parsed.tutorial.createdAt || Date.now(),
  };

  const repo = createD1TutorialRepository(ctx);
  try {
    await repo.saveTutorial(tutorial);
  } catch (e) {
    if (e instanceof Error && e.message === "forbidden") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    throw e;
  }

  return Response.json({ tutorial }, { status: 201 });
}
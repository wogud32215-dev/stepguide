import { headers } from "next/headers";

import { resolveExtensionStepStore } from "@/lib/extension-step-store/resolve-store";
import { clampRect } from "@/lib/geometry";
import type { Hotspot } from "@/types/tutorial";

type PostBody = {
  sessionId?: string;
  clickKey?: string;
  t?: number;
  imageDataUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  hotspot?: Hotspot | null;
  afterNavigation?: boolean;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: Request) {
  await headers();
  let body: PostBody;
  try {
    body = (await request.json()) as PostBody;
  } catch {
    return Response.json({ ok: false }, { status: 400, headers: corsHeaders });
  }

  const sessionId = body.sessionId?.trim();
  const imageDataUrl = body.imageDataUrl;
  if (!sessionId || !imageDataUrl) {
    return Response.json({ ok: false }, { status: 400, headers: corsHeaders });
  }

  const afterNavigation = Boolean(body.afterNavigation);
  const hotspot = body.hotspot ? clampRect(body.hotspot) : null;
  if (!afterNavigation && !hotspot) {
    return Response.json({ ok: false, error: "hotspot required" }, {
      status: 400,
      headers: corsHeaders,
    });
  }

  const width = Number(body.imageWidth);
  const height = Number(body.imageHeight);
  if (!width || !height) {
    return Response.json({ ok: false, error: "dimensions required" }, {
      status: 400,
      headers: corsHeaders,
    });
  }

  const store = await resolveExtensionStepStore();
  const { entry, deduped } = await store.appendExtensionStep(sessionId, {
    t: body.t ?? Date.now(),
    clickKey: body.clickKey?.trim() || undefined,
    imageDataUrl,
    imageWidth: width,
    imageHeight: height,
    hotspot,
    afterNavigation,
  });

  return Response.json(
    { ok: true, stepId: entry.id, deduped },
    { headers: corsHeaders },
  );
}

export async function GET(request: Request) {
  await headers();
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session")?.trim();
  const after = Number(url.searchParams.get("after") ?? "0");

  if (!sessionId) {
    return Response.json({ steps: [] }, { headers: corsHeaders });
  }

  const store = await resolveExtensionStepStore();
  const steps = await store.listExtensionSteps(sessionId, after);
  return Response.json({ steps }, { headers: corsHeaders });
}
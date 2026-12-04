import { parseClickPayload } from "@/lib/click-relay";

type RelayBody = {
  sessionId?: string;
  clientX?: number;
  clientY?: number;
  viewportWidth?: number;
  viewportHeight?: number;
  elementRect?: {
    left: number;
    top: number;
    width: number;
    height: number;
  } | null;
  t?: number;
};

const store = new Map<string, string>();

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: Request) {
  let body: RelayBody;
  try {
    body = (await request.json()) as RelayBody;
  } catch {
    return Response.json({ ok: false }, { status: 400, headers: corsHeaders });
  }

  const sessionId = body.sessionId?.trim();
  if (!sessionId) {
    return Response.json({ ok: false }, { status: 400, headers: corsHeaders });
  }

  const payload = parseClickPayload(
    JSON.stringify({
      clientX: body.clientX,
      clientY: body.clientY,
      viewportWidth: body.viewportWidth,
      viewportHeight: body.viewportHeight,
      elementRect: body.elementRect,
      t: body.t ?? Date.now(),
    }),
  );
  if (!payload) {
    return Response.json({ ok: false }, { status: 400, headers: corsHeaders });
  }

  store.set(sessionId, JSON.stringify(payload));
  return Response.json({ ok: true }, { headers: corsHeaders });
}

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session")?.trim();
  if (!sessionId) {
    return Response.json({ click: null }, { headers: corsHeaders });
  }
  const raw = store.get(sessionId) ?? null;
  const click = parseClickPayload(raw);
  return Response.json({ click }, { headers: corsHeaders });
}
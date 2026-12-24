// /functions/api/quiz-pdf-status.ts
// Diz se o PDF daquele token já foi pago (a página /meu-pdf consulta isso).
// GET /api/quiz-pdf-status?token=XYZ  ->  { ok, found, paid }

import { createClient } from "@supabase/supabase-js";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

type Env = {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
};

export const onRequest = async (ctx: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = ctx;
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (method !== "GET") return json({ ok: false, error: "Method Not Allowed" }, 405);

  try {
    const token = (new URL(request.url).searchParams.get("token") || "").trim();
    if (!token) return json({ ok: false, error: "Missing token" }, 400);

    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return json({ ok: false, error: "Supabase not configured" }, 500);
    }

    const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const { data } = await admin
      .from("quiz_pdf")
      .select("paid, pdf_filename, person_email")
      .eq("result_token", token)
      .maybeSingle();

    return json({
      ok: true,
      found: !!data,
      paid: !!data?.paid,
      filename: data?.pdf_filename ?? null,
    });
  } catch (e: any) {
    return json({ ok: false, error: String(e?.message || e) }, 500);
  }
};

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", ...CORS },
  });
}

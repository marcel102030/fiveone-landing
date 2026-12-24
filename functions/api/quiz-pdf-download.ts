// /functions/api/quiz-pdf-download.ts
// Entrega o PDF — SOMENTE se já estiver pago. A página /meu-pdf chama aqui.
// GET /api/quiz-pdf-download?token=XYZ
//   pago   -> 200 application/pdf (download)
//   não    -> 402 JSON { ok:false, paid:false }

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
  if (method !== "GET") {
    return new Response(JSON.stringify({ ok: false, error: "Method Not Allowed" }), {
      status: 405, headers: { "content-type": "application/json", ...CORS },
    });
  }

  const token = (new URL(request.url).searchParams.get("token") || "").trim();
  if (!token) {
    return new Response(JSON.stringify({ ok: false, error: "Missing token" }), {
      status: 400, headers: { "content-type": "application/json", ...CORS },
    });
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return new Response(JSON.stringify({ ok: false, error: "Supabase not configured" }), {
      status: 500, headers: { "content-type": "application/json", ...CORS },
    });
  }

  const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const { data } = await admin
    .from("quiz_pdf")
    .select("paid, pdf_base64, pdf_filename")
    .eq("result_token", token)
    .maybeSingle();

  if (!data) {
    return new Response(JSON.stringify({ ok: false, error: "not_found" }), {
      status: 404, headers: { "content-type": "application/json", ...CORS },
    });
  }
  if (!data.paid || !data.pdf_base64) {
    // Pagamento ainda não confirmado — não entrega o arquivo.
    return new Response(JSON.stringify({ ok: false, paid: false }), {
      status: 402, headers: { "content-type": "application/json", ...CORS },
    });
  }

  // base64 -> bytes
  const bin = atob(data.pdf_base64 as string);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const filename = (data.pdf_filename as string) || "Perfil_Ministerial.pdf";
  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename.replace(/"/g, "")}"`,
      "cache-control": "no-store",
      ...CORS,
    },
  });
};

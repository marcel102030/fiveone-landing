// /functions/api/quiz-pdf-store.ts
// Modo PAGO do PDF: guarda o PDF gerado (base64) na tabela quiz_pdf, por token de
// resultado, para ser entregue DEPOIS que a pessoa comprar (webhook da Hotmart
// + página /meu-pdf). Também notifica a Five One do novo lead.
// O teste e o resultado na tela continuam de graça; só o PDF é pago.

import { createClient } from "@supabase/supabase-js";
import { type QuizEmailEnv } from "./_quizEmail";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

type Env = QuizEmailEnv & {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
};

interface Body {
  result_token?: string;
  name?: string;
  email?: string;
  phone?: string;
  scores?: Array<{ category: string; score: number }>;
  base64?: string;
  filename?: string;
}

export const onRequest = async (ctx: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = ctx;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (method !== "POST") {
    return json({ ok: false, error: "Method Not Allowed" }, 405);
  }

  try {
    const body = (await request.json().catch(() => null)) as Body | null;
    if (!body) return json({ ok: false, error: "Invalid JSON" }, 400);

    const token = (body.result_token || "").trim();
    const base64 = typeof body.base64 === "string" ? body.base64 : "";
    const email = (body.email || "").trim();
    const name = (body.name || "").trim();
    const phone = (body.phone || "").trim();

    if (!token) return json({ ok: false, error: "Missing result_token" }, 400);
    // Valida que parece mesmo um PDF
    if (!base64.startsWith("JVBER") || base64.length < 2000) {
      return json({ ok: false, error: "Invalid PDF payload" }, 422);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return json({ ok: false, error: "Supabase not configured" }, 500);
    }

    const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Não sobrescreve um registro já pago (idempotência / segurança).
    const { data: existing } = await admin
      .from("quiz_pdf")
      .select("id, paid")
      .eq("result_token", token)
      .maybeSingle();

    if (existing?.paid) {
      return json({ ok: true, alreadyPaid: true });
    }

    const row = {
      result_token: token,
      person_name: name || null,
      person_email: email || null,
      person_phone: phone || null,
      pdf_base64: base64,
      pdf_filename: body.filename || "Perfil_Ministerial.pdf",
      scores_json: body.scores ?? null,
      updated_at: new Date().toISOString(),
    };

    const { error } = await admin
      .from("quiz_pdf")
      .upsert(row, { onConflict: "result_token" });

    if (error) {
      console.error("quiz-pdf-store upsert error:", error);
      return json({ ok: false, error: "DB error", detail: error.message }, 500);
    }

    // A notificação do lead já saiu no "Ver resultado" (send-quiz notifyOnly);
    // aqui só guardamos o PDF p/ entregar depois da compra.
    return json({ ok: true });
  } catch (e: any) {
    console.error("quiz-pdf-store error:", e);
    return json({ ok: false, error: String(e?.message || e) }, 500);
  }
};

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", ...CORS },
  });
}

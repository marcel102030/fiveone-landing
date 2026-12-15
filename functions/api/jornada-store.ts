import { createClient } from "@supabase/supabase-js";
import {
  computeMaturityResult,
  MATURITY_STATEMENT_COUNT,
  type MaturityAnswer,
} from "../../src/shared/maturity/scoring";

interface StoreBody {
  name?: string;
  email?: string;
  phone?: string | null;
  profile?: { p1?: string; p2?: string };
  answers?: { id: number; value: number }[];
  startedAt?: string;
  completionSeconds?: number;
  source?: string;
  deviceType?: "mobile" | "tablet" | "desktop";
  instrumentVersion?: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A opção 'a' da P1 ("ainda estou conhecendo a fé") leva direto à Descoberta.
// (espelha startsDiscovery em src/features/institucional/data/maturityTest.ts)
const P1_DISCOVERY_VALUE = "a";

async function sha256Hex(text: string) {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function detectDeviceType(ua: string): "mobile" | "tablet" | "desktop" {
  const s = ua.toLowerCase();
  if (/ipad|tablet|kindle|playbook|(android(?!.*mobile))/.test(s)) return "tablet";
  if (/mobile|iphone|ipod|android|blackberry|opera mini|windows phone|iemobile/.test(s))
    return "mobile";
  return "desktop";
}

async function withRetry<T extends { error: unknown }>(
  fn: () => PromiseLike<T>,
  tries = 3,
): Promise<T> {
  let last!: T;
  for (let i = 0; i < tries; i++) {
    last = await fn();
    if (!last.error) return last;
    await new Promise((r) => setTimeout(r, 150 * (i + 1)));
  }
  return last;
}

export const onRequestPost = async (ctx: any) => {
  try {
    const body = (await ctx.request.json().catch(() => ({}))) as StoreBody;

    const email = body.email?.trim();
    if (!email || !EMAIL_RE.test(email)) {
      return new Response(JSON.stringify({ error: "e-mail inválido" }), { status: 400 });
    }

    const answers = Array.isArray(body.answers) ? body.answers : [];
    if (answers.length !== MATURITY_STATEMENT_COUNT) {
      return new Response(
        JSON.stringify({ error: `esperado ${MATURITY_STATEMENT_COUNT} respostas` }),
        { status: 400 },
      );
    }
    const clean: MaturityAnswer[] = answers.map((a) => ({
      id: Number(a.id),
      value: Number(a.value),
    }));

    const phoneDigits = (body.phone ?? "").replace(/\D/g, "");
    if (phoneDigits && (phoneDigits.length < 10 || phoneDigits.length > 13)) {
      return new Response(JSON.stringify({ error: "telefone inválido" }), { status: 400 });
    }

    // Servidor é a autoridade: recalcula tudo a partir das respostas.
    const discoveryP1 = body.profile?.p1 === P1_DISCOVERY_VALUE;
    const result = computeMaturityResult(clean, { discoveryP1 });

    const admin = createClient(
      ctx.env.SUPABASE_URL as string,
      ctx.env.SUPABASE_SERVICE_ROLE_KEY as string,
      { auth: { persistSession: false } },
    );

    const user_agent = ctx.request.headers.get("user-agent") ?? null;
    const ip = ctx.request.headers.get("cf-connecting-ip") ?? "";
    const salt = ctx.env.IP_HASH_SALT as string | undefined;
    const ip_hash = salt && ip ? await sha256Hex(`${salt}|${ip}`) : null;
    const deviceType =
      body.deviceType ?? (user_agent ? detectDeviceType(user_agent) : null);

    const result_token = crypto.randomUUID();

    const insert = {
      person_name: body.name ?? null,
      person_email: email,
      person_phone: body.phone ?? null,
      profile_p1: body.profile?.p1 ?? null,
      profile_p2: body.profile?.p2 ?? null,
      stage: result.stage,
      stage_raw: result.stageRaw,
      capped_by_weakest: result.cappedByWeakest,
      forced_discovery: result.forcedDiscoveryByP1,
      area_levels: result.areaLevels,
      area_scores: result.areaScores,
      top_strength: result.topStrength,
      develop_area: result.developArea,
      result_token,
      started_at: body.startedAt ?? null,
      completion_seconds: body.completionSeconds ?? null,
      source: body.source ?? null,
      device_type: deviceType,
      user_agent,
      ip_hash,
      instrument_version: body.instrumentVersion ?? 1,
      platform_user_email: email.toLowerCase(),
    };

    const { data, error } = await withRetry(() =>
      admin.from("maturity_response").insert(insert).select("id").single(),
    );

    if (error || !data) {
      console.error("jornada-store insert error:", (error as any)?.message);
      return new Response(JSON.stringify({ error: "Erro ao salvar." }), { status: 500 });
    }

    const responseId = data.id as string;

    const answerRows = clean.map((a) => ({
      maturity_response_id: responseId,
      statement_id: a.id,
      value: a.value,
    }));
    const { error: answersError } = await withRetry(() =>
      admin.from("maturity_answer").insert(answerRows),
    );
    if (answersError) {
      // não bloqueia o resultado; apenas loga
      console.error("maturity_answer insert error:", (answersError as any)?.message);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        id: responseId,
        result_token,
        stage: result.stage,
      }),
      { headers: { "content-type": "application/json" } },
    );
  } catch (e) {
    console.error("jornada-store error:", e);
    return new Response(JSON.stringify({ error: "Erro interno." }), { status: 500 });
  }
};

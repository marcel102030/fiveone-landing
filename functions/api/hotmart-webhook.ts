// Recebe webhook da Hotmart (PURCHASE_APPROVED) e cria conta automaticamente
// Env vars necessárias:
//   HOTMART_HOTTOK           — token secreto do webhook Hotmart
//   HOTMART_FORMATION_MAP    — JSON: {"<productId>":"APOSTOLO","<offerId>":"MESTRE",...}
//   HOTMART_DEFAULT_FORMATION — formação fallback se o mapa não encontrar (ex: "MESTRE")
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   RESEND_API_KEY
//   RESEND_FROM_ALUNO
//   RESEND_REPLY_TO_ALUNO
//   SITE_URL

import { createClient } from '@supabase/supabase-js';
import { buildWelcomeEmail } from './_welcomeEmail';
import { sendResultEmail, type ScoreItem } from './_quizEmail';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Pré-venda: cursos cujo acesso só abre numa data futura. Enquanto a data não
// chega, o e-mail de boas-vindas avisa "vaga garantida, abre em <data>".
// Manter em sincronia com features/plataforma/config/courseLaunch.ts.
const PRESALE_LAUNCH: Record<string, string> = {};

// Jornada Cristã: 5 etapas. Comprar a Jornada dá direito a TODAS (matrícula nas
// 5); a trava de etapa (useCourseAccess) é quem decide o que fica aberto.
// Manter em sincronia com features/plataforma/services/stageGating.ts.
const JORNADA_STAGES = ['DESCOBERTA', 'FUNDAMENTOS', 'CRESCIMENTO', 'SERVICO', 'MULTIPLICACAO'];

/** Dado o curso do produto, retorna os cursos a matricular: as 5 etapas se for Jornada, senão só ele. */
function coursesForProduct(courseId: string | null): string[] {
  if (courseId && JORNADA_STAGES.includes(courseId.toUpperCase())) return [...JORNADA_STAGES];
  return courseId ? [courseId] : [];
}

/** Retorna o rótulo da data (ex.: "20 de novembro") se o curso ainda não abriu; senão null. */
function presaleLaunchLabel(courseId: string | null): string | null {
  if (!courseId) return null;
  const iso = PRESALE_LAUNCH[courseId.toUpperCase()];
  if (!iso) return null;
  const date = new Date(iso);
  if (Date.now() >= date.getTime()) return null; // já lançou
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
}

type Env = {
  HOTMART_HOTTOK?: string;
  HOTMART_FORMATION_MAP?: string; // JSON stringified
  HOTMART_DEFAULT_FORMATION?: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_ALUNO?: string;
  RESEND_REPLY_TO_ALUNO?: string;
  SITE_URL?: string;
  // PDF pago do Teste dos 5 Ministérios: ids/códigos de produto Hotmart desse
  // produto avulso, separados por vírgula. Vazio => recurso desligado.
  HOTMART_PDF_PRODUCT_IDS?: string;
  RESEND_FROM?: string;
  RESEND_REPLY_TO?: string;
};

type HotmartBuyer = {
  email: string;
  name?: string;
  checkout_phone?: string;
};

type HotmartProduct = {
  id?: number | string;
  name?: string;
};

type HotmartOffer = {
  code?: string;
};

type HotmartPurchase = {
  offer?: HotmartOffer;
  product?: HotmartProduct;
  status?: string;
  transaction?: string;
  price?: { value?: number; currency_value?: string };
  payment?: { type?: string };
};

type HotmartPayload = {
  event?: string;
  data?: {
    buyer?: HotmartBuyer;
    product?: HotmartProduct;
    purchase?: HotmartPurchase;
  };
};

export const onRequest = async (ctx: { request: Request; env: Env }) => {
  const { request, env } = ctx;
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  if (method === 'GET') {
    return new Response(
      JSON.stringify({ ok: true, service: 'hotmart-webhook', timestamp: new Date().toISOString() }),
      { status: 200, headers: { 'content-type': 'application/json', ...CORS } }
    );
  }

  if (method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: CORS });
  }

  try {
    // ── 1) Hottok — FAIL-CLOSED ────────────────────────────────────────────
    // Sem o segredo configurado no servidor, NÃO processa nada (antes era
    // fail-open: se a env var faltasse, qualquer um forjava compras).
    const hottok =
      request.headers.get('X-Hotmart-Hottok') ||
      request.headers.get('x-hotmart-hottok') ||
      new URL(request.url).searchParams.get('hottok');

    if (!env.HOTMART_HOTTOK) {
      return new Response(JSON.stringify({ ok: false, error: 'HOTMART_HOTTOK nao configurado no servidor' }), {
        status: 500, headers: { 'content-type': 'application/json', ...CORS },
      });
    }
    if (hottok !== env.HOTMART_HOTTOK) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
        status: 401, headers: { 'content-type': 'application/json', ...CORS },
      });
    }

    const payload = (await request.json().catch(() => null)) as HotmartPayload | null;
    if (!payload) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON' }), {
        status: 400, headers: { 'content-type': 'application/json', ...CORS },
      });
    }

    const event = String(payload.event || '').toUpperCase();
    const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Dados comuns
    const buyer = payload.data?.buyer;
    const email = (buyer?.email || '').trim().toLowerCase();
    const name = (buyer?.name || '').trim() || null;
    const phone = (buyer?.checkout_phone || '').trim() || null;
    const purchase = payload.data?.purchase;
    const transaction = (purchase?.transaction || '').trim() || null;
    const productId = String(payload.data?.product?.id || purchase?.product?.id || '');
    const amountCents =
      purchase?.price?.value != null ? Math.round(Number(purchase.price.value) * 100) : null;
    const paymentMethod = purchase?.payment?.type || null;

    // Resolve o produto/curso de forma robusta, em ordem de confiança:
    //   1) id numérico do produto (platform_product.hotmart_product_id)
    //   2) código do link de checkout (platform_product.hotmart_offer_codes)
    //   3) fallback: se só existe UM produto ativo, usa ele
    // productUuid é a PK interna de platform_product — é ela que vai em
    // platform_purchase.product_id (FK), NÃO o productId da Hotmart.
    const offerCode = (purchase?.offer?.code || '').trim();

    // ── PDF pago do Teste dos 5 Ministérios (produto avulso, NÃO é curso) ───
    // Identificado por id/código configurado em HOTMART_PDF_PRODUCT_IDS.
    // Enquanto essa env estiver vazia, o recurso fica desligado (nada muda).
    const pdfIds = (env.HOTMART_PDF_PRODUCT_IDS || '')
      .split(',').map((s) => s.trim()).filter(Boolean);
    const isPdfProduct = pdfIds.length > 0 &&
      (pdfIds.includes(productId) || (offerCode && pdfIds.includes(offerCode)));
    if (isPdfProduct) {
      return await handleQuizPdfPurchase({ admin, env, payload, event, email, transaction });
    }

    let courseId: string | null = null;
    let productUuid: string | null = null;
    let matchedExact = false;

    if (productId) {
      const { data } = await admin.from('platform_product')
        .select('id, ministry_id').eq('hotmart_product_id', productId).eq('is_active', true).maybeSingle();
      if (data) { courseId = (data.ministry_id as string | null) ?? null; productUuid = data.id as string; matchedExact = true; }
    }
    if (!productUuid && offerCode) {
      const { data } = await admin.from('platform_product')
        .select('id, ministry_id').contains('hotmart_offer_codes', [offerCode]).eq('is_active', true).maybeSingle();
      if (data) { courseId = (data.ministry_id as string | null) ?? null; productUuid = data.id as string; }
    }
    if (!productUuid) {
      const { data } = await admin.from('platform_product')
        .select('id, ministry_id').eq('is_active', true).limit(2);
      if (data && data.length === 1) { courseId = (data[0].ministry_id as string | null) ?? null; productUuid = data[0].id as string; }
    }
    // Auto-correção: na 1ª venda que casou por código/fallback, grava o id numérico
    // real no produto, para que as próximas casem direto (match exato).
    if (productUuid && !matchedExact && productId) {
      await admin.from('platform_product').update({ hotmart_product_id: productId }).eq('id', productUuid);
    }

    // Cursos a matricular (as 5 etapas quando for a Jornada).
    const courses = coursesForProduct(courseId);

    // ── 2) Eventos de REVOGAÇÃO (reembolso/chargeback/cancelamento) ─────────
    const REVOKE_EVENTS = [
      'PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_PROTEST',
      'PURCHASE_CANCELED', 'PURCHASE_CANCELLATION', 'SUBSCRIPTION_CANCELLATION',
    ];
    if (REVOKE_EVENTS.includes(event)) {
      if (email && courses.length) {
        await admin.from('platform_enrollment')
          .delete().eq('user_email', email).in('course_id', courses);
      }
      if (transaction) {
        // status precisa respeitar o CHECK da tabela (approved/refunded/chargeback/…)
        const revokeStatus =
          event === 'PURCHASE_CHARGEBACK' || event === 'PURCHASE_PROTEST' ? 'chargeback'
          : event === 'PURCHASE_REFUNDED' ? 'refunded'
          : 'canceled';
        await admin.from('platform_purchase')
          .update({ status: revokeStatus, hotmart_event: event, refunded_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('hotmart_transaction', transaction);
      }
      return new Response(JSON.stringify({ ok: true, revoked: true, event, course: courseId }), {
        status: 200, headers: { 'content-type': 'application/json', ...CORS },
      });
    }

    // ── 3) Daqui pra frente, só compras aprovadas ──────────────────────────
    if (event !== 'PURCHASE_APPROVED' && event !== 'PURCHASE_COMPLETE') {
      return new Response(JSON.stringify({ ok: true, skipped: true, event }), {
        status: 200, headers: { 'content-type': 'application/json', ...CORS },
      });
    }
    if (!email) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing buyer email' }), {
        status: 400, headers: { 'content-type': 'application/json', ...CORS },
      });
    }
    if (!courses.length) {
      return new Response(JSON.stringify({ ok: false, error: 'Produto Hotmart nao mapeado para um curso', productId, offerCode }), {
        status: 422, headers: { 'content-type': 'application/json', ...CORS },
      });
    }

    // ── 4) Idempotência: grava a compra. hotmart_transaction é UNIQUE → um
    //    webhook duplicado falha aqui; nesse caso garante a matrícula e sai.
    if (transaction) {
      const { error: purchaseErr } = await admin.from('platform_purchase').insert({
        user_email: email,
        product_id: productUuid,
        status: 'approved',
        hotmart_transaction: transaction,
        hotmart_event: event,
        payment_method: paymentMethod,
        amount_cents: amountCents,
        buyer_name: name,
        buyer_phone: phone,
        raw_payload: payload,
        approved_at: new Date().toISOString(),
      });
      if (purchaseErr) {
        const dup =
          (purchaseErr as { code?: string }).code === '23505' ||
          /duplicate|unique/i.test(purchaseErr.message);
        if (dup) {
          await admin.from('platform_enrollment')
            .upsert(courses.map((c) => ({ user_email: email, course_id: c })), { onConflict: 'user_email,course_id' });
          return new Response(JSON.stringify({ ok: true, alreadyProcessed: true, courses }), {
            status: 200, headers: { 'content-type': 'application/json', ...CORS },
          });
        }
        // Outro erro ao gravar a compra: não bloqueia o acesso, segue.
      }
    }

    // ── 5) Garante a conta do aluno (cria se não existir) ──────────────────
    const { data: existing } = await admin
      .from('platform_user').select('email').eq('email', email).maybeSingle();

    let createdAccount = false;
    let password = '';
    if (!existing) {
      password = generatePassword();
      const { data: authData, error: authError } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
      });
      if (authError && !authError.message.includes('already been registered')) {
        return new Response(JSON.stringify({ ok: false, error: 'Auth creation failed', detail: authError.message }), {
          status: 500, headers: { 'content-type': 'application/json', ...CORS },
        });
      }
      const { error: userError } = await admin.from('platform_user').insert({
        email, name, formation: resolveFormation(payload, env), is_active: true,
        created_at: new Date().toISOString(),
      });
      if (userError && !/duplicate|unique/i.test(userError.message)) {
        // Rollback do Auth para não deixar usuário órfão.
        if (authData?.user?.id) {
          await admin.auth.admin.deleteUser(authData.user.id).catch(() => {});
        }
        return new Response(JSON.stringify({ ok: false, error: 'platform_user insert failed', detail: userError.message }), {
          status: 500, headers: { 'content-type': 'application/json', ...CORS },
        });
      }
      createdAccount = true;
    }

    // ── 6) Matrícula nos cursos comprados (idempotente — Jornada = 5 etapas) ─
    await admin.from('platform_enrollment')
      .upsert(courses.map((c) => ({ user_email: email, course_id: c })), { onConflict: 'user_email,course_id' });

    // ── 7) E-mail: só envia credenciais quando a conta foi criada agora ─────
    let emailSent = false;
    if (createdAccount && env.RESEND_API_KEY) {
      // Título legível do curso para o e-mail. Na Jornada (5 etapas), usa o nome
      // do programa; senão o título do curso específico.
      let courseTitle = 'Jornada Cristã';
      if (courses.length <= 1) {
        courseTitle = 'Defenda a sua Fé';
        const { data: ministry } = await admin
          .from('platform_ministry').select('title').eq('id', courseId).maybeSingle();
        if (ministry?.title) courseTitle = ministry.title as string;
      }
      const launchLabel = presaleLaunchLabel(courseId);
      emailSent = await sendWelcomeEmail({ env, to: email, name, user: email, password, course: courseTitle, launchLabel });
    }

    return new Response(
      JSON.stringify({ ok: true, created: createdAccount, enrolled: courses, emailSent }),
      { status: 200, headers: { 'content-type': 'application/json', ...CORS } }
    );
  } catch (e: any) {
    return new Response(
      JSON.stringify({ ok: false, error: String(e?.message || e) }),
      { status: 500, headers: { 'content-type': 'application/json', ...CORS } }
    );
  }
};

/**
 * Compra aprovada do PDF do Teste dos 5 Ministérios.
 * Acha o registro em quiz_pdf (por token do resultado, via tracking src; senão
 * pelo e-mail do comprador), marca como pago e envia o PDF por e-mail.
 */
async function handleQuizPdfPurchase(args: {
  admin: any;
  env: Env;
  payload: HotmartPayload;
  event: string;
  email: string;
  transaction: string | null;
}): Promise<Response> {
  const { admin, env, payload, event, email, transaction } = args;

  if (event !== 'PURCHASE_APPROVED' && event !== 'PURCHASE_COMPLETE') {
    return new Response(JSON.stringify({ ok: true, pdf: true, skipped: true, event }), {
      status: 200, headers: { 'content-type': 'application/json', ...CORS },
    });
  }

  // Token do resultado passado no checkout (src/sck).
  const purchaseAny = (payload.data?.purchase ?? {}) as any;
  const token = String(
    purchaseAny?.tracking?.source || purchaseAny?.sck || purchaseAny?.tracking?.sck || ''
  ).trim();

  // 1) acha o registro: por token (preferido) ou pelo e-mail do comprador.
  let row: any = null;
  if (token) {
    const { data } = await admin.from('quiz_pdf').select('*').eq('result_token', token).maybeSingle();
    row = data;
  }
  if (!row && email) {
    const { data } = await admin
      .from('quiz_pdf').select('*')
      .ilike('person_email', email)
      .order('created_at', { ascending: false })
      .limit(1);
    row = data && data.length ? data[0] : null;
  }

  if (!row) {
    // Comprou mas não achamos o teste (e-mail diferente, sem token) — registra e sai.
    return new Response(JSON.stringify({ ok: true, pdf: true, matched: false, email }), {
      status: 200, headers: { 'content-type': 'application/json', ...CORS },
    });
  }

  // 2) marca como pago (idempotente).
  await admin.from('quiz_pdf').update({
    paid: true,
    paid_at: new Date().toISOString(),
    hotmart_transaction: transaction,
    updated_at: new Date().toISOString(),
  }).eq('result_token', row.result_token);

  // 3) envia o PDF por e-mail (só se ainda não enviou e temos o arquivo).
  let emailed = false;
  const to = (row.person_email || email || '').trim();
  if (!row.emailed_at && env.RESEND_API_KEY && to && row.pdf_base64) {
    try {
      const scores = (Array.isArray(row.scores_json) ? row.scores_json : []) as ScoreItem[];
      const resp = await sendResultEmail(
        { RESEND_API_KEY: env.RESEND_API_KEY as string, RESEND_FROM: env.RESEND_FROM, RESEND_REPLY_TO: env.RESEND_REPLY_TO },
        {
        name: row.person_name || 'amigo(a)',
        email: to,
        scores,
        attachments: [{ filename: row.pdf_filename || 'Perfil_Ministerial.pdf', content: row.pdf_base64 }],
      });
      emailed = resp.ok;
      if (emailed) {
        await admin.from('quiz_pdf').update({ emailed_at: new Date().toISOString() }).eq('result_token', row.result_token);
      }
    } catch (e) {
      console.error('quiz-pdf email error:', e);
    }
  }

  return new Response(JSON.stringify({ ok: true, pdf: true, matched: true, emailed }), {
    status: 200, headers: { 'content-type': 'application/json', ...CORS },
  });
}

function resolveFormation(payload: HotmartPayload, env: Env): string {
  const defaultFormation = (env.HOTMART_DEFAULT_FORMATION || 'MESTRE').toUpperCase();

  let formationMap: Record<string, string> = {};
  if (env.HOTMART_FORMATION_MAP) {
    try {
      formationMap = JSON.parse(env.HOTMART_FORMATION_MAP);
    } catch {
      // mapa inválido — usar default
    }
  }

  // Tentar por offerCode, productId, productName em ordem de prioridade
  const offerCode = payload.data?.purchase?.offer?.code || '';
  const productId = String(payload.data?.product?.id || payload.data?.purchase?.product?.id || '');
  const productName = (payload.data?.product?.name || payload.data?.purchase?.product?.name || '').toUpperCase();

  if (offerCode && formationMap[offerCode]) return formationMap[offerCode].toUpperCase();
  if (productId && formationMap[productId]) return formationMap[productId].toUpperCase();

  // Tentar inferir do nome do produto
  const formations = ['APOSTOLO', 'PROFETA', 'EVANGELISTA', 'PASTOR', 'MESTRE'];
  for (const f of formations) {
    const aliases: Record<string, string[]> = {
      APOSTOLO: ['APOSTOLO', 'APÓSTOLO', 'APOSTOL'],
      PROFETA: ['PROFETA', 'PROPHET'],
      EVANGELISTA: ['EVANGELISTA', 'EVANGELIS'],
      PASTOR: ['PASTOR'],
      MESTRE: ['MESTRE', 'MASTER'],
    };
    for (const alias of aliases[f] || [f]) {
      if (productName.includes(alias)) return f;
    }
  }

  return defaultFormation;
}

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  // crypto.getRandomValues está disponível no runtime do Cloudflare Pages Functions.
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  let pass = '';
  for (let i = 0; i < bytes.length; i++) {
    pass += chars[bytes[i] % chars.length];
  }
  return pass;
}

async function sendWelcomeEmail(opts: {
  env: Env;
  to: string;
  name: string | null;
  user: string;
  password: string;
  course: string;
  launchLabel?: string | null;
}): Promise<boolean> {
  const { env, to, name, user, password, course, launchLabel } = opts;
  try {
    // Mesmo template bonito usado no cadastro manual (admin) — _welcomeEmail.
    const from =
      env.RESEND_FROM_ALUNO?.trim() || 'Escola Five One <no-reply@fiveonemovement.com>';
    const reply_to =
      env.RESEND_REPLY_TO_ALUNO?.trim() || 'escolafiveone@gmail.com';

    const { subject, html, text } = buildWelcomeEmail({
      name, user, password, course, campaign: 'hotmart_purchase', launchLabel,
    });

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, reply_to, subject, html, text }),
    });

    return r.ok;
  } catch {
    return false;
  }
}

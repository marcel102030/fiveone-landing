// /functions/api/course-result.ts
// Resultado do Teste dos 5 Ministérios para o aluno do "Viva o seu Chamado", que
// leva o PDF junto com o curso. O navegador monta o PDF com estes dados.
//   GET  ?token=   -> { ok, result, hint }  hint = resultado deste aparelho, se a conta não tem nenhum
//   POST { token } -> liga esse resultado à conta
//   POST { email } -> manda para esse e-mail o link do resultado feito com ele

import { createClient } from '@supabase/supabase-js';
import { isResultToken, likeExact, sendResultLinkEmail } from './_courseResultPdf';
import { VIVA_COURSE_ID } from './_hotmartCourses';
import type { QuizEmailEnv } from './_quizEmail';

type Env = QuizEmailEnv & { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY: string };

const COLUMNS = 'result_token, person_name, person_email, scores_json, raw_scores_json, top_dom, created_at, platform_user_email';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

const view = (r: any) => r && ({
  token: r.result_token, name: r.person_name, topDom: r.top_dom, date: r.created_at,
  scores: r.raw_scores_json ?? r.scores_json ?? {},
});

async function byToken(admin: any, token: unknown) {
  if (!isResultToken(token)) return null;
  const { data } = await admin.from('quiz_response').select(COLUMNS).eq('result_token', token).maybeSingle();
  return data ?? null;
}

async function byEmail(admin: any, email: string) {
  const { data } = await admin.from('quiz_response').select(COLUMNS)
    .ilike('person_email', likeExact(email)).order('created_at', { ascending: false }).limit(5);
  return (data ?? []).find((r: any) => String(r.person_email).trim().toLowerCase() === email && r.result_token) ?? null;
}

/** O resultado do aluno: ligado à conta ou feito com o mesmo e-mail, o que for mais novo. */
async function ownResult(admin: any, email: string) {
  const [{ data }, sameEmail] = await Promise.all([
    admin.from('quiz_response').select(COLUMNS)
      .eq('platform_user_email', email).order('created_at', { ascending: false }).limit(1),
    byEmail(admin, email),
  ]);
  const linked = data?.[0] ?? null;
  if (!linked || !sameEmail) return linked ?? sameEmail;
  return new Date(sameEmail.created_at) > new Date(linked.created_at) ? sameEmail : linked;
}

export const onRequest = async (ctx: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = ctx;
  if (request.method !== 'GET' && request.method !== 'POST') return json({ ok: false }, 405);
  try {
    const jwt = (request.headers.get('authorization') || '').replace(/^bearer /i, '').trim();
    if (!jwt) return json({ ok: false, error: 'Entre na sua conta.' }, 401);
    const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const { data: auth } = await admin.auth.getUser(jwt);
    const email = auth?.user?.email?.toLowerCase();
    if (!email) return json({ ok: false, error: 'Entre na sua conta.' }, 401);

    const { data: enrollment } = await admin.from('platform_enrollment')
      .select('expires_at').eq('user_email', email).eq('course_id', VIVA_COURSE_ID).maybeSingle();
    if (!enrollment || (enrollment.expires_at && new Date(enrollment.expires_at).getTime() <= Date.now())) {
      return json({ ok: false, error: 'O PDF vem junto com o curso.' }, 403);
    }

    const own = await ownResult(admin, email);
    if (request.method === 'GET') {
      const hint = own ? null : await byToken(admin, new URL(request.url).searchParams.get('token'));
      return json({ ok: true, result: view(own), hint: hint && !hint.platform_user_email ? view(hint) : null });
    }

    // Um resultado por conta: sem isto, uma matrícula geraria o PDF de qualquer pessoa.
    if (own) return json({ ok: true, result: view(own) });
    const body = (await request.json().catch(() => ({}))) as { token?: unknown; email?: unknown };

    if (body.token) {
      const row = await byToken(admin, body.token);
      if (!row || row.platform_user_email) return json({ ok: false, error: 'Resultado não encontrado.' }, 404);
      const { error } = await admin.from('quiz_response')
        .update({ platform_user_email: email }).eq('result_token', row.result_token).is('platform_user_email', null);
      if (error) throw error;
      return json({ ok: true, result: view(row) });
    }

    const other = String(body.email ?? '').trim().toLowerCase();
    if (!EMAIL_RE.test(other)) return json({ ok: false, error: 'Digite um e-mail válido.' }, 400);
    const row = await byEmail(admin, other);
    // Resposta igual com ou sem teste: não revela quem fez o teste.
    if (row && !row.platform_user_email && env.RESEND_API_KEY) {
      const resp = await sendResultLinkEmail(env, other, row.person_name, row.result_token);
      if (!resp.ok) return json({ ok: false, error: 'Não foi possível enviar agora. Tente de novo.' }, 502);
    }
    return json({ ok: true, sent: true });
  } catch (e) {
    console.error('course-result:', e);
    return json({ ok: false, error: 'Não foi possível carregar agora.' }, 500);
  }
};

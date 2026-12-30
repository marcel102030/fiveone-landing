// PDF do resultado do teste, que vem junto na compra do "Viva o seu Chamado".
// Usado pelo webhook da Hotmart (entrega por e-mail) e por course-result.ts
// (entrega na área do aluno). Quem compra só o PDF segue em handleQuizPdfPurchase.

import { VIVA_COURSE_ID } from './_hotmartCourses';
import { escapeHtml, sendResultEmail, type QuizEmailEnv, type ScoreItem } from './_quizEmail';

const SITE = 'https://fiveonemovement.com';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Página do aluno onde o PDF fica para baixar. Com token, já abre naquele resultado. */
export const studentResultUrl = (token?: string) =>
  `${SITE}/curso/${VIVA_COURSE_ID}/modulos${token ? `?resultado=${encodeURIComponent(token)}` : ''}`;

export const isResultToken = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);

/** O ilike trata _ e % como curinga: sem escapar, a_b@x.com acharia o teste de aXb@x.com. */
export const likeExact = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Token do resultado enviado no link do checkout (src). A Hotmart varia o lugar no aviso. */
export function checkoutToken(purchase: any): string {
  const candidates = [
    purchase?.tracking?.source, purchase?.origin?.src, purchase?.src,
    purchase?.sck, purchase?.tracking?.source_sck, purchase?.tracking?.sck, purchase?.origin?.sck,
  ];
  return candidates.map((c) => String(c ?? '').trim()).find(isResultToken) ?? '';
}

const sameEmail = (a: unknown, b: string) => String(a ?? '').trim().toLowerCase() === b;

/** Acha o PDF guardado: pelo token do checkout; sem ele, pelo e-mail do comprador (o mais novo). */
async function findStoredPdf(admin: any, token: string, email: string): Promise<any | null> {
  if (token) {
    const { data } = await admin.from('quiz_pdf').select('*').eq('result_token', token).maybeSingle();
    if (data) return data;
  }
  const { data } = await admin.from('quiz_pdf').select('*')
    .ilike('person_email', likeExact(email)).order('created_at', { ascending: false }).limit(5);
  return (data ?? []).find((r: any) => sameEmail(r.person_email, email)) ?? null;
}

/**
 * Compra do curso aprovada: liga o resultado à conta do aluno e manda o e-mail do PDF.
 * Com o PDF guardado, vai em anexo; sem ele, o e-mail explica como baixar na área do
 * aluno. Nunca lança erro: a matrícula já foi feita e não pode depender disto.
 */
export async function deliverResultPdfWithCourse(args: {
  admin: any;
  env: Partial<QuizEmailEnv>;
  purchase: any;
  email: string;
  name: string | null;
  transaction: string | null;
}): Promise<'attached' | 'instructions' | 'already_sent' | 'failed'> {
  const { admin, env, purchase, email, name, transaction } = args;
  try {
    const token = checkoutToken(purchase);
    if (token) {
      await admin.from('quiz_response').update({ platform_user_email: email })
        .eq('result_token', token).is('platform_user_email', null);
    }

    const row = await findStoredPdf(admin, token, email);
    const now = new Date().toISOString();
    if (row && !row.paid) {
      await admin.from('quiz_pdf')
        .update({ paid: true, paid_at: now, hotmart_transaction: transaction, updated_at: now })
        .eq('result_token', row.result_token);
    }
    if (row?.emailed_at) return 'already_sent';
    if (!env.RESEND_API_KEY) return 'failed';
    const mailEnv = env as QuizEmailEnv;

    if (row?.pdf_base64) {
      const resp = await sendResultEmail(mailEnv, {
        name: row.person_name || name || 'amigo(a)',
        email,
        scores: (Array.isArray(row.scores_json) ? row.scores_json : []) as ScoreItem[],
        attachments: [{ filename: row.pdf_filename || 'Perfil_Ministerial.pdf', content: row.pdf_base64 }],
      });
      if (!resp.ok) return 'failed';
      await admin.from('quiz_pdf').update({ emailed_at: now }).eq('result_token', row.result_token);
      return 'attached';
    }

    const resp = await sendCourseEmail(mailEnv, email, {
      subject: 'O PDF do seu resultado vem junto com o curso | Five One',
      name,
      paragraphs: [
        'Na compra do curso <strong>Viva o seu Chamado</strong> você também leva o PDF completo do seu resultado no Teste dos 5 Ministérios.',
        'Se você já fez o teste, é só entrar na área do aluno e baixar. Se ainda não fez, faça o teste grátis no site com este mesmo e-mail e depois volte lá.',
        'Fez o teste com outro e-mail? Na mesma página dá para buscar o seu resultado por ele.',
      ],
      button: { href: studentResultUrl(), label: 'Abrir a área do aluno' },
      footer: `Ainda não fez o teste? <a href="${SITE}/descubra-seu-dom" style="color:#0b7a66;">Faça aqui</a>.`,
    });
    return resp.ok ? 'instructions' : 'failed';
  } catch (e) {
    console.error('course result pdf:', e);
    return 'failed';
  }
}

/** Reembolso do curso: o PDF liberado por essa compra volta a ficar bloqueado. */
export async function revokeResultPdf(admin: any, transaction: string): Promise<void> {
  await admin.from('quiz_pdf').update({ paid: false, updated_at: new Date().toISOString() })
    .eq('hotmart_transaction', transaction);
}

/** Link para o aluno trazer um resultado feito com outro e-mail (prova que o e-mail é dele). */
export function sendResultLinkEmail(env: QuizEmailEnv, to: string, name: string | null, token: string) {
  return sendCourseEmail(env, to, {
    subject: 'Seu resultado do Teste dos 5 Ministérios | Five One',
    name,
    paragraphs: [
      'Recebemos um pedido para levar o seu resultado do teste para a área do aluno do curso <strong>Viva o seu Chamado</strong>.',
      'Toque no botão, entre com o login do curso e baixe o PDF.',
    ],
    button: { href: studentResultUrl(token), label: 'Baixar o meu PDF' },
    footer: 'Se não foi você que pediu, ignore este e-mail.',
  });
}

function sendCourseEmail(env: QuizEmailEnv, to: string, m: {
  subject: string;
  name: string | null;
  paragraphs: string[];
  button: { href: string; label: string };
  footer: string;
}): Promise<Response> {
  const first = (m.name ?? '').trim().split(/\s+/)[0];
  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;background:#e9ecef;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" align="center" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;width:100%;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">
  <tr><td bgcolor="#0a192f" style="background:#0a192f;padding:26px;text-align:center;"><img src="${SITE}/assets/images/logo-fiveone-white-small.png" alt="Five One" width="110" style="border:0;height:auto;"/></td></tr>
  <tr><td style="padding:30px 28px;color:#24344f;font-size:16px;line-height:1.6;">
    <p style="margin:0 0 16px;">Olá${first ? `, <strong>${escapeHtml(first)}</strong>` : ''}!</p>
    ${m.paragraphs.map((p) => `<p style="margin:0 0 16px;">${p}</p>`).join('')}
    <p style="margin:26px 0;text-align:center;"><a href="${m.button.href}" style="display:inline-block;padding:15px 28px;background:#64ffda;color:#0a192f;font-weight:700;border-radius:10px;text-decoration:none;">${m.button.label}</a></p>
    <p style="margin:0;font-size:14px;color:#5b6a84;">${m.footer}</p>
  </td></tr>
</table></body></html>`;
  return fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.RESEND_FROM?.trim() || 'Five One <resultado5ministerios@fiveonemovement.com>',
      to,
      reply_to: env.RESEND_REPLY_TO?.trim() || 'escolafiveone@gmail.com',
      subject: m.subject,
      html,
    }),
  });
}

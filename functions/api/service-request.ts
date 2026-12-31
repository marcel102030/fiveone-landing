import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { slugify } from '../../src/shared/utils/slugify';
import { bookingUrlFor, findOffer, formatLabel, type Offer, type OfferFormat } from '../../src/shared/config/offers';
import { buildOfferEmail } from './_offerEmail';

type Env = {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SITE_URL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  RESEND_REPLY_TO?: string;
};

type Contact = {
  name: string;
  email: string;
  phone: string;
};

type ChurchInfo = {
  name: string;
  leaderName?: string | null;
};

type RequestBody = {
  serviceType: string;
  format: OfferFormat;
  contact: Contact;
  city?: string | null;
  church?: ChurchInfo | null;
  answers?: Record<string, any>;
  context?: Record<string, any>;
};

type CreatedChurch = { id: string; slug: string; name: string };

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const FORM_LABEL_MAP: Record<string, string> = {
  format: 'Formato',
  price: 'Valor informado',
  payment: 'Pagamento',
  rhythm: 'Ritmo dos encontros',
  participantName: 'Nome do participante',
  responsibleName: 'Nome do responsável',
  leaderName: 'Nome do líder',
  leader_name: 'Nome do líder',
  email: 'E-mail',
  phone: 'Telefone',
  phone_whatsapp: 'Telefone',
  church: 'Igreja',
  churchName: 'Nome da igreja',
  city: 'Cidade / Estado',
  currentStage: 'Como serve hoje',
  currentstage: 'Como serve hoje',
  preferredDate: 'Data sugerida',
  preferredMonth: 'Mês sugerido',
  goals: 'Objetivos',
  context: 'Objetivo',
  notes: 'Observações',
  ministryAreas: 'Áreas a trabalhar',
  ministryareas: 'Áreas a trabalhar',
  teamSize: 'Equipe',
  membersCount: 'Membros',
  desiredDuration: 'Duração desejada',
  desiredStart: 'Data desejada',
  initiatives: 'Iniciativas atuais',
  role: 'Função',
};

export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (method !== 'POST') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: { ...CORS_HEADERS, Allow: 'POST, OPTIONS' },
    });
  }

  try {
    const body = (await request.json()) as RequestBody;
    const { serviceType, format, contact, church, answers, context } = body || {};

    const offer = findOffer(serviceType);
    if (!offer) {
      return json({ ok: false, error: 'Tipo de serviço inválido.' }, 400);
    }
    if (format !== 'online' && format !== 'presencial') {
      return json({ ok: false, error: 'Escolha online ou presencial.' }, 400);
    }
    const resolvedLabel = offer.title;
    const city = (body.city || '').trim() || null;
    if (format === 'presencial' && !city) {
      return json({ ok: false, error: 'Informe a cidade e o estado do encontro.' }, 400);
    }

    const trimmedContact: Contact = {
      name: (contact?.name || '').trim(),
      email: (contact?.email || '').trim(),
      phone: (contact?.phone || '').trim(),
    };

    if (!trimmedContact.name || !trimmedContact.email || !trimmedContact.phone) {
      return json({ ok: false, error: 'Nome, e-mail e telefone do responsável são obrigatórios.' }, 400);
    }

    // A mentoria é individual: não pede nem cria igreja.
    const isChurchOffer = offer.id !== 'mentoria';
    const churchName = (church?.name || '').trim();
    if (isChurchOffer && !churchName) {
      return json({ ok: false, error: 'Informe o nome da igreja.' }, 400);
    }

    const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const insertedChurch = isChurchOffer
      ? await createChurch(admin, {
          name: churchName,
          leaderName: church?.leaderName?.trim() || trimmedContact.name,
          city,
          serviceType: offer.id,
          label: resolvedLabel,
        })
      : null;

    const payload = {
      form: {
        ...(answers || {}),
        format: formatLabel(format),
        price: offer.price ?? 'A combinar',
        ...(bookingUrlFor(offer, format)
          ? { payment: 'A pessoa escolhe o horário e paga na Hotmart. Confira lá se a compra foi feita.' }
          : {}),
      },
      context: {
        ...(context || {}),
        serviceType: offer.id,
        serviceLabel: resolvedLabel,
      },
    };

    const { data: requestInsert, error: requestError } = await admin
      .from('service_request')
      .insert([
        {
          service_type: offer.id,
          status: 'pending',
          church_id: insertedChurch?.id ?? null,
          contact_name: trimmedContact.name,
          contact_email: trimmedContact.email,
          contact_phone: trimmedContact.phone,
          city,
          payload,
          source: 'web_form',
        },
      ])
      .select('id')
      .single();

    if (requestError || !requestInsert) {
      throw new Error(requestError?.message || 'Não foi possível registrar a solicitação.');
    }

    const originSite = env.SITE_URL || new URL(request.url).origin;
    const links = insertedChurch
      ? {
          quizUrl: `${originSite}/descubra-seu-dom?churchSlug=${encodeURIComponent(insertedChurch.slug)}`,
          reportUrl: `${originSite}/relatorio/${encodeURIComponent(insertedChurch.slug)}`,
        }
      : null;

    await sendContactEmail({ env, offer, format, contact: trimmedContact, city });

    await sendInternalEmail({
      env,
      serviceLabel: resolvedLabel,
      church: insertedChurch,
      contact: trimmedContact,
      city,
      links,
      payload,
    });

    return json({
      ok: true,
      church: insertedChurch,
      request: { id: requestInsert.id, service_type: offer.id, label: resolvedLabel },
    });
  } catch (error: any) {
    console.error('[service-request] error', error);
    return json({ ok: false, error: String(error?.message || error) }, 500);
  }
};

async function createChurch(
  admin: SupabaseClient,
  input: { name: string; leaderName: string; city: string | null; serviceType: string; label: string }
): Promise<CreatedChurch> {
  const baseSlug = slugify(input.name) || `igreja-${Date.now().toString(36)}`;
  const { data: existing } = await admin.from('church').select('id').eq('slug', baseSlug).maybeSingle();
  const slug = existing ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const { data, error } = await admin
    .from('church')
    .insert([
      {
        name: input.name,
        leader_name: input.leaderName,
        city: input.city,
        // church tem leitura pública: e-mail e telefone ficam só em service_request.
        notes: `Solicitação via site: ${input.label}`,
        slug,
        service_type: input.serviceType,
      },
    ])
    .select('id, slug, name')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Não foi possível criar a igreja.');
  }
  return data;
}

async function sendContactEmail({
  env,
  offer,
  format,
  contact,
  city,
}: {
  env: Env;
  offer: Offer;
  format: OfferFormat;
  contact: Contact;
  city: string | null;
}) {
  if (!env.RESEND_API_KEY) return;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.RESEND_FROM?.trim() || 'Five One <resultado5ministerios@fiveonemovement.com>',
        to: contact.email,
        ...buildOfferEmail({ offer, format, name: contact.name, city }),
        reply_to: env.RESEND_REPLY_TO?.trim() || 'escolafiveone@gmail.com',
      }),
    });
    if (!res.ok) console.warn('[service-request] Resend recusou o e-mail para o contato', res.status);
  } catch (err) {
    console.warn('[service-request] falha ao enviar e-mail para contato', err);
  }
}

async function sendInternalEmail({
  env,
  serviceLabel,
  church,
  contact,
  city,
  links,
  payload,
}: {
  env: Env;
  serviceLabel: string;
  church: CreatedChurch | null;
  contact: Contact;
  city: string | null;
  links: { quizUrl: string; reportUrl: string } | null;
  payload: Record<string, any>;
}) {
  if (!env.RESEND_API_KEY) {
    console.warn('[service-request] RESEND_API_KEY ausente – não foi possível notificar equipe interna.');
    return;
  }

  const html = renderInternalHtml({ serviceLabel, church, contact, city, links, payload });
  const text = renderInternalText({ serviceLabel, church, contact, city, links, payload });

  const from = env.RESEND_FROM?.trim() || 'Five One <resultado5ministerios@fiveonemovement.com>';
  const replyTo = contact.email || env.RESEND_REPLY_TO || 'escolafiveone@gmail.com';

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: 'escolafiveone@gmail.com',
        subject: `[Five One] Nova solicitação – ${serviceLabel}`,
        html,
        text,
        reply_to: replyTo,
      }),
    });
  } catch (err) {
    console.warn('[service-request] falha ao enviar e-mail interno', err);
  }
}

function renderInternalText({
  serviceLabel,
  church,
  contact,
  city,
  links,
  payload,
}: {
  serviceLabel: string;
  church: CreatedChurch | null;
  contact: Contact;
  city: string | null;
  links: { quizUrl: string; reportUrl: string } | null;
  payload: Record<string, any>;
}) {
  const lines = [
    `Nova solicitação recebida: ${serviceLabel}`,
    church ? `Igreja: ${church.name} (slug: ${church.slug})` : null,
    `Responsável: ${contact.name}`,
    `E-mail: ${contact.email}`,
    `Telefone: ${contact.phone}`,
    city ? `Cidade: ${city}` : null,
    links ? `Teste: ${links.quizUrl}` : null,
    links ? `Relatório: ${links.reportUrl}` : null,
    '',
    'Respostas do formulário:',
  ].filter((line) => line !== null);

  const answers = payload?.form || {};
  Object.entries(answers).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    const label = FORM_LABEL_MAP[key] || key.replace(/_/g, ' ');
    lines.push(`- ${label}: ${String(value)}`);
  });

  return lines.join('\n');
}

function renderInternalHtml({
  serviceLabel,
  church,
  contact,
  city,
  links,
  payload,
}: {
  serviceLabel: string;
  church: CreatedChurch | null;
  contact: Contact;
  city: string | null;
  links: { quizUrl: string; reportUrl: string } | null;
  payload: Record<string, any>;
}) {
  const answers = payload?.form || {};
  const rows = Object.entries(answers)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => {
      const label = FORM_LABEL_MAP[key] || key.replace(/_/g, ' ');
      return `
        <tr>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-transform:capitalize;color:#1e293b;">${escapeHtml(label)}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(String(value))}</td>
        </tr>`;
    })
    .join('');

  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#0f172a;">
      <h2 style="margin:0 0 12px;font-size:22px;">Nova solicitação – ${escapeHtml(serviceLabel)}</h2>
      ${church ? `<p style="margin:0 0 6px;">Igreja: <strong>${escapeHtml(church.name)}</strong> (slug: ${escapeHtml(church.slug)})</p>` : ''}
      ${city ? `<p style="margin:0 0 6px;">Cidade: ${escapeHtml(city)}</p>` : ''}
      <p style="margin:0 0 6px;">Responsável: <strong>${escapeHtml(contact.name)}</strong> | ${escapeHtml(contact.email)} | ${escapeHtml(contact.phone)}</p>
      ${links ? `<p style="margin:0 0 10px;">Links rápidos: <a href="${links.quizUrl}">Teste</a> • <a href="${links.reportUrl}">Relatório</a></p>` : ''}
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#f8fafc;">
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function escapeHtml(input: string) {
  return String(input)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS_HEADERS },
  });
}

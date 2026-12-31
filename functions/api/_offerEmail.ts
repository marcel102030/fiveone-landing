// E-mail que a pessoa recebe ao pedir uma mentoria, palestra, treinamento ou imersão.
import { bookingUrlFor, costNote, nextSteps, offerSummary, type Offer, type OfferFormat } from '../../src/shared/config/offers';

const WHATSAPP_URL = 'https://wa.me/5583989004764';

export function buildOfferEmail({
  offer,
  format,
  name,
  city,
}: {
  offer: Offer;
  format: OfferFormat;
  name: string;
  city?: string | null;
}) {
  const firstName = name.trim().split(/\s+/)[0] || '';
  const rows = offerSummary(offer, format);
  const note = costNote(offer, format);
  const steps = nextSteps(offer, format, city);
  const bookingUrl = bookingUrlFor(offer, format);
  const reply = bookingUrl
    ? 'Recebemos os seus dados. Se você ainda não marcou, falta escolher o horário e pagar.'
    : `Seu pedido chegou. Vamos responder em até ${offer.replyDays} dias úteis.`;

  const subject = bookingUrl
    ? `Escolha o horário da sua ${offer.title}`
    : offer.price
    ? `Recebemos o seu pedido: ${offer.title}`
    : `Recebemos o seu pedido de proposta: ${offer.title}`;

  const text = [
    `Olá, ${firstName}!`,
    '',
    reply,
    ...(bookingUrl ? [`Ver horários: ${bookingUrl}`] : []),
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    note,
    '',
    'Próximos passos',
    ...steps.map((step, i) => `${i + 1}. ${step}`),
    '',
    `Ficou com dúvida? Responda este e-mail ou fale conosco no WhatsApp: ${WHATSAPP_URL}`,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#e8edf2;font-family:Inter,Arial,sans-serif;color:#1b2738;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8edf2;"><tr><td align="center" style="padding:28px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;">
  <tr><td bgcolor="#0a192f" style="background:#0a192f;padding:18px 24px;">
    <img src="https://fiveonemovement.com/pwa-icon-192.png" alt="Five One" width="44" height="44" style="display:block;border-radius:8px;">
  </td></tr>
  <tr><td style="padding:26px 24px;font-size:16px;line-height:1.55;">
    <h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;color:#0a192f;">Olá, ${escapeHtml(firstName)}!</h1>
    <p style="margin:0 0 20px;">${reply}</p>
    ${bookingUrl ? `<p style="margin:0 0 24px;"><a href="${bookingUrl}" style="display:block;padding:15px 24px;background:#64ffda;color:#0a192f;font-weight:700;text-align:center;text-decoration:none;border-radius:10px;">Escolher horário e pagar</a></p>` : ''}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f8;border-radius:12px;">
      ${rows
        .map(
          ([label, value], i) => `<tr>
        <td style="padding:10px 16px;color:#46536a;${i ? 'border-top:1px solid #d5dde5;' : ''}">${label}</td>
        <td align="right" style="padding:10px 16px;font-weight:700;color:#0a192f;${i ? 'border-top:1px solid #d5dde5;' : ''}">${value}</td>
      </tr>`
        )
        .join('')}
    </table>
    <p style="margin:16px 0 0;padding:14px 16px;background:#fff3cf;color:#4a3800;border-radius:12px;">${note}</p>
    <h2 style="margin:26px 0 8px;font-size:18px;color:#0a192f;">Próximos passos</h2>
    <ol style="margin:0;padding-left:20px;">${steps.map((s) => `<li style="margin:0 0 6px;">${escapeHtml(s)}</li>`).join('')}</ol>
    <p style="margin:22px 0 0;">Ficou com dúvida? Responda este e-mail ou <a href="${WHATSAPP_URL}" style="color:#0b6b57;font-weight:700;">fale conosco no WhatsApp</a>.</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, html, text };
}

function escapeHtml(input: string) {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Template compartilhado do e-mail de boas-vindas (credenciais de acesso).
// Usado tanto no cadastro manual (student-created-email) quanto no webhook
// da Hotmart (hotmart-webhook), para que o aluno receba SEMPRE o mesmo
// e-mail bonito, independente de onde a conta foi criada.

export type WelcomeEmailParams = {
  name?: string | null;
  user: string;
  password: string;
  course?: string | null;
  campaign?: string; // utm_campaign (ex.: 'student_created', 'hotmart_purchase')
  // Pré-venda: quando preenchido (ex.: "20 de novembro"), o e-mail diz que a vaga
  // está garantida e o acesso às aulas abre nessa data, em vez de "comece agora".
  launchLabel?: string | null;
};

export type WelcomeEmail = {
  subject: string;
  html: string;
  text: string;
};

// Grupo do WhatsApp da comunidade — incluído no e-mail de boas-vindas.
const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/KgeLc1mcfzOKkhstaYPHI7';

export function buildWelcomeEmail(p: WelcomeEmailParams): WelcomeEmail {
  const course = (p.course || 'Defenda a sua Fé').toString().trim();
  const name = (p.name || '').toString().trim();
  const user = String(p.user || '').trim();
  const password = String(p.password || '').trim();
  const loginUrl = withUtm('https://fiveonemovement.com/login-aluno', p.campaign || 'welcome');
  const launchLabel = (p.launchLabel || '').toString().trim() || null;

  const firstName = name.split(' ')[0] || name;
  const subject = launchLabel
    ? (firstName
        ? `${firstName}, sua vaga em "${course}" está garantida! — Escola Five One`
        : `Sua vaga em "${course}" está garantida! — Escola Five One`)
    : (firstName
        ? `${firstName}, sua jornada em "${course}" começa agora — Escola Five One`
        : `Sua jornada em "${course}" começa agora — Escola Five One`);

  return {
    subject,
    html: renderHtml({ name, user, password, loginUrl, course, launchLabel }),
    text: renderText({ name, user, password, loginUrl, course, launchLabel }),
  };
}

function renderHtml({ name, user, password, loginUrl, course, launchLabel }: { name?: string | null; user: string; password: string; loginUrl: string; course: string; launchLabel?: string | null }) {
  const presale = !!launchLabel;
  const preheader = presale
    ? `Sua vaga em ${course} está garantida! As aulas abrem em ${launchLabel}.`
    : `Seu acesso à Escola Five One — ${course} está pronto!`;
  const firstName = (name || '').trim().split(' ')[0];
  const greeting = firstName ? escapeHtml(firstName) : 'Aluno(a)';
  const NAVY = '#07101f';
  const NAVY2 = '#0d1f3c';
  const MINT = '#64ffda';
  const yr = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bem-vindo à Escola Five One</title></head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:Inter,system-ui,-apple-system,Arial,sans-serif;">

<!-- Preheader oculto -->
<div style="display:none;max-height:0;overflow:hidden;color:transparent;">${escapeHtml(preheader)}</div>

<!-- Wrapper -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" style="max-width:600px;" cellpadding="0" cellspacing="0">

  <!-- HEADER — bgcolor attribute garante cor em todos os clientes de email -->
  <tr><td bgcolor="${NAVY}" style="background:${NAVY};border-radius:16px 16px 0 0;padding:28px 40px 20px;text-align:center;">
    <img src="https://fiveonemovement.com/pwa-icon-192.png"
         alt="Five One" height="52" style="height:52px;width:52px;display:inline-block;border-radius:10px;" />
    <p style="margin:10px 0 0;color:#9ecfeb;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;font-weight:600;">Escola Five One</p>
  </td></tr>

  <!-- HERO — bgcolor sólido como fallback (gradiente não funciona em todos os clientes) -->
  <tr><td bgcolor="${NAVY2}" style="background:${NAVY2};padding:36px 32px 28px;text-align:center;">
    <!-- Badge -->
    <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto 20px;">
      <tr><td bgcolor="#0d2a3a" style="background:#0d2a3a;border:1px solid #1a5a6e;border-radius:100px;padding:6px 18px;">
        <span style="color:${MINT};font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;">${presale ? '✓ Vaga garantida' : '✓ Acesso criado com sucesso'}</span>
      </td></tr>
    </table>
    <!-- Título -->
    <h1 style="margin:0 0 8px;color:#ffffff;font-size:26px;font-weight:800;line-height:1.3;">
      Bem-vindo(a),
    </h1>
    <h1 style="margin:0 0 16px;color:${MINT};font-size:30px;font-weight:800;line-height:1.2;">
      ${greeting}!
    </h1>
    <p style="margin:0 0 20px;color:#b0cee0;font-size:14px;line-height:1.6;">
      ${presale
        ? 'Sua compra foi confirmada e sua <strong style="color:#ffffff;">vaga está garantida</strong> no curso:'
        : 'Sua conta na Escola Five One foi criada<br/>e você já está matriculado(a) no curso:'}
    </p>
    <!-- Curso destaque — fundo sólido garantido -->
    <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;">
      <tr><td bgcolor="#0b2235" style="background:#0b2235;border:1px solid #1d4a60;border-radius:12px;padding:14px 28px;text-align:center;">
        <p style="margin:0 0 4px;color:#7ab8d4;font-size:10px;letter-spacing:0.15em;text-transform:uppercase;font-weight:600;">Seu curso</p>
        <p style="margin:0;color:${MINT};font-size:20px;font-weight:800;">${escapeHtml(course)}</p>
      </td></tr>
    </table>
    ${presale ? `<p style="margin:20px auto 0;max-width:440px;color:#ffd9a8;font-size:13px;line-height:1.6;">📅 As aulas abrem no lançamento, em <strong style="color:#ffffff;">${escapeHtml(launchLabel || '')}</strong>. Seu acesso aqui libera <strong style="color:#ffffff;">automaticamente</strong> — você não precisa fazer nada.</p>` : ''}
  </td></tr>

  <!-- CREDENCIAIS — fundo branco com bgcolor -->
  <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:28px 32px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
    <p style="margin:0 0 16px;color:#111827;font-size:15px;font-weight:700;">Suas credenciais de acesso:</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td bgcolor="#f1f5f9" style="background:#f1f5f9;border:1px solid #e2e8f0;border-radius:10px 10px 0 0;padding:12px 18px;border-bottom:1px solid #e2e8f0;">
        <p style="margin:0 0 3px;color:#64748b;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Usuário</p>
        <p style="margin:0;color:#0f172a;font-size:14px;font-family:ui-monospace,Courier New,monospace;">${escapeHtml(user)}</p>
      </td></tr>
      <tr><td bgcolor="#f1f5f9" style="background:#f1f5f9;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;padding:12px 18px;">
        <p style="margin:0 0 3px;color:#64748b;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Senha inicial</p>
        <p style="margin:0;color:#0f172a;font-size:14px;font-family:ui-monospace,Courier New,monospace;font-weight:700;letter-spacing:0.05em;">${escapeHtml(password)}</p>
      </td></tr>
    </table>

    <p style="margin:14px 0 0;color:#6b7280;font-size:13px;line-height:1.5;">
      🔒 Guarde com segurança e altere sua senha após o primeiro acesso.
    </p>

    <!-- CTA -->
    <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:24px auto 0;">
      <tr><td bgcolor="${MINT}" style="background:${MINT};border-radius:100px;">
        <a href="${loginUrl}"
           style="display:inline-block;background:${MINT};color:${NAVY};text-decoration:none;padding:15px 36px;border-radius:100px;font-size:15px;font-weight:800;letter-spacing:0.02em;">
          Acessar a Escola Five One →
        </a>
      </td></tr>
    </table>
    <p style="margin:10px 0 0;color:#9ca3af;font-size:12px;text-align:center;">fiveonemovement.com</p>
  </td></tr>

  <!-- PRÓXIMOS PASSOS -->
  <tr><td style="background:#f9fafb;padding:28px 40px;border:1px solid #e5e7eb;">
    <p style="margin:0 0 16px;color:#374151;font-size:14px;font-weight:700;">O que fazer agora:</p>
    <table role="presentation" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:6px 0;color:#4b5563;font-size:13px;line-height:1.5;">
          <span style="color:${MINT};font-weight:700;margin-right:8px;">1.</span>Entre no nosso <a href="${WHATSAPP_GROUP_URL}" style="color:#25D366;font-weight:700;text-decoration:none;">grupo do WhatsApp</a> para avisos e novidades
        </td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#4b5563;font-size:13px;line-height:1.5;">
          <span style="color:${MINT};font-weight:700;margin-right:8px;">2.</span>${presale ? 'Guarde suas <strong>credenciais</strong> (acima) com segurança para o lançamento' : 'Acesse <strong>fiveonemovement.com</strong> e faça seu login'}
        </td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#4b5563;font-size:13px;line-height:1.5;">
          <span style="color:${MINT};font-weight:700;margin-right:8px;">3.</span>${presale ? `Em <strong>${escapeHtml(launchLabel || '')}</strong>, acesse <strong>fiveonemovement.com</strong> — suas aulas estarão liberadas` : 'Vá em <strong>Perfil</strong> e altere sua senha'}
        </td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#4b5563;font-size:13px;line-height:1.5;">
          <span style="color:${MINT};font-weight:700;margin-right:8px;">4.</span>${presale ? `Comece sua jornada em <strong>${escapeHtml(course)}</strong> assim que abrir 🚀` : `Acesse o curso <strong>${escapeHtml(course)}</strong> e comece sua jornada`}
        </td>
      </tr>
    </table>
  </td></tr>

  <!-- FOOTER -->
  <tr><td style="background:${NAVY};border-radius:0 0 16px 16px;padding:24px 40px;text-align:center;">
    <p style="margin:0 0 8px;color:rgba(255,255,255,0.4);font-size:12px;">Se não reconhece este e-mail, ignore esta mensagem.</p>
    <p style="margin:0;color:rgba(255,255,255,0.25);font-size:11px;">© ${yr} Five One — Todos os direitos reservados</p>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

function renderText({ name, user, password, loginUrl, course, launchLabel }: { name?: string | null; user: string; password: string; loginUrl: string; course: string; launchLabel?: string | null }) {
  const firstName = (name || '').trim().split(' ')[0] || 'Aluno(a)';
  const presale = !!launchLabel;
  return [
    `Bem-vindo(a) à Escola Five One, ${firstName}!`,
    '',
    presale
      ? `Sua compra foi confirmada e sua vaga no curso "${course}" está garantida.`
      : `Seu acesso ao curso "${course}" foi criado com sucesso.`,
    presale ? `As aulas abrem no lançamento, em ${launchLabel}. Seu acesso libera automaticamente.` : '',
    '',
    'SUAS CREDENCIAIS:',
    `Usuário: ${user}`,
    `Senha: ${password}`,
    '',
    `Acessar: ${loginUrl}`,
    '',
    'PRÓXIMOS PASSOS:',
    `1. Entre no nosso grupo do WhatsApp: ${WHATSAPP_GROUP_URL}`,
    presale
      ? '2. Guarde suas credenciais com segurança para o lançamento'
      : '2. Acesse fiveonemovement.com e faça seu login',
    presale
      ? `3. Em ${launchLabel}, acesse fiveonemovement.com — suas aulas estarão liberadas`
      : '3. Vá em Perfil e altere sua senha',
    presale
      ? `4. Comece sua jornada em "${course}" assim que abrir`
      : `4. Acesse o curso "${course}" e comece sua jornada`,
    '',
    'Se não reconhece este e-mail, ignore esta mensagem.',
    '',
    `© ${new Date().getFullYear()} Five One — Todos os direitos reservados`,
  ].join('\n');
}

function escapeHtml(str: string) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function withUtm(url: string, campaign: string) {
  try {
    const u = new URL(url);
    u.searchParams.set('utm_source', 'email');
    u.searchParams.set('utm_medium', 'transactional');
    u.searchParams.set('utm_campaign', campaign);
    return u.toString();
  } catch {
    return url;
  }
}

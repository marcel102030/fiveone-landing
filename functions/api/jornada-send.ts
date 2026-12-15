// /functions/api/jornada-send.ts
// Cloudflare Pages Function — envia o resultado do Teste de Maturidade por e-mail
// (Resend) com o PDF anexo, + notificação interna para a Five One.

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const IG_URL = "https://instagram.com/marcelojunior.fiveone";
const IG_HANDLE = "@marcelojunior.fiveone";

interface Payload {
  name: string;
  email: string;
  phone?: string;
  stage: number;
  stageName: string;
  stageTagline?: string;
  areas?: Array<{ label: string; level: number; score: number }>;
  developCourse?: string;
  pdf?: { filename: string; base64: string };
}

type Env = {
  RESEND_API_KEY: string;
  RESEND_FROM?: string;
  RESEND_REPLY_TO?: string;
};

function escapeHtml(input: string) {
  return (input ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export const onRequest = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (method === "GET") {
    return new Response(JSON.stringify({ ok: true, message: "Use POST to /api/jornada-send" }), {
      status: 200,
      headers: { "content-type": "application/json", ...CORS_HEADERS },
    });
  }
  if (method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "POST, OPTIONS", ...CORS_HEADERS },
    });
  }

  try {
    const body = (await request.json()) as Payload;
    const { name, email, stage, stageName } = body;
    if (!name || !email || !stage || !stageName) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "content-type": "application/json", ...CORS_HEADERS },
      });
    }

    // Anexo é opcional: se vier, valida que parece PDF.
    const pdf = body.pdf;
    if (pdf) {
      const looksPdf = typeof pdf.base64 === "string" && pdf.base64.startsWith("JVBER");
      if (!looksPdf || pdf.base64.length < 2000) {
        return new Response(JSON.stringify({ error: "Invalid PDF attachment" }), {
          status: 422,
          headers: { "content-type": "application/json", ...CORS_HEADERS },
        });
      }
    }

    const fromAddress =
      env.RESEND_FROM && env.RESEND_FROM.trim().length > 0
        ? env.RESEND_FROM
        : "Jornada Cristã <jornada@fiveonemovement.com>";
    const replyTo =
      env.RESEND_REPLY_TO && env.RESEND_REPLY_TO.trim().length > 0
        ? env.RESEND_REPLY_TO
        : "escolafiveone@gmail.com";

    const html = buildCustomerHtml(body);

    const areasRows = (body.areas ?? [])
      .map(
        (a) =>
          `<tr><td style="padding:3px 10px 3px 0">${escapeHtml(a.label)}</td><td style="padding:3px 0"><strong>nível ${a.level} · ${a.score}/100</strong></td></tr>`,
      )
      .join("");
    const notifyHtml = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#333;line-height:1.6">
        <h2 style="color:#0a192f;margin:0 0 16px">🧭 Nova resposta — Teste de Maturidade (Jornada Cristã)</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
          <tr><td style="padding:6px 12px 6px 0;color:#777;width:120px">Nome</td><td><strong>${escapeHtml(name)}</strong></td></tr>
          <tr><td style="padding:6px 12px 6px 0;color:#777">E-mail</td><td>${escapeHtml(email)}</td></tr>
          <tr><td style="padding:6px 12px 6px 0;color:#777">Telefone</td><td>${escapeHtml(body.phone ?? "—")}</td></tr>
          <tr><td style="padding:6px 12px 6px 0;color:#777">Etapa</td><td><strong style="color:#0a8f6f">${stage}. ${escapeHtml(stageName)}</strong></td></tr>
        </table>
        <h3 style="color:#0a192f;margin:0 0 8px">Áreas</h3>
        <table style="border-collapse:collapse">${areasRows}</table>
        <hr style="margin:20px 0;border:none;border-top:1px solid #ddd" />
        <p style="font-size:12px;color:#999">Notificação automática — Five One</p>
      </div>`;

    const NOTIFY_TO = "escolafiveone@gmail.com";
    const [resendResp] = await Promise.all([
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: email,
          subject: `Seu resultado — Etapa ${stage}: ${stageName} | Jornada Cristã`,
          html,
          reply_to: replyTo,
          ...(pdf ? { attachments: [{ filename: pdf.filename, content: pdf.base64 }] } : {}),
        }),
      }),
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: NOTIFY_TO,
          subject: `[Jornada] ${name} — Etapa ${stage}: ${stageName}`,
          html: notifyHtml,
        }),
      }),
    ]);

    const data = await resendResp.json();
    if (!resendResp.ok) {
      console.error("jornada-send Resend error:", data);
      return new Response(JSON.stringify({ error: "Email send failed", detail: data }), {
        status: 502,
        headers: { "content-type": "application/json", ...CORS_HEADERS },
      });
    }

    return new Response(JSON.stringify({ ok: true, id: (data as any)?.id }), {
      status: 200,
      headers: { "content-type": "application/json", ...CORS_HEADERS },
    });
  } catch (err) {
    console.error("jornada-send unhandled error:", err);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { "content-type": "application/json", ...CORS_HEADERS },
    });
  }
};

function buildCustomerHtml(p: Payload): string {
  const first = escapeHtml((p.name || "").split(" ")[0] || "");
  const areas = (p.areas ?? [])
    .map(
      (a) => `
      <tr>
        <td style="padding:6px 0;color:#cfd8dc;font-size:14px">${escapeHtml(a.label)}</td>
        <td style="padding:6px 0;color:#64ffda;font-size:14px;text-align:right;white-space:nowrap">
          nível ${a.level} · ${a.score}/100
        </td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="color-scheme" content="light dark" />
<meta name="supported-color-schemes" content="light dark" />
<title>Seu resultado — Jornada Cristã</title>
</head>
<body style="margin:0;padding:0;background:#0a192f;">
  <div style="max-width:560px;margin:0 auto;padding:28px 22px;font-family:Arial,Helvetica,sans-serif;color:#e6f1ff;">
    <p style="margin:0 0 6px;color:#64ffda;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;font-weight:bold;">Jornada Cristã</p>
    <h1 style="margin:0 0 6px;font-size:24px;color:#ffffff;">Olá, ${first}!</h1>
    <p style="margin:0 0 20px;color:#8892b0;font-size:15px;line-height:1.6;">
      Seu Teste de Maturidade está pronto. Hoje você está na etapa:
    </p>

    <div style="background:#112240;border:1px solid rgba(100,255,218,0.25);border-radius:14px;padding:20px;margin-bottom:20px;">
      <p style="margin:0;color:#64ffda;font-size:13px;text-transform:uppercase;letter-spacing:1px;">Sua etapa</p>
      <p style="margin:6px 0 0;color:#ffffff;font-size:26px;font-weight:bold;">${p.stage}. ${escapeHtml(p.stageName)}</p>
      ${p.stageTagline ? `<p style="margin:4px 0 0;color:#8892b0;font-size:14px;">${escapeHtml(p.stageTagline)}</p>` : ""}
    </div>

    ${
      areas
        ? `<div style="background:#112240;border-radius:14px;padding:18px 20px;margin-bottom:20px;">
            <p style="margin:0 0 8px;color:#64ffda;font-size:13px;text-transform:uppercase;letter-spacing:1px;">Suas 4 áreas</p>
            <table style="width:100%;border-collapse:collapse;">${areas}</table>
          </div>`
        : ""
    }

    <p style="margin:0 0 20px;color:#ccd6f6;font-size:15px;line-height:1.6;">
      O <strong>PDF completo</strong> está anexado a este e-mail, com sua etapa, o detalhe de cada área
      e por onde começar. Guarde-o e <strong>refaça o teste em 3 meses</strong> para ver o seu crescimento.
    </p>

    <!-- Instagram -->
    <div style="background:#112240;border-radius:14px;padding:18px 20px;margin-bottom:24px;text-align:center;">
      <p style="margin:0 0 10px;color:#ccd6f6;font-size:15px;">Caminhe com a gente no dia a dia:</p>
      <a href="${IG_URL}" style="display:inline-block;background:#64ffda;color:#0a192f;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 22px;border-radius:10px;">
        Seguir ${IG_HANDLE} no Instagram
      </a>
    </div>

    <p style="margin:0;color:#8892b0;font-size:13px;line-height:1.6;">
      Um abraço,<br/>Marcelo e equipe Five One
    </p>
  </div>
</body>
</html>`;
}

// Cloudflare Pages Function — Open Graph por rota (middleware global).
//
// Problema: o site é uma SPA, então TODAS as rotas servem o mesmo index.html.
// Como crawlers (WhatsApp/Facebook/Twitter) não executam JS, qualquer link
// compartilhado mostrava as meta tags padrão do index.html (que eram do Quiz).
//
// Aqui interceptamos as rotas públicas conhecidas e injetamos as meta tags
// (og:* / twitter:*) corretas de cada uma ANTES de servir. Rotas não mapeadas
// (assets, /api/*, /c/*, /para-ler/:post — que tem função própria) passam
// direto via next().

interface Env {
  ASSETS: { fetch: (input: RequestInfo | URL) => Promise<Response> };
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}

const SITE = "https://fiveonemovement.com";
const DEFAULT_IMAGE = `${SITE}/assets/og-image.jpg`;

type RouteMeta = {
  title: string;
  description: string;
  url: string;
  image?: string;
  type?: string;
};

// Cada rota pública com seu card único.
const ROUTE_META: Record<string, RouteMeta> = {
  "/": {
    title: "Five One — Movimento dos 5 Ministérios",
    description:
      "Cursos bíblicos com fundamento teológico, treinamentos dos 5 Ministérios e o Teste dos 5 Ministérios. Comece pelo Curso de Apologética.",
    url: `${SITE}/`,
  },
  "/para-ler": {
    title: "Para Ler | Five One",
    description:
      "Leituras teológicas, ministeriais e práticas do Five One sobre os 5 ministérios, vida cristã, apologética, igreja e cultura.",
    url: `${SITE}/para-ler`,
    image: `${SITE}/assets/og-para-ler.png`,
  },
  "/cursos": {
    title: "Cursos e Treinamentos | Five One",
    description:
      "Cursos bíblicos online e treinamentos dos 5 Ministérios para igrejas. Fundamento teológico, linguagem clara e aplicação prática.",
    url: `${SITE}/cursos`,
    image: `${SITE}/assets/og-cursos.jpg`,
  },
  "/cursos/apologetica": {
    title: "Curso de Apologética | Five One",
    description:
      "Aprenda a defender a fé com solidez bíblica e racional. 20 aulas em vídeo, do básico ao avançado, com certificado.",
    url: `${SITE}/cursos/apologetica`,
    image: `${SITE}/assets/og-cursos.jpg`,
  },
  "/cursos/viva-o-seu-chamado": {
    title: "Viva o seu Chamado | Curso dos 5 Ministérios",
    description:
      "21 aulas para estudar os 5 ministérios de Efésios 4, entender qual é o seu dom e servir com ele em casa, na igreja e no trabalho.",
    url: `${SITE}/cursos/viva-o-seu-chamado`,
    image: `${SITE}/assets/og-viva-o-seu-chamado-2.jpg`,
  },
  "/contato": {
    title: "Contato | Five One",
    description:
      "Conecte-se com o Five One. Siga no Instagram, YouTube e TikTok, fale no WhatsApp ou envie uma mensagem.",
    url: `${SITE}/contato`,
  },
  "/descubra-seu-dom": {
    title: "Descubra seu Dom Ministerial - Five One",
    description:
      "Faça o teste e descubra qual dos 5 ministérios está mais presente na sua vida: Apóstolo, Profeta, Evangelista, Pastor ou Mestre.",
    url: `${SITE}/descubra-seu-dom`,
    image: `${SITE}/assets/og-teste-ministerios.png`,
  },
};

// Branding próprio da Rede de Igrejas nas Casas (domínio redeigrejanascasas.com).
const REDE_SITE = "https://redeigrejanascasas.com";
const REDE_META: RouteMeta = {
  title: "Rede de Igrejas nas Casas | Five One",
  description:
    "Igrejas pequenas que se reúnem em casas em Campina Grande - PB. Estudo bíblico na sexta e culto no sábado, às 19h.",
  url: `${REDE_SITE}/`,
  image: `${REDE_SITE}/rede-favicon-192.png`,
};

export const onRequest = async (ctx: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}) => {
  const { request, env, next } = ctx;
  if (request.method !== "GET") return next();

  const url = new URL(request.url);
  let path = url.pathname.replace(/\/+$/, "");
  if (path === "") path = "/";

  // ── Arquivo de build que não existe (ou ainda não chegou neste ponto da CDN
  // durante uma publicação): sem isto a Pages devolve o index.html com o cache
  // "immutable" de /assets/*, e o site fica em branco para quem recebe a cópia.
  if (path.startsWith("/assets/")) {
    const asset = await next();
    if (!(asset.headers.get("content-type") || "").includes("text/html")) return asset;
    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  // ── Renomeado: /insights → /para-ler (301 preserva SEO e links antigos) ────
  if (path === "/insights" || path.startsWith("/insights/")) {
    const dest = `${url.origin}/para-ler${path.slice("/insights".length)}${url.search}`;
    return Response.redirect(dest, 301);
  }

  // A plataforma do aluno roda no próprio fiveonemovement.com: o domínio
  // escolafiveone.com expirou em 20/10/2026. O bloco abaixo só vale se ele voltar.

  // ── escolafiveone.com → só serve rotas da plataforma ──────────────────────
  if (url.hostname === "escolafiveone.com") {
    // Arquivos estáticos na raiz — sempre permitidos (ícones, manifest, favicons, etc.)
    // NOTA: path === "/" NÃO está aqui — a raiz redireciona para /plataforma
    const isStaticFile =
      path.endsWith(".png") ||
      path.endsWith(".jpg") ||
      path.endsWith(".ico") ||
      path.endsWith(".svg") ||
      path.endsWith(".webmanifest") ||
      path.endsWith(".json") ||
      path.endsWith(".txt") ||
      path.endsWith(".xml") ||
      path.endsWith(".js") ||
      path.endsWith(".css") ||
      path.endsWith(".woff") ||
      path.endsWith(".woff2") ||
      path.endsWith(".ttf");

    const isPlataformaPath =
      isStaticFile ||
      path.startsWith("/plataforma") ||
      path.startsWith("/login-aluno") ||
      path.startsWith("/esqueci-senha") ||
      path.startsWith("/redefinir-senha") ||
      path.startsWith("/certificado") ||
      path.startsWith("/certificados") ||
      path.startsWith("/resultado") ||
      path.startsWith("/perfil") ||
      path.startsWith("/meu-progresso") ||
      path.startsWith("/favoritos") ||
      path.startsWith("/curso/") ||
      path.startsWith("/streamer") ||
      path.startsWith("/modulos") ||
      path.startsWith("/admin") ||
      path.startsWith("/c/") ||
      path.startsWith("/api/") ||
      path.startsWith("/assets/") ||
      path.startsWith("/blog/") ||
      path.startsWith("/rede/");

    if (!isPlataformaPath) {
      return Response.redirect(new URL("/plataforma", request.url).toString(), 302);
    }
    return next();
  }

  // ── redeigrejanascasas.com: favicon + meta próprios da Rede ───────────────
  // A SPA serve o mesmo index.html (logo/meta do Five One). Aqui, para o
  // domínio da rede, trocamos o favicon e as meta tags para a logo da rede
  // aparecer na busca do Google e nos compartilhamentos.
  if (
    url.hostname === "redeigrejanascasas.com" ||
    url.hostname === "www.redeigrejanascasas.com"
  ) {
    const isAsset =
      /\.[a-z0-9]+$/i.test(path) ||
      path.startsWith("/api/") ||
      path.startsWith("/assets/") ||
      path.startsWith("/c/");
    if (isAsset) return next();

    const redeResp = await env.ASSETS.fetch(new URL("/index.html", request.url));
    if (!redeResp.ok) return next();
    let redeHtml = await redeResp.text();
    // Canonical próprio (sempre sem www) — sem isto o Google trata a rede como
    // cópia do fiveonemovement.com (mesmo HTML) e não indexa.
    const canonical = `${REDE_SITE}${path === "/" ? "/" : path}`;
    redeHtml = injectMeta(redeHtml, { ...REDE_META, url: canonical });
    redeHtml = injectRedeFavicon(redeHtml);
    redeHtml = injectCanonical(redeHtml, canonical);
    return new Response(redeHtml, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=0, must-revalidate",
      },
    });
  }

  const meta = ROUTE_META[path];
  if (!meta) return next(); // assets, /api/*, /c/*, /para-ler/:post, etc.

  // /para-ler usa a capa do post em destaque (ou o mais recente) como imagem.
  const resolved = { ...meta };
  if (path === "/para-ler") {
    const cover = await featuredPostCover(env);
    if (cover) resolved.image = cover;
  }

  // Carrega o index.html base e injeta as meta tags da rota.
  const indexResp = await env.ASSETS.fetch(new URL("/index.html", request.url));
  if (!indexResp.ok) return next();
  let html = await indexResp.text();
  html = injectMeta(html, resolved);

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
};

// ── Helpers ───────────────────────────────────────────────────

/**
 * Busca a capa do post em destaque (is_featured) ou, na falta, do mais recente,
 * e devolve uma versão otimizada 1200×630 (via weserv) para o card OG.
 */
async function featuredPostCover(env: Env): Promise<string | null> {
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
    const api =
      `${env.SUPABASE_URL}/rest/v1/platform_blog_post` +
      `?status=eq.published&cover_url=not.is.null` +
      `&order=is_featured.desc,published_at.desc&limit=1&select=cover_url`;
    const resp = await fetch(api, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        Accept: "application/json",
      },
    });
    if (!resp.ok) return null;
    const rows = (await resp.json()) as { cover_url?: string }[];
    const cover = Array.isArray(rows) ? rows[0]?.cover_url : null;
    if (!cover) return null;
    const noProto = String(cover).replace(/^https?:\/\//i, "");
    return (
      "https://images.weserv.nl/?url=" +
      encodeURIComponent("ssl:" + noProto) +
      "&w=1200&h=630&fit=cover&a=attention&output=jpg&q=82"
    );
  } catch {
    return null;
  }
}

function escapeAttr(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function injectMeta(html: string, meta: RouteMeta): string {
  const title = escapeAttr(meta.title);
  const desc = escapeAttr(meta.description);
  const image = escapeAttr(meta.image || DEFAULT_IMAGE);
  const url = escapeAttr(meta.url);
  const type = escapeAttr(meta.type || "website");

  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  out = replaceMeta(out, /name="description"/i, `<meta name="description" content="${desc}" />`);
  out = replaceMeta(out, /property="og:title"/i, `<meta property="og:title" content="${title}" />`);
  out = replaceMeta(out, /property="og:description"/i, `<meta property="og:description" content="${desc}" />`);
  out = replaceMeta(out, /property="og:image"/i, `<meta property="og:image" content="${image}" />`);
  out = replaceMeta(out, /property="og:url"/i, `<meta property="og:url" content="${url}" />`);
  out = replaceMeta(out, /property="og:type"/i, `<meta property="og:type" content="${type}" />`);
  out = replaceMeta(out, /name="twitter:title"/i, `<meta name="twitter:title" content="${title}" />`);
  out = replaceMeta(out, /name="twitter:description"/i, `<meta name="twitter:description" content="${desc}" />`);
  out = replaceMeta(out, /name="twitter:image"/i, `<meta name="twitter:image" content="${image}" />`);
  return out;
}

/** Insere (ou substitui) a tag <link rel="canonical">. */
function injectCanonical(html: string, canonicalUrl: string): string {
  const tag = `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`;
  const out = html.replace(/<link[^>]+rel="canonical"[^>]*>/gi, "");
  return out.replace(/<\/head>/i, `${tag}</head>`);
}

/** Troca os ícones do Five One pelos da Rede e remove o manifest (a rede não é
 * um app instalável — sem manifest o Chrome não oferece "Instalar Five One"). */
function injectRedeFavicon(html: string): string {
  let out = html
    .replace(/<link[^>]+rel="icon"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="shortcut icon"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="apple-touch-icon"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="manifest"[^>]*>/gi, "");
  const icons =
    '<link rel="icon" type="image/png" sizes="192x192" href="/rede-favicon-192.png?v=1" />' +
    '<link rel="icon" type="image/png" sizes="96x96" href="/rede-favicon-96.png?v=1" />' +
    '<link rel="shortcut icon" href="/rede-favicon-96.png?v=1" />' +
    '<link rel="apple-touch-icon" href="/rede-favicon-192.png?v=1" />';
  out = out.replace(/<\/head>/i, `${icons}</head>`);
  return out;
}

/**
 * Substitui uma <meta> existente (identificada por um atributo) pelo novo
 * conteúdo, ou insere antes de </head> se não existir.
 */
function replaceMeta(html: string, matcher: RegExp, replacement: string): string {
  const metaRegex = new RegExp(`<meta[^>]*${matcher.source}[^>]*>`, "i");
  if (metaRegex.test(html)) {
    return html.replace(metaRegex, replacement);
  }
  return html.replace(/<\/head>/i, `${replacement}</head>`);
}

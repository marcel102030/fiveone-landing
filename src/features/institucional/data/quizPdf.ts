// Paywall do PDF do Teste dos 5 Ministérios.
//
// COMO LIGAR O MODO PAGO:
//   1. Crie o produto "Perfil Ministerial em PDF" (R$ 12,90) na Hotmart.
//   2. Cole o link do checkout em PDF_CHECKOUT_URL abaixo.
//   3. No servidor (Cloudflare → Pages → Settings → Environment variables),
//      defina HOTMART_PDF_PRODUCT_IDS com o id/código do produto (separe por
//      vírgula se houver mais de um). É isso que faz o webhook entregar o PDF.
//   4. Na Hotmart, aponte a "página de obrigado" para:  /meu-pdf
//
// Enquanto PDF_CHECKOUT_URL estiver vazio, o PDF continua GRÁTIS (como hoje):
// baixa na hora e vai no e-mail automático. Nada quebra.

export const PDF_CHECKOUT_URL = ""; // ex.: "https://pay.hotmart.com/XXXXXXXXX"
export const PDF_PRICE = "R$ 12,90";

/** true quando o modo pago está ligado (há link de checkout configurado). */
export const PDF_PAID = PDF_CHECKOUT_URL.trim() !== "";

/** Monta a URL do checkout com e-mail pré-preenchido e o token do resultado (src). */
export function pdfCheckoutUrl(email: string, token: string): string {
  const base = PDF_CHECKOUT_URL.trim();
  if (!base) return "";
  const sep = base.includes("?") ? "&" : "?";
  const params = new URLSearchParams();
  if (email) params.set("email", email);
  if (token) params.set("src", token);
  const qs = params.toString();
  return qs ? `${base}${sep}${qs}` : base;
}

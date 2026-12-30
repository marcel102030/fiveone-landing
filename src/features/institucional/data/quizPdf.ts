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

export const PDF_CHECKOUT_URL = "https://pay.hotmart.com/U109162313B";
export const PDF_PRICE = "R$ 12,90";

/** true quando o modo pago está ligado (há link de checkout configurado). */
export const PDF_PAID = PDF_CHECKOUT_URL.trim() !== "";

/** Junta o e-mail (já preenchido) e o código do resultado (src) ao link do checkout. */
export function checkoutWithResult(base: string, email?: string | null, token?: string | null): string {
  if (!base.trim()) return "";
  const url = new URL(base.trim());
  if (email) url.searchParams.set("email", email);
  if (token) url.searchParams.set("src", token);
  return url.toString();
}

export const pdfCheckoutUrl = (email: string, token: string) => checkoutWithResult(PDF_CHECKOUT_URL, email, token);

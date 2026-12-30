import { VIVA_HOTMART_URL } from "./courses";
import { checkoutWithResult } from "./quizPdf";

const TOKEN_RE = /^[0-9a-f-]{36}$/i;

/** Checkout do curso. O código do resultado faz o PDF do teste ir junto na compra. */
export function vivaCheckoutUrl({ email, token }: { email?: string | null; token?: string | null } = {}): string {
  return checkoutWithResult(VIVA_HOTMART_URL, email, token && TOKEN_RE.test(token) ? token : null);
}

/** Página de venda do curso, levando o código do resultado de quem fez o teste. */
export const vivaPageUrl = (token?: string | null) =>
  `/cursos/viva-o-seu-chamado${token ? `?r=${encodeURIComponent(token)}` : ""}`;

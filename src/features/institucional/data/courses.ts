// ── Configuração de lançamento ──────────────────────────────────────────────
// Quando APOLOGETICA_LAUNCHED = false  → mostra contador + lista de espera
// Quando APOLOGETICA_LAUNCHED = true   → mostra botão de compra normal
// Troque para true no dia do lançamento.
export const APOLOGETICA_LAUNCHED = false;
// Apologética pausada por ora → "Em breve" (sem venda). Quando quiser reabrir a
// pré-venda, volte APOLOGETICA_PRESALE para true.
export const APOLOGETICA_PRESALE = false;
export const APOLOGETICA_LAUNCH_DATE = new Date("2026-11-20T09:00:00-03:00");

// ── Curso "Viva o seu Chamado" (Curso dos 5 Ministérios) ────────────────────
// Preço: R$ 39,90 para os 50 primeiros alunos, sem data de fim. A troca para o
// preço cheio é manual, quando o Marcelo pedir: iguale VIVA_PRICE a
// VIVA_PRICE_FULL e revise VIVA_INSTALLMENTS (e o quiz-nurture-run.ts).
// Pré-venda: vende AGORA, com a moldura de
// que o acesso libera no lançamento (VIVA_LAUNCH_DATE). No lançamento saem 5
// aulas de uma vez e, depois, 1 aula nova por semana. Quem compra na pré-venda
// ganha o Livro dos 5 Ministérios (liberado no dia do lançamento).
// Quando lançar de fato, deixe VIVA_LAUNCHED = true (acesso imediato).
// ⚠️ A venda só ativa quando VIVA_HOTMART_URL estiver preenchido (link do
//    checkout da pré-venda). Sem ele, a página mostra a lista de espera.
export const VIVA_LAUNCHED = false;
export const VIVA_PRESALE = true;
export const VIVA_LAUNCH_DATE = new Date("2027-02-10T09:00:00-03:00");
// Produto próprio na Hotmart (id 9493961).
export const VIVA_HOTMART_URL = "https://pay.hotmart.com/Y109289455E";

// Jornada Cristã: checkout próprio, separado do "Viva o seu Chamado".
export const JORNADA_HOTMART_URL = "https://pay.hotmart.com/D106250318V";

export const VIVA_PRICE: string = "R$ 39,90";       // preço dos primeiros alunos
export const VIVA_PRICE_FULL: string = "R$ 59,90";  // preço depois dos primeiros alunos
export const VIVA_DISCOUNT = VIVA_PRICE !== VIVA_PRICE_FULL;
export const VIVA_DISCOUNT_LABEL = "50 primeiros alunos";
// Parcelamento conferido no checkout da Hotmart em 30/12/2026.
export const VIVA_INSTALLMENTS = "5x de R$ 8,83";
export const VIVA_INSTALLMENTS_TOTAL = "R$ 44,15";

// Fonte única de dados dos cursos.
// Importada pela Home (CourseShowcase) e pela página /cursos.
// Altere aqui — reflete automaticamente em todos os lugares.

import coverEntendes from "../assets/images/EntendesOqueler.png";
import coverFimDosTempos from "../assets/images/IntroducaoAoFimDostempos.png";
import coverApologetica from "../assets/images/capa_curso_apologetica.jpg";

export type UpcomingCourse = {
  title: string;
  description: string;
  category: string;
  coverUrl?: string; // imagem de capa 1200×630px — quando disponível, aparece no topo do card
};

export const UPCOMING_COURSES: UpcomingCourse[] = [
  {
    title: "Entendes o que lês?",
    description:
      "Você lê a Bíblia, mas nem sempre sai com clareza do que leu? Neste curso você aprende a entender o texto bíblico do jeito certo — sem complicar.",
    category: "Estudo Bíblico",
    coverUrl: coverEntendes,
  },
  {
    title: "Introdução ao Fim dos Tempos",
    description:
      "O que a Bíblia realmente diz sobre os últimos dias? Um curso baseado nas Escrituras para entender a escatologia sem sensacionalismo e com fundamento sólido.",
    category: "Teologia",
    coverUrl: coverFimDosTempos,
  },
  {
    title: "Defenda a sua Fé",
    description:
      "Introdução à Apologética Cristã: aprenda a defender a sua fé com solidez bíblica e racional, com linguagem clara e exemplos do dia a dia.",
    category: "Apologética",
    coverUrl: coverApologetica,
  },
];

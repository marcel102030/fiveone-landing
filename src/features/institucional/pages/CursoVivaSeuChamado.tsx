import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import instrutorFoto from "../assets/images/marcelo-viva.webp";
import logoUrl from "../../../assets/images/logo-fiveone-white-small.png";
import CourseWaitlist from "../components/CourseWaitlist";
import { VIVA_LAUNCHED, VIVA_PRESALE, VIVA_LAUNCH_DATE, VIVA_HOTMART_URL, VIVA_PRICE, VIVA_PRICE_FULL, VIVA_DISCOUNT, VIVA_DISCOUNT_LABEL, VIVA_INSTALLMENTS, VIVA_INSTALLMENTS_TOTAL } from "../data/courses";

const HOTMART_CHECKOUT_URL = VIVA_HOTMART_URL;
const PRICE = VIVA_PRICE;
const PRICE_FULL = VIVA_PRICE_FULL;

// Vídeo de apresentação do curso — quando tiver o vídeo, cole o embed aqui
// (YouTube/Vimeo). Enquanto ficar vazio, a seção de vídeo não aparece.
const COURSE_VIDEO_EMBED = "";

// ── Metadados do curso ────────────────────────────────────────────────────────

const COURSE_TITLE = "Viva o seu Chamado";
const COURSE_SUBTITLE = "Curso dos 5 Ministérios";
const COURSE_DESCRIPTION =
  "Um curso sobre os 5 ministérios de Efésios 4. Em 21 aulas, você vai estudar cada ministério na Bíblia, entender qual é o seu dom e aprender a servir com ele em casa, na igreja e no trabalho.";

// ── Grade de aulas (Curso dos 5 Ministérios) ────────────────────────────────
const COURSE_MODULES: { title: string; lessons: string[] }[] = [
  {
    title: "Fundamentos: O caminho para o seu Chamado",
    lessons: [
      "Entendendo o que é chamado e propósito",
      "A relação da Trindade e os dons",
      "O propósito dos 5 Ministérios",
      "A imagem de Cristo e os 5 Ministérios",
      "Exercendo o sacerdócio a partir do meu chamado",
    ],
  },
  {
    title: "Identidade: O caminho para conhecer o seu dom",
    lessons: [
      "O ministério apostólico e o envio da Igreja",
      "O ministério profético e a fidelidade a Deus",
      "O ministério evangelístico e o anúncio das boas-novas",
      "O ministério pastoral e o cuidado do rebanho",
      "O ministério de mestre e a formação na Palavra",
    ],
  },
  {
    title: "Maturidade: O caminho para um dom saudável",
    lessons: [
      "Quando o dom opera na imaturidade",
      "Reconhecendo os pontos cegos do meu dom",
      "O processo de amadurecimento em cada ministério",
      "A dependência mútua entre os cinco ministérios",
    ],
  },
  {
    title: "Prática: O caminho para viver o chamado no dia a dia",
    lessons: [
      "Vivendo o chamado na família e nos relacionamentos",
      "Vivendo o chamado no trabalho e na sociedade",
      "Servindo com limites saudáveis",
    ],
  },
  {
    title: "Multiplicação: O caminho para formar outros",
    lessons: [
      "Dom principal, dom secundário e as fases do chamado",
      "Disciplinas espirituais que fortalecem o chamado",
      "Formando e enviando outros no chamado deles",
      "Meu plano para os próximos 90 dias",
    ],
  },
];

const TOTAL_LESSONS = COURSE_MODULES.reduce((acc, m) => acc + m.lessons.length, 0);
const TOTAL_MODULES = COURSE_MODULES.length;

// ── Conteúdo de marketing (editável aqui) ─────────────────────────────────────

const FOR_WHOM = [
  {
    title: "Quem fez o teste",
    description:
      "Você já fez o Teste dos 5 Ministérios e quer desenvolver o dom que apareceu no resultado.",
  },
  {
    title: "Líderes e pastores",
    description:
      "Você quer conhecer os dons da sua equipe e cuidar melhor das pessoas que servem com você.",
  },
  {
    title: "Quem ainda procura o seu lugar",
    description:
      "Você ama a Deus e quer servir, mas ainda não sabe onde se encaixa na igreja.",
  },
];

// ── Perguntas que o leitor reconhece ─────────────────────────────────────────
const PROBLEMS = [
  "Você sente que Deus te chamou, mas não sabe exatamente para quê.",
  "Já tentou servir na igreja, mas nunca se encaixou de verdade.",
  "Sabe qual é o seu dom, mas não sabe como desenvolver.",
  "Tenta fazer de tudo na igreja e termina cansado.",
];

const INCLUDED = [
  `${TOTAL_LESSONS} aulas em vídeo`,
  "Material de apoio em PDF em cada módulo",
  "Acesso por 1 ano, no celular ou no computador",
  "Certificado de conclusão",
];

// Garantia: 30 dias pela Hotmart, contados da compra. Quem compra na pré-venda
// pode pedir até PRESALE_REFUND_LABEL; depois dos 30 dias o Marcelo devolve à mão
// (a Hotmart permite até 60 dias depois da compra).
const PRESALE_REFUND_LABEL = "17 de fevereiro";
const REFUND_WHATSAPP_URL =
  "https://wa.me/5583989004764?text=" +
  encodeURIComponent("Olá! Quero pedir o reembolso do curso Viva o seu Chamado.");

const FAQ_ITEMS: { q: string; a: ReactNode }[] = [
  ...(VIVA_DISCOUNT
    ? [
        {
          q: `Até quando vale o preço de ${PRICE}?`,
          a: `Ele vale para os ${VIVA_DISCOUNT_LABEL}, sem data marcada para acabar. Depois, o curso passa a custar ${PRICE_FULL}. Você paga ${PRICE} à vista ou ${VIVA_INSTALLMENTS} no cartão (total de ${VIVA_INSTALLMENTS_TOTAL}).`,
        },
      ]
    : []),
  {
    q: "O que recebo comprando na pré-venda?",
    a: `Você garante o curso${VIVA_DISCOUNT ? ` com o preço especial dos ${VIVA_DISCOUNT_LABEL} (de ${PRICE_FULL} por ${PRICE})` : ""} e ganha, de bônus, o Livro dos 5 Ministérios. No dia do lançamento (${VIVA_LAUNCH_DATE.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}) são liberadas 5 aulas de uma vez e, depois, uma nova aula por semana.`,
  },
  {
    q: "Como funciona o acesso ao curso?",
    a: "Após a compra, você recebe acesso à plataforma. No lançamento chegam as 5 primeiras aulas e, depois, uma nova a cada semana. Você assiste no celular ou no computador, no horário que preferir.",
  },
  {
    q: "Por que as aulas são liberadas por semana?",
    a: "Para você ter tempo de assistir, ler o material e praticar o que aprendeu antes da próxima aula.",
  },
  {
    q: "Preciso ter feito o Teste dos 5 Ministérios?",
    a: "Não é obrigatório, mas ajuda muito. Se ainda não fez, faça primeiro. É grátis, e você já começa o curso com uma ideia do seu dom.",
  },
  {
    q: "Como funciona a garantia?",
    a: (
      <>
        Você tem 30 dias, contados a partir da compra, para pedir o reembolso pela
        Hotmart e receber de volta todo o valor pago.
        {VIVA_PRESALE && !VIVA_LAUNCHED && (
          <>
            {" "}Se comprar na pré-venda, você pode pedir até {PRESALE_REFUND_LABEL}, uma
            semana depois das primeiras aulas. Se os 30 dias já tiverem passado, peça
            pelo WhatsApp{" "}
            <a href={REFUND_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="text-mint underline">
              (83) 98900-4764
            </a>
            .
          </>
        )}
      </>
    ),
  },
  {
    q: "Recebo certificado ao terminar?",
    a: "Sim. Ao concluir todas as aulas, você recebe um certificado digital que pode compartilhar nas suas redes e currículo.",
  },
  {
    q: "Por quanto tempo tenho acesso?",
    a: "Por 1 ano. Dá para acompanhar as aulas semanais e rever quando quiser.",
  },
];

// ── Ícones ────────────────────────────────────────────────────────────────────

const CheckIcon = () => (
  <svg className="w-5 h-5 text-mint shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const ChevronDownIcon = ({ open }: { open: boolean }) => (
  <svg
    className={`w-5 h-5 text-slate transition-transform duration-300 ${open ? "rotate-180" : ""}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const PlayIcon = () => (
  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

// ── Sub-componentes ───────────────────────────────────────────────────────────

function FAQItem({ q, a }: { q: string; a: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-slate/10 last:border-b-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 py-5 text-left hover:text-mint transition-colors"
        aria-expanded={open}
      >
        <span className="text-base sm:text-lg font-semibold text-slate-light">
          {q}
        </span>
        <ChevronDownIcon open={open} />
      </button>
      <div
        className={`grid transition-all duration-300 ease-out ${
          open ? "grid-rows-[1fr] pb-5" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <p className="text-sm sm:text-base text-slate leading-relaxed pr-8">
            {a}
          </p>
        </div>
      </div>
    </div>
  );
}

function ModuleAccordion({
  title,
  count,
  lessons,
  defaultOpen = false,
}: {
  title: string;
  count: number;
  lessons: { id: string; title: string }[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-navy-light/60 border border-slate/10 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 text-left hover:bg-navy-light/80 transition-colors"
        aria-expanded={open}
      >
        <div className="flex items-center gap-4">
          <div className="shrink-0 w-9 h-9 rounded-lg bg-mint/10 border border-mint/30 flex items-center justify-center text-mint text-sm font-bold tabular-nums">
            {count}
          </div>
          <div>
            <p className="text-base sm:text-lg font-semibold text-slate-light">{title}</p>
            <p className="text-xs text-slate mt-0.5">
              {lessons.length} {lessons.length === 1 ? "aula" : "aulas"}
            </p>
          </div>
        </div>
        <ChevronDownIcon open={open} />
      </button>
      <div
        className={`grid transition-all duration-300 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <ul className="px-4 sm:px-5 pb-4 sm:pb-5 space-y-1 border-t border-slate/10 pt-3">
            {lessons.map((l, i) => (
              <li
                key={l.id}
                className="flex items-start gap-3 text-sm text-slate-light py-1.5"
              >
                <span className="shrink-0 w-6 h-6 rounded-full bg-slate/5 border border-slate/10 flex items-center justify-center text-2xs text-slate tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex-1">{l.title}</span>
                <span className="shrink-0 mt-1.5 text-mint">
                  <PlayIcon />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ── Pré-venda: countdown, botão de compra e card de preço ─────────────────────

// Só vende de fato quando há um checkout configurado — sem link, cai na lista de espera.
const SELLING = (VIVA_LAUNCHED || VIVA_PRESALE) && HOTMART_CHECKOUT_URL.trim() !== "";
const PRESALE = VIVA_PRESALE && !VIVA_LAUNCHED;
const LAUNCH_DAY_LABEL = VIVA_LAUNCH_DATE.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

function useCountdown(target: Date) {
  const calc = () => {
    const diff = target.getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, over: true };
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
      over: false,
    };
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return t;
}

function CountdownBar() {
  const { days, hours, minutes, seconds, over } = useCountdown(VIVA_LAUNCH_DATE);
  if (over) return null;
  const cell = (v: number, l: string) => (
    <div className="flex flex-col items-center min-w-[34px]">
      <span className="text-xl font-extrabold text-mint tabular-nums leading-none">{String(v).padStart(2, "0")}</span>
      <span className="text-2xs text-slate/70 uppercase tracking-wide mt-0.5">{l}</span>
    </div>
  );
  return (
    <div className="flex items-center gap-1">
      {cell(days, "dias")}<span className="text-slate/40 text-lg mb-2">:</span>
      {cell(hours, "h")}<span className="text-slate/40 text-lg mb-2">:</span>
      {cell(minutes, "min")}<span className="text-slate/40 text-lg mb-2">:</span>
      {cell(seconds, "seg")}
    </div>
  );
}

function BuyButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <a
      href={HOTMART_CHECKOUT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`group inline-flex items-center justify-center gap-2 px-7 py-4 bg-mint text-navy font-semibold rounded-xl shadow-mint hover:shadow-mint-strong hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ${className}`}
    >
      {children}
      <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <path d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" />
      </svg>
    </a>
  );
}

/** Bloco de preço/checkout, usado no topo da página. */
function PurchaseCard() {
  return (
    <div className="p-5 sm:p-6 bg-navy-light/80 border border-mint/30 rounded-2xl">
      <p className="text-sm text-slate-light">
        {VIVA_DISCOUNT ? `Preço para os ${VIVA_DISCOUNT_LABEL}` : "Preço do curso"}
      </p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        {VIVA_DISCOUNT && (
          <p className="text-lg text-slate line-through decoration-slate/60 tabular-nums">{PRICE_FULL}</p>
        )}
        <p className="text-4xl font-extrabold text-mint tabular-nums">{PRICE}</p>
        <p className="text-sm text-slate">à vista</p>
      </div>
      <p className="text-sm text-slate mt-1">
        ou <strong className="text-slate-light">{VIVA_INSTALLMENTS}</strong> no cartão (total {VIVA_INSTALLMENTS_TOTAL})
      </p>

      <BuyButton className="w-full mt-5">
        {PRESALE ? "Garantir minha vaga" : "Quero fazer o curso"}
      </BuyButton>
      <p className="mt-3 text-center text-xs text-slate">
        Pix, cartão ou boleto. Pagamento pela Hotmart.
      </p>

      {PRESALE && (
        <div className="mt-5 pt-4 border-t border-slate/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-light">
              Começa em <strong className="text-slate-white">{LAUNCH_DAY_LABEL}</strong>
            </p>
            <CountdownBar />
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-slate-light">
            <CheckIcon /> Quem compra na pré-venda ganha o Livro dos 5 Ministérios
          </p>
          <p className="mt-2 flex items-start gap-2 text-sm text-slate-light">
            <CheckIcon /> Reembolso garantido até {PRESALE_REFUND_LABEL}
          </p>
        </div>
      )}
    </div>
  );
}

/** CTA de compra centralizado, repetido ao longo da página. */
function BuyCTA({ label }: { label: string }) {
  if (!SELLING) return null;
  return (
    <div className="mt-10 text-center">
      <BuyButton>{label}</BuyButton>
      <p className="mt-3 text-xs text-slate">
        {`${VIVA_DISCOUNT ? `${VIVA_DISCOUNT_LABEL}: ` : ""}${PRICE} à vista ou ${VIVA_INSTALLMENTS} (total ${VIVA_INSTALLMENTS_TOTAL})${PRESALE ? ` · acesso em ${LAUNCH_DAY_LABEL}` : ""}`}
      </p>
    </div>
  );
}

function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-7 lg:mb-10">
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-white tracking-tight text-balance">
        {children}
      </h2>
      {sub && <p className="mt-2 text-base text-slate">{sub}</p>}
    </div>
  );
}

// ── Página ────────────────────────────────────────────────────────────────────

const CursoVivaSeuChamado = () => {
  useEffect(() => {
    document.title = `${COURSE_TITLE} | Five One`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        "content",
        COURSE_DESCRIPTION,
      );
    }
  }, []);

  // Grade hardcoded (ver const COURSE_MODULES no topo)
  const modulesView = {
    modules: COURSE_MODULES.map((m, mi) => ({
      id: `mod-${mi}`,
      title: m.title,
      lessons: m.lessons.map((title, li) => ({ id: `mod-${mi}-l-${li}`, title })),
    })),
    total: TOTAL_LESSONS,
  };

  return (
    <div className="bg-navy text-slate-light">
      {/* ─────────────────────────────── Cabeçalho da página de venda ─── */}
      <header className="border-b border-slate/10">
        <div className="max-w-6xl mx-auto px-5 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" aria-label="Five One, página inicial">
            <img src={logoUrl} alt="Five One" className="h-10 w-auto" draggable={false} />
          </Link>
          <Link
            to="/login-aluno"
            className="py-3 text-sm text-slate-light hover:text-mint transition-colors"
          >
            Já sou aluno
          </Link>
        </div>
      </header>

      {/* ─────────────────────────────────────────── Topo ─── */}
      <section className="pt-6 pb-12 lg:pt-14 lg:pb-20">
        <div className="max-w-6xl mx-auto px-5 lg:px-8 grid sm:grid-cols-[1.25fr_1fr] lg:grid-cols-[1fr_1.05fr] gap-7 lg:gap-14 items-start">
          {/* Foto do Marcelo: abre a página no celular, fica à direita no computador */}
          <figure className="relative sm:order-2 rounded-3xl overflow-hidden border border-slate/15">
            <img
              src={instrutorFoto}
              alt="Marcelo Junior, professor do curso"
              width={900}
              height={975}
              className="w-full aspect-[5/4] sm:aspect-[9/10] object-cover object-top"
              draggable={false}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
              <p className="text-lg sm:text-xl font-bold text-slate-white leading-tight">Marcelo Junior</p>
              <p className="mt-0.5 text-sm text-slate-light">
                Teólogo, pós-graduado em Novo Testamento
              </p>
            </figcaption>
          </figure>

          <div className="sm:order-1">
            <p className="text-sm font-semibold text-mint">
              {COURSE_SUBTITLE}
              {PRESALE && " · Pré-venda"}
            </p>
            <h1 className="mt-2 text-4xl md:text-5xl lg:text-6xl font-bold text-slate-white tracking-tight leading-[1.05]">
              Viva o seu <span className="text-mint">Chamado</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-light/90 leading-relaxed">
              {COURSE_DESCRIPTION}
            </p>

            <div id="comprar" className="mt-6 lg:mt-8">
              {SELLING ? (
                <PurchaseCard />
              ) : (
                <CourseWaitlist
                  launchDate={null}
                  price={null}
                  source="waitlist_viva_chamado"
                  eyebrow="Curso dos 5 Ministérios"
                  headline="Vagas abrindo em breve"
                  formPrompt="Entre na lista e seja o primeiro a saber da abertura"
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────── Vídeo ─── */}
      {COURSE_VIDEO_EMBED && (
        <section className="py-12 lg:py-20 bg-navy-light/40">
          <div className="max-w-4xl mx-auto px-5 lg:px-8">
            <SectionTitle>Por que eu criei este curso</SectionTitle>
            <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate/10 bg-navy-light/60">
              <iframe
                className="absolute inset-0 w-full h-full"
                src={COURSE_VIDEO_EMBED}
                title="Apresentação do curso Viva o seu Chamado"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </section>
      )}

      {/* ──────────────────────────────────── Identificação ─── */}
      <section className="py-12 lg:py-20 bg-navy-light/40">
        <div className="max-w-3xl mx-auto px-5 lg:px-8">
          <SectionTitle>
            Você sente o chamado. Mas sabe <span className="text-mint">onde</span> é o seu lugar?
          </SectionTitle>
          <ul className="divide-y divide-slate/15 border-y border-slate/15">
            {PROBLEMS.map((p) => (
              <li key={p} className="py-4 text-base sm:text-lg text-slate-light leading-relaxed">
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-base sm:text-lg text-slate-light leading-relaxed">
            Se você se viu em alguma dessas frases, este curso foi feito para você.
          </p>
        </div>
      </section>

      {/* ──────────────────────────────────── Conteúdo ─── */}
      <section className="py-12 lg:py-20">
        <div className="max-w-3xl mx-auto px-5 lg:px-8">
          <SectionTitle sub={`${TOTAL_MODULES} módulos e ${TOTAL_LESSONS} aulas em vídeo`}>
            O que você vai aprender
          </SectionTitle>

          <div className="space-y-3">
            {modulesView.modules.map((m, i) => (
              <ModuleAccordion
                key={m.id}
                count={i + 1}
                title={m.title}
                lessons={m.lessons}
                defaultOpen={i === 0}
              />
            ))}
          </div>

          <h3 className="mt-10 text-lg sm:text-xl font-bold text-slate-white">O que está incluído</h3>
          <ul className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-3">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-3 text-base text-slate-light">
                <CheckIcon />
                <span>{item}</span>
              </li>
            ))}
            {PRESALE && (
              <li className="flex items-start gap-3 text-base text-slate-light">
                <CheckIcon />
                <span>Bônus da pré-venda: Livro dos 5 Ministérios</span>
              </li>
            )}
          </ul>
          <BuyCTA label="Quero fazer o curso" />
        </div>
      </section>

      {/* ──────────────────────── Como funciona o lançamento (pré-venda) ─── */}
      {PRESALE && (
        <section className="py-12 lg:py-20 bg-navy-light/40">
          <div className="max-w-3xl mx-auto px-5 lg:px-8">
            <SectionTitle>Quando as aulas começam</SectionTitle>
            <ol className="space-y-6 border-l-2 border-mint/40 pl-5 sm:pl-7">
              <li>
                <p className="text-sm font-semibold text-mint">Hoje</p>
                <p className="mt-1 text-base sm:text-lg text-slate-light leading-relaxed">
                  Você garante a vaga{VIVA_DISCOUNT ? ` pelo preço dos ${VIVA_DISCOUNT_LABEL}` : ""} e recebe o seu login por e-mail.
                </p>
              </li>
              <li>
                <p className="text-sm font-semibold text-mint">{LAUNCH_DAY_LABEL}</p>
                <p className="mt-1 text-base sm:text-lg text-slate-light leading-relaxed">
                  As 5 aulas do primeiro módulo são liberadas, junto com o Livro dos 5 Ministérios.
                </p>
              </li>
              <li>
                <p className="text-sm font-semibold text-mint">Toda semana</p>
                <p className="mt-1 text-base sm:text-lg text-slate-light leading-relaxed">
                  Uma aula nova por semana, até completar as {TOTAL_LESSONS}.
                </p>
              </li>
            </ol>
          </div>
        </section>
      )}

      {/* ──────────────────────────────────── Para quem é ─── */}
      <section className="py-12 lg:py-20">
        <div className="max-w-5xl mx-auto px-5 lg:px-8">
          <SectionTitle>Para quem é este curso</SectionTitle>
          <div className="grid md:grid-cols-3 gap-6 lg:gap-10">
            {FOR_WHOM.map((p) => (
              <div key={p.title} className="border-t-2 border-mint/40 pt-4">
                <h3 className="text-lg font-semibold text-slate-white">{p.title}</h3>
                <p className="mt-1.5 text-base text-slate leading-relaxed">{p.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────── Quem ensina ─── */}
      <section className="py-12 lg:py-20 bg-navy-light/40">
        <div className="max-w-3xl mx-auto px-5 lg:px-8">
          <SectionTitle>Quem ensina</SectionTitle>
          <div className="flex items-center gap-4">
            <img
              src={instrutorFoto}
              alt=""
              loading="lazy"
              className="w-20 h-20 rounded-full object-cover object-[50%_8%] border border-mint/30"
              draggable={false}
            />
            <div>
              <p className="text-lg font-bold text-slate-white">Marcelo Junior</p>
              <p className="text-sm text-mint">Fundador do Movimento Five One</p>
            </div>
          </div>
          <p className="mt-5 text-base sm:text-lg text-slate-light leading-relaxed">
            Marcelo é teólogo e pós-graduado em Novo Testamento pela Cidade Viva.
            Ele ensina sobre os 5 ministérios e acredita que todo cristão tem um
            dom e um lugar no Corpo de Cristo.
          </p>
        </div>
      </section>

      {/* ──────────────────────────────────── FAQ ─── */}
      <section className="py-12 lg:py-20">
        <div className="max-w-3xl mx-auto px-5 lg:px-8">
          <SectionTitle>Dúvidas comuns</SectionTitle>
          <div className="border-t border-slate/10">
            {FAQ_ITEMS.map((f) => (
              <FAQItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────── Chamada final ─── */}
      {SELLING && (
        <section className="py-14 lg:py-24 bg-navy-light/40">
          <div className="max-w-3xl mx-auto px-5 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-white tracking-tight">
              Viva o seu <span className="text-mint">Chamado</span>
            </h2>
            <BuyCTA label={PRESALE ? "Garantir minha vaga" : "Quero fazer o curso"} />
          </div>
        </section>
      )}

      {/* ──────────────────────────────────── Barra fixa no celular ─── */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-navy-light border-t border-mint/20 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3 max-w-2xl mx-auto">
          <div>
            <p className="text-lg font-bold text-mint tabular-nums leading-tight">
              {SELLING ? PRICE : "Em breve"}
            </p>
            <p className="text-xs text-slate-light">
              {SELLING ? (PRESALE ? `Começa em ${LAUNCH_DAY_LABEL}` : `ou ${VIVA_INSTALLMENTS}`) : COURSE_TITLE}
            </p>
          </div>
          <a
            href={SELLING ? HOTMART_CHECKOUT_URL : "#comprar"}
            {...(SELLING ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="shrink-0 inline-flex items-center justify-center px-6 py-3 bg-mint text-navy text-base font-bold rounded-xl"
          >
            {SELLING ? (PRESALE ? "Garantir vaga" : "Comprar") : "Lista de espera"}
          </a>
        </div>
      </div>
    </div>
  );
};

export default CursoVivaSeuChamado;

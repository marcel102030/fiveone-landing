import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import instrutorFoto from "../assets/images/marcelo-recorte.webp";
import multidao from "../assets/images/viva-multidao.webp";
import tituloArte from "../assets/images/viva-titulo.svg";
import logoUrl from "../../../assets/images/logo-fiveone-white-small.png";
import CourseWaitlist from "../components/CourseWaitlist";
import HeroArte from "../components/viva/HeroArte";
import Ministerios from "../components/viva/Ministerios";
import Identificacao from "../components/viva/Identificacao";
import Jornada from "../components/viva/Jornada";
import Calendario from "../components/viva/Calendario";
import "../components/viva/viva.css";
import { VIVA_LAUNCHED, VIVA_PRESALE, VIVA_LAUNCH_DATE, VIVA_HOTMART_URL, VIVA_PRICE, VIVA_PRICE_FULL, VIVA_DISCOUNT, VIVA_DISCOUNT_LABEL, VIVA_INSTALLMENTS, VIVA_INSTALLMENTS_TOTAL } from "../data/courses";

const HOTMART_CHECKOUT_URL = VIVA_HOTMART_URL;
const PRICE = VIVA_PRICE;
const PRICE_FULL = VIVA_PRICE_FULL;
// "R$" e o valor nunca se separam na quebra de linha.
const nbsp = (v: string) => v.replace(/ /g, "\u00a0");

// Vídeo de apresentação do curso — quando tiver o vídeo, cole o embed aqui
// (YouTube/Vimeo). Enquanto ficar vazio, a seção de vídeo não aparece.
const COURSE_VIDEO_EMBED = "";

// ── Metadados do curso ────────────────────────────────────────────────────────

const COURSE_TITLE = "Viva o seu Chamado";
const COURSE_SUBTITLE = "Curso dos 5 Ministérios";
const COURSE_DESCRIPTION =
  "Um curso sobre os 5 ministérios de Efésios 4. Em 21 aulas, você vai estudar cada ministério na Bíblia, entender qual é o seu dom e aprender a servir com ele em casa, na igreja e no trabalho.";
const COURSE_LEAD =
  "21 aulas para entender os 5 ministérios, descobrir o seu dom e servir com ele em casa, na igreja e no trabalho.";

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
          q: `Até quando vale o preço de ${nbsp(PRICE)}?`,
          a: `Ele vale para os ${VIVA_DISCOUNT_LABEL}, sem data marcada para acabar. Depois, o curso passa a custar ${PRICE_FULL}. Você paga ${PRICE} à vista ou ${VIVA_INSTALLMENTS} no cartão (total de ${VIVA_INSTALLMENTS_TOTAL}).`,
        },
      ]
    : []),
  {
    q: "O que recebo comprando na pré-venda?",
    a: `Você garante o curso${VIVA_DISCOUNT ? ` com o preço especial dos ${VIVA_DISCOUNT_LABEL} (${PRICE}; depois, ${PRICE_FULL})` : ""} e ganha, de bônus, o Livro dos 5 Ministérios. No dia do lançamento (${VIVA_LAUNCH_DATE.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}) são liberadas 5 aulas de uma vez e, depois, uma nova aula por semana.`,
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
            {" "}Se comprar na pré-venda, você pode pedir pelo menos até {PRESALE_REFUND_LABEL}, uma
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
    q: "O curso serve para líderes e pastores?",
    a: "Sim. Ele ajuda você a conhecer os dons da sua equipe e a cuidar melhor das pessoas que servem com você.",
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
        <p className="text-4xl font-extrabold text-mint tabular-nums">{PRICE}</p>
        <p className="text-sm text-slate">à vista</p>
      </div>
      <p className="text-sm text-slate mt-1">
        ou <strong className="text-slate-light">{VIVA_INSTALLMENTS}</strong> no cartão{" "}
        <span className="whitespace-nowrap">(total {VIVA_INSTALLMENTS_TOTAL})</span>
      </p>
      {VIVA_DISCOUNT && (
        <p className="text-sm text-slate-light mt-1">Depois dos {VIVA_DISCOUNT_LABEL}: {nbsp(PRICE_FULL)}</p>
      )}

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
            <CheckIcon /> 30 dias de garantia (na pré-venda, pelo menos até {PRESALE_REFUND_LABEL})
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
        {VIVA_DISCOUNT ? `${VIVA_DISCOUNT_LABEL}: ` : ""}
        {nbsp(PRICE)} à vista ou {nbsp(VIVA_INSTALLMENTS)}{" "}
        <span className="whitespace-nowrap">(total {VIVA_INSTALLMENTS_TOTAL})</span>
        {PRESALE && ` · acesso em ${LAUNCH_DAY_LABEL}`}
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

function Item({ titulo, icone, destaque = false }: { titulo: string; icone: ReactNode; destaque?: boolean }) {
  return (
    <div className={`min-h-[110px] rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 ${destaque ? "bg-[#e6c84a] text-navy" : "bg-navy-lighter/60 text-slate-white"}`}>
      <svg className={`w-8 h-8 ${destaque ? "" : "text-mint"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {icone}
      </svg>
      <p className="text-base font-semibold leading-snug">{titulo}</p>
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

  return (
    <div className="bg-navy text-slate-light">
      {/* ─────────────────────────────────────────── Topo: a capa do curso ─── */}
      <section className="relative overflow-hidden pb-12 lg:pb-20">
        <HeroArte />

        <header className="absolute inset-x-0 top-0 z-10">
          <div className="max-w-6xl mx-auto px-5 lg:px-8 h-16 lg:h-20 flex items-center justify-between">
            <Link to="/" aria-label="Five One, página inicial">
              <img src={logoUrl} alt="Five One" className="h-10 w-auto" draggable={false} />
            </Link>
            <Link to="/login-aluno" className="py-3 text-sm text-slate-white hover:text-mint transition-colors">
              Já sou aluno
            </Link>
          </div>
        </header>

        <div className="viva-topo-texto relative max-w-6xl mx-auto px-5 lg:px-8">
          <div className="sm:ml-auto sm:w-[48%]">
            <p className="text-center text-sm font-semibold text-mint">
              {COURSE_SUBTITLE}
              {PRESALE && " · Pré-venda"}
            </p>
            <h1 className="mt-3">
              <img
                src={tituloArte}
                alt={COURSE_TITLE}
                width={568}
                height={158}
                className="viva-titulo w-full h-auto max-w-lg mx-auto"
                draggable={false}
              />
            </h1>
            <p className="mt-3 text-center text-sm text-slate-light">com Marcelo Junior</p>
            <p className="mt-5 text-lg text-slate-white leading-relaxed text-balance text-center">
              {COURSE_LEAD}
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
        <section className="py-12 lg:py-20">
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

      {/* ──────────────────────────────────── Os 5 ministérios ─── */}
      <section className="py-12 lg:py-20 bg-navy-light/40">
        <div className="max-w-3xl mx-auto px-5 lg:px-8">
          <SectionTitle sub="Toque em cada um para conhecer.">Cada ministério faz uma pergunta</SectionTitle>
          <Ministerios />
        </div>
      </section>

      {/* ──────────────────────────────────── Identificação ─── */}
      <section className="py-12 lg:py-20">
        <div className="max-w-4xl mx-auto px-5 lg:px-8">
          <SectionTitle sub="Toque nas frases que parecem com você.">
            Você sente o chamado. Mas sabe <span className="text-mint">onde</span> é o seu lugar?
          </SectionTitle>
          <Identificacao />
        </div>
      </section>

      {/* ──────────────────────────────────── Conteúdo ─── */}
      <section className="py-12 lg:py-20 bg-navy-light/40">
        <div className="max-w-3xl mx-auto px-5 lg:px-8">
          <SectionTitle sub={`${TOTAL_MODULES} módulos e ${TOTAL_LESSONS} aulas em vídeo`}>
            O caminho do curso
          </SectionTitle>
          <Jornada modulos={COURSE_MODULES} />
          <BuyCTA label="Quero fazer o curso" />
        </div>
      </section>

      {/* ──────────────────────────────────── Calendário ─── */}
      {PRESALE && (
        <section className="py-12 lg:py-20">
          <div className="max-w-3xl mx-auto px-5 lg:px-8">
            <SectionTitle>Quando as aulas chegam</SectionTitle>
            <Calendario inicio={VIVA_LAUNCH_DATE} total={TOTAL_LESSONS} noLancamento={5} />
          </div>
        </section>
      )}

      {/* ──────────────────────────────────── O que vem junto ─── */}
      <section className="py-12 lg:py-20 bg-navy-light/40">
        <div className="max-w-4xl mx-auto px-5 lg:px-8">
          <SectionTitle>O que você recebe</SectionTitle>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="relative col-span-2 row-span-2 min-h-[230px] rounded-3xl overflow-hidden flex items-end p-5 sm:p-6">
              <img src={multidao} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[50%_48%]" draggable={false} />
              <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/30 to-transparent" />
              <span aria-hidden className="absolute top-5 right-5 w-14 h-14 rounded-full bg-mint text-navy flex items-center justify-center">
                <svg className="w-6 h-6 ml-1" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 20 12 5 21 5 3" /></svg>
              </span>
              <p className="relative text-2xl font-bold text-slate-white leading-tight">
                {TOTAL_LESSONS} aulas em vídeo
                <span className="block mt-1 text-base font-normal text-slate-light">No celular ou no computador</span>
              </p>
            </div>
            <Item titulo="PDF em cada módulo" icone={<><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>} />
            <Item titulo="Certificado" icone={<><circle cx="12" cy="9" r="6" /><path d="M8.5 14 7 22l5-3 5 3-1.5-8" /></>} />
            <Item titulo="Acesso por 1 ano" icone={<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>} />
            {PRESALE ? (
              <Item destaque titulo="Bônus: Livro dos 5 Ministérios" icone={<><path d="M12 6C9.5 4.2 6 4 3 5v14c3-1 6.5-.8 9 1 2.5-1.8 6-2 9-1V5c-3-1-6.5-.8-9 1z" /><path d="M12 6v14" /></>} />
            ) : (
              <Item titulo="Uma aula por semana" icone={<><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /></>} />
            )}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────── Quem ensina ─── */}
      <section className="relative overflow-hidden pt-12 lg:pt-20">
        <div className="max-w-4xl mx-auto px-5 lg:px-8 grid sm:grid-cols-2 gap-x-10 items-end">
          <div className="pb-8 sm:pb-16 lg:pb-20 sm:order-2">
            <SectionTitle>Quem ensina</SectionTitle>
            <p className="-mt-3 text-xl font-bold text-slate-white">Marcelo Junior</p>
            <p className="mt-0.5 text-base text-mint">Fundador do Movimento Five One</p>
            <p className="mt-4 text-base sm:text-lg text-slate-light leading-relaxed">
              Teólogo e pós-graduado em Novo Testamento pela Cidade Viva. Acredita que
              todo cristão tem um dom e um lugar no Corpo de Cristo.
            </p>
          </div>
          <div className="relative sm:order-1 max-w-sm mx-auto w-full">
            <div aria-hidden className="absolute inset-x-0 bottom-0 aspect-square rounded-t-full bg-mint/15" />
            <img src={instrutorFoto} alt="Marcelo Junior" width={900} height={892} loading="lazy" className="relative w-full h-auto" draggable={false} />
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────── FAQ ─── */}
      <section className="py-12 lg:py-20 bg-navy-light/40">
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
        <section className="relative overflow-hidden py-20 lg:py-32">
          <img src={multidao} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[50%_45%] opacity-50" draggable={false} />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-navy via-navy/60 to-navy" />
          <div className="relative max-w-xl mx-auto px-5 text-center">
            <img src={tituloArte} alt={COURSE_TITLE} width={568} height={158} loading="lazy" className="w-full h-auto" draggable={false} />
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

import { useState, type CSSProperties, type ReactNode } from "react";
import multidao from "../../assets/images/viva-multidao.webp";
import marcelo from "../../assets/images/marcelo-recorte.webp";
import tituloArte from "../../assets/images/viva-titulo.svg";
import apostolo from "../../../../assets/images/icons/apostolo.png";
import profeta from "../../../../assets/images/icons/profeta.png";
import evangelista from "../../../../assets/images/icons/evangelista.png";
import pastor from "../../../../assets/images/icons/pastor.png";
import mestre from "../../../../assets/images/icons/mestre.png";
import {
  VIVA_DISCOUNT, VIVA_DISCOUNT_LABEL, VIVA_INSTALLMENTS, VIVA_INSTALLMENTS_TOTAL, VIVA_LAUNCHED,
  VIVA_LAUNCH_DATE, VIVA_PRESALE, VIVA_PRICE, VIVA_PRICE_FULL,
} from "../../data/courses";
import { COURSE_MODULES } from "../../data/vivaModulos";
import { PDF_PRICE } from "../../data/quizPdf";
import { vivaCheckoutUrl, vivaPageUrl } from "../../data/vivaCheckout";
import { useInView } from "./hooks";
import "./viva.css";
import "./oferta.css";

export type DomId = "apostolo" | "profeta" | "evangelista" | "pastor" | "mestre";

// Mesma ordem das aulas do módulo 2: uma aula para cada dom.
const DONS: { id: DomId; nome: string; icone: string; cor: string }[] = [
  { id: "apostolo", nome: "Apóstolo", icone: apostolo, cor: "#6aaeea" },
  { id: "profeta", nome: "Profeta", icone: profeta, cor: "#f0847c" },
  { id: "evangelista", nome: "Evangelista", icone: evangelista, cor: "#e6c84a" },
  { id: "pastor", nome: "Pastor", icone: pastor, cor: "#c79be4" },
  { id: "mestre", nome: "Mestre", icone: mestre, cor: "#62d083" },
];
const AULAS_ANTES = COURSE_MODULES[0].lessons.length;
const TOTAL_AULAS = COURSE_MODULES.reduce((n, m) => n + m.lessons.length, 0);
const aulaDo = (i: number) => ({ numero: AULAS_ANTES + i + 1, titulo: COURSE_MODULES[1].lessons[i] });

const PRESALE = VIVA_PRESALE && !VIVA_LAUNCHED;
const LANCAMENTO = VIVA_LAUNCH_DATE.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
const nbsp = (v: string) => v.replace(/ /g, "\u00a0");
const iconeVar = (url: string) => ({ "--icone": `url("${url}")` }) as CSSProperties;

interface Props {
  /** "gate" abre o resultado; "result" vem depois do gráfico. */
  variant: "gate" | "result";
  nome: string;
  email: string;
  /** Código do resultado: faz o PDF certo ir junto na compra. */
  token: string | null;
  percentuais: Record<DomId, number>;
  /** Dons principais (mais de um quando há empate). */
  principais: DomId[];
  /** Aluno logado do curso: o PDF já é dele. */
  aluno: boolean;
  onBaixar: () => void;
  onComprarCurso: () => void;
  onComprarPdf: () => void;
  abrindoPdf: boolean;
}

/** A capa do PDF com o nome e os números da pessoa. */
function MeuPdf({ nome, percentuais, principais }: Pick<Props, "nome" | "percentuais" | "principais">) {
  const maior = Math.max(...Object.values(percentuais), 1);
  const dom = DONS.find((d) => d.id === principais[0]) ?? DONS[0];
  return (
    <div className="oferta-pdf" aria-hidden>
      <span className="viva-icone w-7 h-7" style={{ ...iconeVar(dom.icone), color: dom.cor }} />
      <p className="mt-2 text-[8px] leading-none text-slate">Perfil ministerial de</p>
      <p className="mt-1 text-[13px] leading-tight font-bold text-slate-white truncate">{nome}</p>
      <div className="mt-3 space-y-[7px]">
        {DONS.map((d, i) => (
          <div key={d.id} className="flex items-center gap-1.5">
            <span className="viva-icone w-3 h-3 shrink-0" style={{ ...iconeVar(d.icone), color: d.cor }} />
            <span className="flex-1 h-[5px] rounded-full bg-white/10 overflow-hidden">
              <span
                className="oferta-barra block h-full rounded-full"
                style={{ width: `${(percentuais[d.id] / maior) * 100}%`, backgroundColor: d.cor, "--i": i } as CSSProperties}
              />
            </span>
            <span className="w-5 text-right text-[8px] leading-none text-slate-light tabular-nums">{percentuais[d.id]}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Leva({ icone, titulo, children, cor = "#64ffda" }: { icone: ReactNode; titulo: string; children: ReactNode; cor?: string }) {
  return (
    <li className="flex gap-3">
      <svg className="w-6 h-6 shrink-0 mt-0.5" style={{ color: cor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {icone}
      </svg>
      <span className="text-sm leading-snug text-slate">
        <strong className="block text-base font-semibold text-slate-white">{titulo}</strong>
        {children}
      </span>
    </li>
  );
}

/** Uma aula para cada dom: abre na aula do dom da pessoa e deixa tocar nas outras. */
function AulaDoDom({ principais, percentuais }: Pick<Props, "principais" | "percentuais">) {
  const [atual, setAtual] = useState(() => Math.max(0, DONS.findIndex((d) => d.id === principais[0])));
  const d = DONS[atual];
  const aula = aulaDo(atual);
  return (
    <div>
      <div className="grid grid-cols-5 gap-2">
        {DONS.map((x, i) => {
          const ativo = i === atual;
          return (
            <button
              key={x.id}
              type="button"
              aria-pressed={ativo}
              aria-label={`${x.nome}, ${percentuais[x.id]}%`}
              onClick={() => setAtual(i)}
              className="rounded-xl border-2 pt-2 pb-1.5 flex flex-col items-center gap-1 transition-colors duration-300"
              style={{ color: ativo ? "#0a192f" : x.cor, backgroundColor: ativo ? x.cor : "transparent", borderColor: ativo ? x.cor : `${x.cor}55` }}
            >
              <span className="viva-icone w-7 h-7" style={iconeVar(x.icone)} />
              <span className="text-xs font-bold tabular-nums">{percentuais[x.id]}%</span>
            </button>
          );
        })}
      </div>
      <div key={d.id} aria-live="polite" className="viva-troca mt-2 rounded-xl p-4 text-left" style={{ backgroundColor: `${d.cor}1f` }}>
        <p className="text-sm font-semibold" style={{ color: d.cor }}>
          Aula {aula.numero}{principais.includes(d.id) ? ", sobre o seu dom" : `, sobre o dom de ${d.nome}`}
        </p>
        <p className="mt-1 text-base font-semibold leading-snug text-slate-white">{aula.titulo}</p>
      </div>
    </div>
  );
}

/** Fim do teste: o curso com o PDF do resultado dentro e, abaixo, a opção de levar só o PDF. */
export default function OfertaCurso(props: Props) {
  const { variant, nome, email, token, percentuais, principais, aluno, onBaixar, onComprarCurso, onComprarPdf, abrindoPdf } = props;
  const [ref, visivel] = useInView<HTMLDivElement>(true, 0.15);
  const primeiroNome = nome.trim().split(/\s+/)[0] || "você";
  const nomesDons = DONS.filter((d) => principais.includes(d.id)).map((d) => d.nome).join(" e ");

  if (aluno) {
    return (
      <div className="oferta-aluno">
        <MeuPdf nome={primeiroNome} percentuais={percentuais} principais={principais} />
        <div>
          <p className="text-xl font-bold text-slate-white">Você já é aluno, o PDF é seu</p>
          <p className="mt-2 text-base text-slate-light">Ele vem junto com o curso Viva o seu Chamado.</p>
          <button type="button" onClick={onBaixar} className="oferta-comprar mt-5">Baixar meu PDF</button>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="oferta" data-visivel={visivel}>
      <div className="oferta-card">
        <div className="oferta-cena">
          <img src={multidao} alt="" className="oferta-multidao" draggable={false} />
          <div className="oferta-luz" />
          <img src={marcelo} alt="" width={900} height={892} className="oferta-marcelo" draggable={false} />
          <div className="oferta-sombra" />
          <MeuPdf nome={primeiroNome} percentuais={percentuais} principais={principais} />
          <span className="oferta-selo">Seu PDF vai junto</span>
        </div>

        <div className="oferta-texto">
          <p className="text-sm font-semibold text-mint text-center">
            Curso dos 5 Ministérios{PRESALE && " · Pré-venda"}
          </p>
          <img src={tituloArte} alt="Viva o seu Chamado" width={568} height={158} className="mt-2 w-full h-auto" draggable={false} />

          <p className="mt-5 text-lg leading-snug text-slate-white text-center text-balance">
            {variant === "gate"
              ? <>O teste mostrou o seu dom de <strong>{nomesDons}</strong>. O curso ensina a viver {principais.length > 1 ? "esses dons" : "esse dom"}.</>
              : <>O curso tem uma aula para cada dom. Esta é a <strong>sua</strong>:</>}
          </p>
          {variant === "result" && (
            <div className="mt-4"><AulaDoDom principais={principais} percentuais={percentuais} /></div>
          )}

          <p className="mt-6 text-base font-semibold text-slate-white">Comprando o curso, você leva:</p>
          <ul className="mt-3 space-y-4 text-left">
            <Leva titulo="O PDF completo do seu resultado" icone={<><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5M9 17v-3M12 17v-5M15 17v-2" /></>}>
              Chega no e‑mail quando o pagamento é confirmado.
            </Leva>
            <Leva titulo={`${TOTAL_AULAS} aulas em vídeo`} icone={<><circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l5.5-3.5z" /></>}>
              {PRESALE ? `As 5 primeiras em ${LANCAMENTO}, depois uma por semana.` : "Uma aula nova por semana."} Cada módulo tem o seu PDF de apoio.
            </Leva>
            {PRESALE && (
              <Leva cor="#e6c84a" titulo="Bônus: Livro dos 5 Ministérios" icone={<><path d="M12 6C9.5 4.2 6 4 3 5v14c3-1 6.5-.8 9 1 2.5-1.8 6-2 9-1V5c-3-1-6.5-.8-9 1z" /><path d="M12 6v14" /></>}>
                Só para quem compra na pré-venda. Você recebe em {LANCAMENTO}.
              </Leva>
            )}
          </ul>

          <div className="mt-6 pt-5 border-t border-white/10">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-4xl font-extrabold text-mint tabular-nums">{nbsp(VIVA_PRICE)}</span>
              <span className="text-sm text-slate-light">à vista</span>
            </div>
            <p className="mt-1 text-sm text-slate-light">
              ou {nbsp(VIVA_INSTALLMENTS)} no cartão <span className="whitespace-nowrap">(total {nbsp(VIVA_INSTALLMENTS_TOTAL)})</span>
            </p>
            {VIVA_DISCOUNT && (
              <p className="mt-1 text-sm text-slate-light">Preço para os {VIVA_DISCOUNT_LABEL}. Depois, {nbsp(VIVA_PRICE_FULL)}.</p>
            )}
            <a href={vivaCheckoutUrl({ email, token })} target="_blank" rel="noopener noreferrer" onClick={onComprarCurso} className="oferta-comprar mt-4">
              Quero o curso com o meu PDF
            </a>
            <p className="mt-3 text-center text-sm text-slate">30 dias de garantia. Pagamento pela Hotmart.</p>
            <a href={vivaPageUrl(token)} target="_blank" rel="noopener noreferrer" className="oferta-link">Ver o curso por dentro</a>
          </div>
        </div>
      </div>

      <div className="oferta-so-pdf">
        <div>
          <p className="text-base font-semibold text-slate-white">Prefere só o PDF?</p>
          <p className="mt-1 text-sm leading-snug text-slate">
            O seu dom por dentro, o mapa dos 5 ministérios e um plano de 30 dias. Chega no seu e‑mail.
          </p>
        </div>
        <button type="button" onClick={onComprarPdf} disabled={abrindoPdf} className="oferta-pdf-botao">
          {abrindoPdf ? "Abrindo o checkout…" : <>Só o PDF por {nbsp(PDF_PRICE)}</>}
        </button>
      </div>
      <p className="mt-4 text-center text-sm text-slate">
        Já comprou o curso?{" "}
        <a href={`/curso/VIVA_CHAMADO/modulos${token ? `?resultado=${encodeURIComponent(token)}` : ""}`} className="text-mint underline underline-offset-4">
          Baixe o PDF na área do aluno
        </a>
      </p>
    </div>
  );
}

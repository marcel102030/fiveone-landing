import { Link } from "react-router-dom";
import HeroArte from "./HeroArte";
import tituloArte from "../../assets/images/viva-titulo.svg";
import "./viva.css";
import {
  VIVA_LAUNCHED,
  VIVA_LAUNCH_DATE,
  VIVA_PRICE,
  VIVA_PRICE_FULL,
  VIVA_DISCOUNT,
  VIVA_DISCOUNT_LABEL,
  VIVA_INSTALLMENTS,
  VIVA_INSTALLMENTS_TOTAL,
} from "../../data/courses";

const LANCAMENTO = VIVA_LAUNCH_DATE.toLocaleDateString("pt-BR", {
  day: "numeric",
  month: "long",
  timeZone: "America/Sao_Paulo",
});
// "R$" e o valor nunca se separam na quebra de linha.
const nbsp = (v: string) => v.replace(/ /g, "\u00a0");

const DETALHES = [
  "21 aulas em vídeo",
  "1 PDF por módulo",
  "Certificado",
  "Acesso por 1 ano",
  ...(VIVA_LAUNCHED ? [] : ["Bônus: Livro dos 5 Ministérios"]),
];

/** Cartão do curso na página inicial e em /cursos, com a mesma arte da página de venda. */
export default function VivaCard() {
  return (
    <article className="relative grid lg:grid-cols-2 rounded-3xl overflow-hidden border border-mint/20 bg-navy shadow-card-hover">
      <div className="viva-cartao relative">
        <HeroArte />
      </div>

      <div className="relative -mt-20 lg:mt-0 px-5 pb-7 sm:px-8 sm:pb-9 lg:p-10 flex flex-col justify-center text-center">
        <p className="text-sm font-semibold text-mint">
          Curso dos 5 Ministérios{!VIVA_LAUNCHED && " · Pré‑venda"}
        </p>
        <h3 className="mt-3">
          <img
            src={tituloArte}
            alt="Viva o seu Chamado"
            width={568}
            height={158}
            className="w-full h-auto max-w-md mx-auto"
            draggable={false}
          />
        </h3>
        <p className="mt-4 text-base text-slate-white leading-relaxed text-balance">
          Entenda os 5 ministérios, descubra o seu dom e sirva com ele em casa, na igreja e no trabalho.
        </p>

        <ul className="mt-5 flex flex-wrap justify-center gap-2">
          {DETALHES.map((d) => (
            <li key={d} className="px-3 py-1.5 rounded-full border border-slate/25 text-xs text-slate-light">
              {d}
            </li>
          ))}
        </ul>

        <p className="mt-6 text-4xl sm:text-5xl font-bold text-mint tabular-nums">{nbsp(VIVA_PRICE)}</p>
        <p className="mt-1 text-sm text-slate-light">
          ou {nbsp(VIVA_INSTALLMENTS)}{" "}
          <span className="whitespace-nowrap">(total {nbsp(VIVA_INSTALLMENTS_TOTAL)})</span>
        </p>
        {VIVA_DISCOUNT && (
          <p className="mt-1 text-sm text-slate-light">
            Depois dos {VIVA_DISCOUNT_LABEL}: {nbsp(VIVA_PRICE_FULL)}
          </p>
        )}

        <Link
          to="/cursos/viva-o-seu-chamado"
          className="mt-5 w-full max-w-md mx-auto inline-flex items-center justify-center px-6 py-4 bg-mint text-navy font-semibold rounded-xl shadow-mint hover:shadow-mint-strong active:scale-[0.98] transition-all duration-200"
        >
          Conhecer o curso
        </Link>
        {!VIVA_LAUNCHED && <p className="mt-3 text-sm text-slate">As aulas começam em {nbsp(LANCAMENTO)}.</p>}
      </div>
    </article>
  );
}

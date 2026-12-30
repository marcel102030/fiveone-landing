import type { CSSProperties } from "react";
import { useInView } from "./hooks";

const SEMANA = 7 * 24 * 60 * 60 * 1000;
const dia = (d: Date) => d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

/** As aulas acendem em ordem: as do lançamento juntas, depois uma por semana. */
export default function Calendario({ inicio, total, noLancamento }: { inicio: Date; total: number; noLancamento: number }) {
  const [ref, visivel] = useInView<HTMLDivElement>(true, 0.5);
  const fim = new Date(inicio.getTime() + (total - noLancamento) * SEMANA);
  return (
    <div ref={ref}>
      <div className="grid grid-cols-7 gap-2 sm:gap-3" role="img" aria-label={`${noLancamento} aulas em ${dia(inicio)} e uma por semana até ${dia(fim)}`}>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            data-acesa={visivel}
            style={{ "--i": i < noLancamento ? 0 : i - noLancamento + 4 } as CSSProperties}
            className={`viva-aula aspect-square rounded-xl flex items-center justify-center text-sm sm:text-lg font-bold ${
              !visivel ? "bg-slate/15 text-slate" : i < noLancamento ? "bg-mint text-navy" : "bg-mint/20 text-mint"
            }`}
          >
            {i + 1}
          </span>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4">
        <p className="text-base text-slate-light">
          <strong className="block text-lg text-mint">{dia(inicio)}</strong>
          {noLancamento} aulas de uma vez
        </p>
        <p className="text-base text-slate-light">
          <strong className="block text-lg text-slate-white">Toda semana</strong>
          Uma aula nova até {dia(fim)}
        </p>
      </div>
    </div>
  );
}

import type { CSSProperties } from "react";
import apostolo from "../../../../assets/images/icons/apostolo.png";
import profeta from "../../../../assets/images/icons/profeta.png";
import evangelista from "../../../../assets/images/icons/evangelista.png";
import pastor from "../../../../assets/images/icons/pastor.png";
import mestre from "../../../../assets/images/icons/mestre.png";
import { PDF_PRICE } from "../../data/quizPdf";

// Só ilustração: as barras de um resultado qualquer, sem números.
const BARRAS = [
  { icone: apostolo, cor: "#6aaeea", largura: 46 },
  { icone: profeta, cor: "#f0847c", largura: 62 },
  { icone: evangelista, cor: "#e6c84a", largura: 38 },
  { icone: pastor, cor: "#c79be4", largura: 100 },
  { icone: mestre, cor: "#62d083", largura: 74 },
];

/** "O que você recebe": o PDF personalizado do teste, que já vem com o curso. */
export default function PdfDoTeste() {
  return (
    <div className="col-span-2 sm:col-span-4 rounded-3xl overflow-hidden bg-mint text-navy flex items-stretch gap-4 sm:gap-10 pl-5 sm:pl-8">
      <div className="flex-1 min-w-0 py-6 sm:py-8">
        <p className="text-xl sm:text-3xl font-bold leading-tight text-balance">O PDF completo do seu teste já vem junto</p>
        <p className="mt-2 text-base leading-snug">
          Feito com o seu resultado no Teste dos 5 Ministérios. Sozinho, custa {PDF_PRICE.replace(/ /g, "\u00a0")}.
        </p>
        <p className="mt-3 text-sm leading-snug">
          Ainda não fez?{" "}
          <a href="/descubra-seu-dom" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
            O teste é grátis
          </a>{" "}
          e pode ser feito antes ou depois da compra.
        </p>
      </div>
      <div aria-hidden className="relative w-[92px] sm:w-[210px] shrink-0">
        <div className="absolute inset-x-0 top-7 -bottom-3 sm:top-5 -rotate-3 -translate-x-2 sm:-translate-x-8 rounded-t-lg bg-navy shadow-2xl p-3 sm:p-4">
          <span className="block h-1.5 sm:h-2 w-1/2 rounded-full bg-white/30" />
          <span className="block mt-1.5 sm:mt-2 h-2 sm:h-3 w-4/5 rounded-full bg-white/80" />
          <div className="mt-4 space-y-2.5 sm:space-y-1.5">
            {BARRAS.map((b) => (
              <div key={b.cor} className="flex items-center gap-1.5 sm:gap-2">
                <span className="viva-icone w-3.5 h-3.5 sm:w-5 sm:h-5 shrink-0" style={{ "--icone": `url("${b.icone}")`, color: b.cor } as CSSProperties} />
                <span className="flex-1 h-1.5 sm:h-2 rounded-full bg-white/10">
                  <span className="block h-full rounded-full" style={{ width: `${b.largura}%`, backgroundColor: b.cor }} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

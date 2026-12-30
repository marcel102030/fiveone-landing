import { useEffect, useState, type CSSProperties } from "react";
import apostolo from "../../../../assets/images/icons/apostolo.png";
import profeta from "../../../../assets/images/icons/profeta.png";
import evangelista from "../../../../assets/images/icons/evangelista.png";
import pastor from "../../../../assets/images/icons/pastor.png";
import mestre from "../../../../assets/images/icons/mestre.png";
import { prefersReducedMotion, useInView } from "./hooks";

// Pergunta, contribuição e cores vêm do PDF do teste (ministerialContent.ts).
const MINISTERIOS = [
  { nome: "Apóstolo", icone: apostolo, cor: "#6aaeea", pergunta: "Aonde ir?", contribuicao: "Visão de expansão e capacidade de multiplicar." },
  { nome: "Profeta", icone: profeta, cor: "#f0847c", pergunta: "É verdade?", contribuicao: "Sensibilidade espiritual e compromisso com a verdade." },
  { nome: "Evangelista", icone: evangelista, cor: "#e6c84a", pergunta: "Quem falta?", contribuicao: "Paixão por alcançar e comunicar esperança." },
  { nome: "Pastor", icone: pastor, cor: "#c79be4", pergunta: "Quem precisa?", contribuicao: "Cuidado com as pessoas." },
  { nome: "Mestre", icone: mestre, cor: "#62d083", pergunta: "O que diz a Palavra?", contribuicao: "Profundidade na Palavra e clareza para ensinar." },
];

const iconeVar = (url: string) => ({ "--icone": `url("${url}")` }) as CSSProperties;

export default function Ministerios() {
  const [atual, setAtual] = useState(0);
  const [tocou, setTocou] = useState(false);
  const [ref, visivel] = useInView<HTMLDivElement>(false);

  // Passa sozinho até a pessoa tocar em um ministério.
  useEffect(() => {
    if (tocou || !visivel || prefersReducedMotion()) return;
    const id = setInterval(() => setAtual((a) => (a + 1) % MINISTERIOS.length), 3200);
    return () => clearInterval(id);
  }, [tocou, visivel]);

  const m = MINISTERIOS[atual];

  return (
    <div ref={ref}>
      <div className="grid grid-cols-5 gap-2 sm:gap-4">
        {MINISTERIOS.map((d, i) => {
          const ativo = i === atual;
          return (
            <button
              key={d.nome}
              type="button"
              aria-pressed={ativo}
              aria-label={d.nome}
              onClick={() => {
                setTocou(true);
                setAtual(i);
              }}
              className="aspect-square rounded-2xl border-2 flex items-center justify-center transition-colors duration-300"
              style={{
                color: ativo ? "#0a192f" : d.cor,
                backgroundColor: ativo ? d.cor : "transparent",
                borderColor: ativo ? d.cor : `${d.cor}55`,
              }}
            >
              <span className="viva-icone w-3/5 h-3/5" style={iconeVar(d.icone)} />
            </button>
          );
        })}
      </div>

      <div
        className="relative mt-4 overflow-hidden rounded-3xl p-6 sm:p-10 min-h-[260px] sm:min-h-[280px] flex flex-col justify-end transition-colors duration-500"
        style={{ backgroundColor: `${m.cor}1f` }}
        aria-live={tocou ? "polite" : "off"}
      >
        <span
          key={`i-${m.nome}`}
          className="viva-icone viva-troca absolute -right-6 -top-6 w-44 h-44 sm:w-64 sm:h-64"
          style={{ ...iconeVar(m.icone), color: `${m.cor}59` }}
        />
        <div key={m.nome} className="viva-troca relative">
          <p className="text-base font-semibold" style={{ color: m.cor }}>{m.nome}</p>
          <p className="mt-1 text-3xl sm:text-5xl font-bold text-slate-white tracking-tight">{m.pergunta}</p>
          <p className="mt-3 text-base sm:text-lg text-slate-light max-w-md">{m.contribuicao}</p>
        </div>
      </div>
    </div>
  );
}

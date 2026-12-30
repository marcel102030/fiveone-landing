import { useState } from "react";

// Cada frase leva a um ponto real da grade do curso.
const FRASES = [
  { frase: "Sinto que Deus me chamou, mas não sei para quê.", onde: "Módulo 1", aula: "Entendendo o que é chamado e propósito" },
  { frase: "Já tentei servir, mas nunca me encaixei.", onde: "Módulo 2", aula: "O caminho para conhecer o seu dom" },
  { frase: "Sei qual é o meu dom, mas não sei desenvolver.", onde: "Módulo 3", aula: "O processo de amadurecimento em cada ministério" },
  { frase: "Faço de tudo na igreja e termino cansado.", onde: "Módulo 4", aula: "Servindo com limites saudáveis" },
];

export default function Identificacao() {
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const alternar = (i: number) =>
    setMarcadas((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i]));

  return (
    <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 items-start">
      {FRASES.map((f, i) => {
        const on = marcadas.includes(i);
        return (
          <button
            key={f.frase}
            type="button"
            aria-expanded={on}
            onClick={() => alternar(i)}
            className={`text-left rounded-2xl border-2 p-5 transition-colors duration-300 ${
              on ? "bg-mint border-mint text-navy" : "border-slate/25 text-slate-white hover:border-mint/60"
            }`}
          >
            <span className="flex items-start justify-between gap-4">
              <span className="text-lg font-semibold leading-snug">{f.frase}</span>
              <span
                aria-hidden
                className={`shrink-0 mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center ${on ? "border-navy bg-navy" : "border-slate/50"}`}
              >
                {on && (
                  <svg className="w-3.5 h-3.5 text-mint" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </span>
            </span>
            <span className={`grid transition-all duration-300 ${on ? "grid-rows-[1fr] mt-3" : "grid-rows-[0fr]"}`}>
              <span className="overflow-hidden text-base">
                <strong>{f.onde}:</strong> {f.aula}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

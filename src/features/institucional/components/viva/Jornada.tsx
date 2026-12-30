import { useEffect, useRef, useState } from "react";

type Modulo = { title: string; lessons: string[] };

/** Os módulos como um caminho: a linha se preenche com a rolagem e cada parada abre as aulas. */
export default function Jornada({ modulos }: { modulos: Modulo[] }) {
  const [aberto, setAberto] = useState<number | null>(0);
  const [progresso, setProgresso] = useState(0);
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let raf = 0;
    const medir = () => {
      raf = 0;
      const r = ref.current?.getBoundingClientRect();
      if (r) setProgresso(Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height)));
    };
    const aoRolar = () => {
      if (!raf) raf = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
    };
  }, []);

  return (
    <ol ref={ref} className="relative">
      <span aria-hidden className="absolute left-[23px] top-6 bottom-6 w-0.5 bg-slate/20" />
      <span
        aria-hidden
        className="absolute left-[23px] top-6 bottom-6 w-0.5 bg-mint origin-top"
        style={{ transform: `scaleY(${progresso})` }}
      />
      {modulos.map((m, i) => {
        const [nome, caminho] = m.title.split(": ");
        const on = aberto === i;
        const passou = progresso >= i / modulos.length + 0.02;
        return (
          <li key={m.title} className="relative pl-[68px] pb-3 last:pb-0">
            <span
              aria-hidden
              className={`absolute left-0 top-3 w-12 h-12 rounded-full border-2 flex items-center justify-center text-lg font-bold transition-colors duration-500 ${
                passou ? "bg-mint border-mint text-navy" : "bg-navy border-slate/40 text-slate-light"
              }`}
            >
              {i + 1}
            </span>
            <button
              type="button"
              aria-expanded={on}
              onClick={() => setAberto(on ? null : i)}
              className="w-full text-left py-3 flex items-center justify-between gap-3"
            >
              <span>
                <span className="block text-xl sm:text-2xl font-bold text-slate-white">{nome}</span>
                <span className="block text-sm sm:text-base text-slate-light">{caminho}</span>
              </span>
              <svg
                className={`shrink-0 w-6 h-6 text-mint transition-transform duration-300 ${on ? "rotate-45" : ""}`}
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <div className={`grid transition-all duration-300 ease-out ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <ul className="overflow-hidden" aria-hidden={!on}>
                {m.lessons.map((l) => (
                  <li key={l} className="py-2 text-base text-slate-light border-t border-slate/15 last:mb-3">
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

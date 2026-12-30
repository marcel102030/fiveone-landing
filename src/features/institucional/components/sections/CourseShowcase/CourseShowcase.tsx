import VivaCard from "../../viva/VivaCard";
import { UPCOMING_COURSES } from "../../../data/courses";

// Cursos em breve: importados da fonte única em data/courses.ts
// Altere lá — reflete aqui e na página /cursos automaticamente.
const upcoming = UPCOMING_COURSES;

const CourseShowcase = () => {
  return (
    <section
      id="cursos"
      className="relative bg-navy-light/40 py-20 lg:py-28 overflow-hidden"
      aria-labelledby="cursos-heading"
    >
      {/* Gradient sutil de fundo */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-mint/[0.08] blur-[120px] rounded-full" />
        <div className="absolute bottom-0 left-0 w-[700px] h-[400px] bg-golden/[0.06] blur-[120px] rounded-full" />
        <div className="absolute top-1/2 right-0 w-[550px] h-[450px] bg-mint/[0.07] blur-[80px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
        {/* Cabeçalho da seção */}
        <div className="max-w-2xl mx-auto text-center mb-12 lg:mb-16">
          <span className="inline-block px-3 py-1 rounded-full bg-mint/10 border border-mint/30 text-mint text-xs font-medium uppercase tracking-wider mb-4">
            Nossos cursos
          </span>
          <h2
            id="cursos-heading"
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-white tracking-tight"
          >
            Conhecimento bíblico que <span className="text-mint">transforma</span> a sua vida
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate">
            Comece pelo curso Viva o seu Chamado, em pré-venda. Em breve novos temas
            para aprofundar a sua jornada.
          </p>
        </div>

        <VivaCard />

        {/* Em breve */}
        <div className="mt-10 lg:mt-14">
          <h3 className="text-lg font-semibold text-slate-light mb-5 text-center">
            Próximos cursos
          </h3>
          <div className="grid sm:grid-cols-2 gap-4 lg:gap-5">
            {upcoming.map((c) => (
              <div
                key={c.title}
                className="relative bg-navy-light/60 border border-slate/10 rounded-2xl overflow-hidden backdrop-blur-sm"
              >
                {/* Área de capa 1200×630 — aspect-ratio 40/21 */}
                {c.coverUrl ? (
                  <img src={c.coverUrl} alt={c.title} className="w-full aspect-[40/21] object-cover" />
                ) : (
                  <div className="w-full aspect-[40/21] bg-gradient-to-br from-navy-light via-navy to-navy-light flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-mint/5 to-golden/5" />
                    <span className="relative text-slate/25 text-xs tracking-widest uppercase">Imagem em breve</span>
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h4 className="text-base font-semibold text-slate-light">{c.title}</h4>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-golden/15 border border-golden/30 text-golden text-2xs font-medium uppercase tracking-wider">
                      Em breve
                    </span>
                  </div>
                  <p className="text-sm text-slate leading-relaxed">{c.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CourseShowcase;

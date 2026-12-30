import { useEffect } from "react";
import { Link } from "react-router-dom";
import VivaCard from "../components/viva/VivaCard";
import imgProximosCursos from "../assets/images/ProximosCursos.png";
import imgNossosCursos from "../assets/images/NossosCursos.png";
import apostoloIcon from "../../../assets/images/icons/apostolo.png";
import profetaIcon  from "../../../assets/images/icons/profeta.png";
import evangelistaIcon from "../../../assets/images/icons/evangelista.png";
import pastorIcon from "../../../assets/images/icons/pastor.png";
import mestreIcon from "../../../assets/images/icons/mestre.png";
import { UPCOMING_COURSES as upcoming } from "../data/courses";

// BookIcon removido — card Cursos online agora usa imagem de capa

// ChurchIcon removido — card de treinamentos agora usa imagem de capa

const Cursos = () => {
  useEffect(() => {
    document.title = "Cursos e Treinamentos | Five One";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        "content",
        "Cursos bíblicos online e treinamentos dos 5 Ministérios para igrejas. Fundamento teológico, linguagem clara e aplicação prática — para você e para a sua comunidade."
      );
    }
  }, []);

  return (
    <div className="bg-navy text-slate-light min-h-screen relative overflow-hidden">
      {/* Decorações globais da página — ícones dos ministérios nas laterais */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden hidden lg:block">
        <img src={apostoloIcon}    alt="" className="absolute top-[5%]    left-[1.5%] w-16 opacity-[0.07] grayscale" />
        <img src={evangelistaIcon} alt="" className="absolute top-[30%]   left-[1%]   w-14 opacity-[0.05] grayscale" />
        <img src={mestreIcon}      alt="" className="absolute top-[60%]   left-[2%]   w-14 opacity-[0.06] grayscale" />
        <img src={profetaIcon}     alt="" className="absolute top-[12%]   right-[1.5%] w-16 opacity-[0.07] grayscale" />
        <img src={pastorIcon}      alt="" className="absolute top-[50%]   right-[1%]   w-14 opacity-[0.05] grayscale" />
        <img src={evangelistaIcon} alt="" className="absolute bottom-[8%] right-[2%]   w-12 opacity-[0.06] grayscale" />
      </div>
      {/* Grid de pontos sutil */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{ backgroundImage: 'radial-gradient(circle, #64ffda 1px, transparent 1px)', backgroundSize: '44px 44px' }} />

      {/* ──────────────────────────────────── Hero da página — banner full-bleed ─── */}
      {/* bg = mesma cor do fundo da imagem (#2e2e2e) → laterais sem emenda.
          object-contain mantém a imagem inteira (sem corte) e nunca a estica
          além do tamanho nativo (sem perda de qualidade). */}
      <section className="relative overflow-hidden bg-[#2e2e2e]">
        <img
          src={imgNossosCursos}
          alt="Nossos cursos — conhecimento bíblico que transforma você e a sua igreja"
          className="block w-full h-[160px] sm:h-[230px] lg:h-[300px] object-contain object-center"
          loading="eager"
          draggable={false}
        />
        {/* Gradiente na base — funde suavemente no fundo navy da página */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-navy to-transparent" />
      </section>

      {/* ───────────────────────────── Card destaque Apologética ─── */}
      <section id="cursos" className="pt-6 pb-14 lg:pb-16 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mb-8 lg:mb-10">
            <span className="inline-block px-3 py-1 rounded-full bg-mint/10 border border-mint/30 text-mint text-xs font-medium uppercase tracking-wider mb-3">
              Cursos online
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-white tracking-tight">
              Estude no seu ritmo, com profundidade
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              Conteúdo 100% online, com certificado e acesso por 1 ano a partir
              da sua compra.
            </p>
          </div>

          <VivaCard />
        </div>
      </section>

      {/* ──────────────────────────────────── Próximos cursos ─── */}
      <section className="py-16 lg:py-20 bg-navy-light/30">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          {/* Banner visual da seção */}
          <div className="relative rounded-2xl overflow-hidden mb-10 lg:mb-12 max-w-4xl mx-auto">
            <img src={imgProximosCursos} alt="Próximos Cursos Five One" className="w-full h-48 sm:h-56 object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/30 to-transparent flex flex-col justify-end p-6 sm:p-8">
              <span className="inline-block self-start px-3 py-1 rounded-full bg-golden/20 border border-golden/40 text-golden text-xs font-medium uppercase tracking-wider mb-3">
                Em breve
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
                Próximos cursos no catálogo
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-light/80">
                Estamos preparando novos conteúdos para fortalecer ainda mais sua jornada bíblica.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
            {upcoming.map((c) => (
              <div
                key={c.title}
                className="relative bg-navy-light/60 border border-slate/10 rounded-2xl overflow-hidden backdrop-blur-sm hover:border-slate/20 transition-colors"
              >
                {/* Área de capa 1200×630 — aspect-ratio 40/21 ≈ 1200/630 */}
                {c.coverUrl ? (
                  <img
                    src={c.coverUrl}
                    alt={c.title}
                    className="w-full aspect-[40/21] object-cover"
                  />
                ) : (
                  <div className="w-full aspect-[40/21] bg-gradient-to-br from-navy-light via-navy to-navy-light flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-mint/5 to-golden/5" />
                    <span className="relative text-slate/30 text-xs font-medium tracking-widest uppercase">Imagem 1200×630 em breve</span>
                  </div>
                )}
                {/* Conteúdo */}
                <div className="p-6">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate/10 border border-slate/20 text-slate text-2xs font-medium uppercase tracking-wider mb-3">
                    {c.category}
                  </span>
                  <h3 className="text-lg lg:text-xl font-semibold text-slate-light mb-2">
                    {c.title}
                  </h3>
                  <p className="text-sm text-slate leading-relaxed">{c.description}</p>
                  <div className="mt-4 pt-4 border-t border-slate/10">
                    <span className="inline-flex items-center gap-1.5 text-2xs text-golden uppercase tracking-wider font-semibold">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      Em produção
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────── CTA final ─── */}
      <section className="relative py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-navy-light to-navy" />
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[500px] bg-mint/[0.08] blur-[150px] rounded-full" />
        </div>

        <div className="relative max-w-3xl mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-white tracking-tight">
            Não sabe por onde <span className="text-mint">começar?</span>
          </h2>
          <p className="mt-5 text-base sm:text-lg text-slate max-w-xl mx-auto">
            Faça o Teste dos 5 Ministérios — gratuito, leva ~5 minutos e ajuda
            você a entender qual o seu chamado antes de escolher um curso.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/descubra-seu-dom"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-mint text-navy font-semibold rounded-xl shadow-mint hover:shadow-mint-strong hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
            >
              Fazer o teste grátis
            </Link>
            <Link
              to="/contato"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-transparent border border-mint/40 text-mint font-semibold rounded-xl hover:bg-mint/10 hover:border-mint/60 transition-all duration-200"
            >
              Falar com a Five One
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Cursos;

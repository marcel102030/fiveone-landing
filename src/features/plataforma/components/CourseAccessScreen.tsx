import { JORNADA_HOTMART_URL } from '../../institucional/data/courses';

interface Props {
  variant: 'buy' | 'locked';
  courseName: string;
  /** Texto do motivo quando variant='locked' (ex.: "Conclua a etapa anterior"). */
  label?: string;
  /** Página de vendas, quando o curso é vendido à parte da Jornada. */
  salesUrl?: string;
  /** Fim do acesso (ISO), quando o prazo do aluno já venceu. */
  expiredAt?: string;
}

const LockIcon = () => (
  <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="4.5" y="11" width="15" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

/**
 * Tela exibida quando o curso não está acessível:
 * - variant 'buy'    → aluno não comprou a Jornada.
 * - variant 'locked' → etapa ainda travada pelo drip de etapas.
 */
export default function CourseAccessScreen({ variant, courseName, label, salesUrl, expiredAt }: Props) {
  const buy = variant === 'buy';
  return (
    <div className="min-h-screen bg-navy flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 right-0 w-[520px] h-[420px] bg-mint/[0.06] blur-[120px] rounded-full" />
        <div className="absolute bottom-0 left-1/4 w-[520px] h-[380px] bg-golden/[0.04] blur-[120px] rounded-full" />
      </div>
      <div className="relative max-w-md w-full text-center bg-navy-light border border-white/10 rounded-3xl p-8">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-mint/10 border border-mint/30 text-mint flex items-center justify-center mb-5">
          <LockIcon />
        </div>
        <span className="inline-block px-3 py-1 rounded-full bg-mint/10 border border-mint/30 text-mint text-[11px] font-semibold uppercase tracking-wider mb-3">
          {expiredAt ? 'Acesso encerrado' : buy ? (salesUrl ? 'Curso' : 'Jornada Cristã') : (label || 'Etapa bloqueada')}
        </span>
        <h1 className="text-2xl font-bold text-slate-white">{courseName}</h1>

        {buy ? (
          <>
            <p className="text-sm text-slate mt-3 leading-relaxed">
              {expiredAt ? (
                <>Seu período de acesso terminou em {new Date(expiredAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.
                Para voltar a assistir, garanta uma nova matrícula.</>
              ) : salesUrl ? (
                <>Você ainda não tem acesso a este curso. Veja como funciona e garanta a sua vaga.</>
              ) : (
                <>Este curso faz parte da <strong className="text-slate-light">Jornada Cristã</strong>. Com a Jornada
                liberada, você acessa todas as etapas, começando pela sua.</>
              )}
            </p>
            <a
              href={salesUrl ?? JORNADA_HOTMART_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block w-full mt-6 rounded-xl bg-mint px-5 py-3.5 text-sm font-bold text-navy shadow-mint hover:bg-mint/90 transition-colors"
            >
              {salesUrl ? 'Conhecer o curso' : 'Quero fazer a Jornada'}
            </a>
          </>
        ) : (
          <>
            <p className="text-sm text-slate mt-3 leading-relaxed">
              Você já tem acesso à Jornada, mas esta etapa ainda não liberou.{' '}
              {label === 'Abre ao concluir a Jornada'
                ? 'Esta etapa abre quando você concluir até a última etapa.'
                : 'Conclua a etapa anterior para avançar — uma de cada vez.'}
            </p>
            <a
              href="/plataforma"
              className="inline-block w-full mt-6 rounded-xl bg-mint px-5 py-3.5 text-sm font-bold text-navy shadow-mint hover:bg-mint/90 transition-colors"
            >
              Ir para a minha etapa
            </a>
          </>
        )}
      </div>
    </div>
  );
}

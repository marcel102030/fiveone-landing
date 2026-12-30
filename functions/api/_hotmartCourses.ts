// Regras puras de compra → curso, usadas pelo webhook da Hotmart e pelos e-mails.

/** Curso "Viva o seu Chamado" em platform_ministry. */
export const VIVA_COURSE_ID = 'VIVA_CHAMADO';

// Pré-venda: cursos cujo acesso só abre numa data futura. Enquanto a data não
// chega, o e-mail de boas-vindas avisa "vaga garantida, abre em <data>".
// O teste _hotmartCourses.test.ts garante a sincronia com
// features/plataforma/config/courseLaunch.ts e features/institucional/data/courses.ts.
export const PRESALE_LAUNCH: Record<string, string> = {
  [VIVA_COURSE_ID]: '2027-02-10T09:00:00-03:00',
};

// Jornada Cristã: 5 etapas. Comprar a Jornada dá direito a TODAS (matrícula nas
// 5); a trava de etapa (useCourseAccess) é quem decide o que fica aberto.
// Manter em sincronia com features/plataforma/services/stageGating.ts.
export const JORNADA_STAGES = ['DESCOBERTA', 'FUNDAMENTOS', 'CRESCIMENTO', 'SERVICO', 'MULTIPLICACAO'];

/** Dado o curso do produto, retorna os cursos a matricular: as 5 etapas se for Jornada, senão só ele. */
export function coursesForProduct(courseId: string | null): string[] {
  if (courseId && JORNADA_STAGES.includes(courseId.toUpperCase())) return [...JORNADA_STAGES];
  return courseId ? [courseId] : [];
}

/** Data de lançamento por extenso (ex.: "10 de fevereiro"), ou null se o curso não tem pré-venda. */
export function launchDateLabel(courseId: string | null): string | null {
  const iso = courseId ? PRESALE_LAUNCH[courseId.toUpperCase()] : undefined;
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
}

/** Igual a launchDateLabel, mas só enquanto o curso ainda não abriu; depois, null. */
export function presaleLaunchLabel(courseId: string | null, now: number = Date.now()): string | null {
  const iso = courseId ? PRESALE_LAUNCH[courseId.toUpperCase()] : undefined;
  if (!iso || now >= new Date(iso).getTime()) return null;
  return launchDateLabel(courseId);
}

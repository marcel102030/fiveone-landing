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

/** Cursos com certificado só depois de TODAS as aulas, inclusive as que ainda não abriram. */
export const FULL_COURSE_CERTIFICATE = [VIVA_COURSE_ID];

type LessonRelease = { id: string; status: string; release_at: string | null };

function isReleased(l: LessonRelease, now: number): boolean {
  const at = l.release_at ? new Date(l.release_at).getTime() : null;
  if (l.status === 'published') return at === null || at <= now;
  return l.status === 'scheduled' && at !== null && at <= now;
}

/**
 * Aulas que o aluno precisa ter concluído para receber o certificado, ou null se
 * o curso ainda tem aula por abrir e só certifica no fim.
 */
export function lessonsForCertificate(courseId: string, lessons: LessonRelease[], now: number = Date.now()): string[] | null {
  const released = lessons.filter((l) => isReleased(l, now));
  if (FULL_COURSE_CERTIFICATE.includes(courseId.toUpperCase()) && released.length < lessons.length) return null;
  return released.map((l) => l.id);
}

/** Data do pedido no aviso da Hotmart (milissegundos ou ISO), ou null se faltar ou for inválida. */
export function parseOrderDate(value: unknown): Date | null {
  if (value == null || value === '') return null;
  const d = new Date(typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : (value as string | number));
  return Number.isNaN(d.getTime()) ? null : d;
}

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

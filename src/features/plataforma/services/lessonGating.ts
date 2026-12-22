import type { LessonRef } from './platformContent';

/**
 * Estado de liberação de uma aula para o aluno:
 * - `available`  → pode assistir agora
 * - `locked`     → trava do "drip": precisa concluir a aula anterior
 * - `coming_soon`→ ainda não lançada (data de liberação futura) → "em breve"
 */
export type LessonGate = 'available' | 'locked' | 'coming_soon';

/** Aula "em breve": tem data de liberação (`release_at`) no futuro. */
export function isComingSoon(lesson: Pick<LessonRef, 'releaseAt'>, now: number = Date.now()): boolean {
  if (!lesson.releaseAt) return false;
  const t = new Date(lesson.releaseAt).getTime();
  return Number.isFinite(t) && t > now;
}

/**
 * Calcula o estado de cada aula de um curso aplicando o "drip" sequencial:
 *
 * - Aulas "em breve" (data futura) → sempre `coming_soon` e NÃO entram na sequência.
 * - Entre as aulas lançadas (na ordem recebida), a 1ª já abre; cada seguinte só
 *   abre quando a aula lançada anterior foi concluída. Aula concluída continua
 *   acessível (para rever).
 *
 * @param lessons      aulas do curso JÁ ORDENADAS (módulo, depois ordem), incluindo as "em breve".
 * @param isCompleted  predicado de conclusão por aula.
 */
export function computeLessonGates(
  lessons: LessonRef[],
  isCompleted: (l: LessonRef) => boolean,
  now: number = Date.now(),
): Map<string, LessonGate> {
  const gates = new Map<string, LessonGate>();
  // A primeira aula lançada abre; as próximas dependem da anterior lançada.
  let prevLaunchedCompleted = true;
  for (const l of lessons) {
    if (isComingSoon(l, now)) {
      gates.set(l.id, 'coming_soon');
      continue; // não participa da sequência do drip
    }
    const done = isCompleted(l);
    const open = prevLaunchedCompleted || done;
    gates.set(l.id, open ? 'available' : 'locked');
    prevLaunchedCompleted = done;
  }
  return gates;
}

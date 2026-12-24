import { listLessons } from './platformContent';

/** Ordem das 5 etapas da Jornada (id do curso em platform_ministry). */
export const JORNADA_STAGES = ['DESCOBERTA', 'FUNDAMENTOS', 'CRESCIMENTO', 'SERVICO', 'MULTIPLICACAO'] as const;
export type JornadaCourseId = typeof JORNADA_STAGES[number];

export function isJornadaCourse(id: string | null | undefined): boolean {
  return !!id && (JORNADA_STAGES as readonly string[]).includes(id);
}

/** Etapa 1..5 → id do curso. */
export function stageCourseId(stage: number): JornadaCourseId | null {
  return stage >= 1 && stage <= 5 ? JORNADA_STAGES[stage - 1] : null;
}

/** Posição (1..5) de um curso da Jornada, ou null. */
export function stageNumberOf(courseId: string): number | null {
  const i = (JORNADA_STAGES as readonly string[]).indexOf(courseId);
  return i >= 0 ? i + 1 : null;
}

export type StageGate = 'available' | 'locked_sequence' | 'locked_until_end';

/**
 * Uma etapa (curso) está concluída quando TODAS as aulas lançadas foram concluídas.
 * Aulas "em breve" não contam (usa a listagem padrão, sem includeComingSoon).
 */
export function makeIsStageCompleted(completed: Set<string>): (courseId: string) => boolean {
  return (courseId: string) => {
    const launched = listLessons({ ministryId: courseId as any, onlyPublished: true, onlyActive: true });
    if (!launched.length) return false; // sem aula lançada → não é concluível ainda
    return launched.every((l) => completed.has(l.videoId) || completed.has(l.id));
  };
}

/**
 * Drip entre as etapas da Jornada:
 * - Começa na etapa do teste (`entryStage`; sem teste → etapa 1).
 * - Dela pra frente é sequencial: a próxima abre quando a anterior é concluída.
 * - As etapas ANTERIORES à inicial ficam travadas até concluir a Jornada (etapa 5).
 * - Concluída a etapa 5, todas abrem (inclusive as anteriores que ficaram para trás).
 */
export function computeStageGates(
  entryStage: number | null,
  isStageCompleted: (courseId: string) => boolean,
): Map<string, StageGate> {
  const entryIdx = Math.min(Math.max((entryStage ?? 1) - 1, 0), 4);
  const gates = new Map<string, StageGate>();
  const jornadaDone = isStageCompleted(JORNADA_STAGES[JORNADA_STAGES.length - 1]);
  for (let idx = 0; idx < JORNADA_STAGES.length; idx++) {
    const id = JORNADA_STAGES[idx];
    if (jornadaDone) { gates.set(id, 'available'); continue; }
    if (idx < entryIdx) { gates.set(id, 'locked_until_end'); continue; }
    if (idx === entryIdx) { gates.set(id, 'available'); continue; }
    // idx > entryIdx → abre se a etapa anterior foi concluída (ou se esta já foi)
    const open = isStageCompleted(JORNADA_STAGES[idx - 1]) || isStageCompleted(id);
    gates.set(id, open ? 'available' : 'locked_sequence');
  }
  return gates;
}

export function stageGateLabel(gate: StageGate): string {
  switch (gate) {
    case 'locked_sequence': return 'Conclua a etapa anterior';
    case 'locked_until_end': return 'Abre ao concluir a Jornada';
    default: return '';
  }
}

/**
 * Etapas ANTERIORES à inicial ficam ocultas (não aparecem na home) até a Jornada
 * ser concluída — aí todas reaparecem desbloqueadas. As próximas (ainda não
 * liberadas) continuam visíveis, porém travadas.
 */
export function isStageHidden(gate: StageGate): boolean {
  return gate === 'locked_until_end';
}

// Lógica pura de pontuação do Teste de Maturidade da Jornada Cristã.
// Sem dependências de runtime — compartilhada entre a página (cliente),
// o endpoint (servidor, autoridade) e os testes.
//
// Regras (documento v1, 14/12/2026):
//  - 48 afirmações, 4 áreas (12 cada), 4 blocos de 3 por área (F, C, S, M).
//  - O 3º item de cada bloco é "⏱" (comportamento concreto e recente), uma trava.
//  - Bloco aprovado: média das 3 >= 3,5 E a nota do item ⏱ >= 3.
//  - Nível da área (1-5): começa em 1 e sobe 1 por bloco aprovado EM SEQUÊNCIA
//    (F → C → S → M), parando no primeiro bloco reprovado.
//  - Etapa geral: média dos 4 níveis, arredondada para baixo, com teto
//    (área mais fraca + 1).
//  - P1 "ainda estou conhecendo a fé" → Descoberta (etapa 1), ignora o resto.
//  - Nota 0-100 por área: (soma das 12 − 12) ÷ 48 × 100 — mostra evolução no reteste.

export type MaturityArea = "conhecimento" | "espiritual" | "comunidade" | "missao";
export const MATURITY_AREAS: MaturityArea[] = [
  "conhecimento",
  "espiritual",
  "comunidade",
  "missao",
];

export type MaturityBlock = "F" | "C" | "S" | "M";
export const MATURITY_BLOCKS: MaturityBlock[] = ["F", "C", "S", "M"];

/** Total de afirmações pontuadas (não conta as 2 perguntas de perfil). */
export const MATURITY_STATEMENT_COUNT = 48;

/** Corte de aprovação do bloco (média das 3 afirmações). */
export const BLOCK_PASS_MEAN = 3.5;
/** Corte da trava ⏱ (comportamento concreto e recente). */
export const TIMED_PASS_MIN = 3;

export interface MaturityAnswer {
  /** 1..48 */
  id: number;
  /** 1..5 */
  value: number;
}

export interface MaturityResult {
  /** Nível 1-5 de cada área. */
  areaLevels: Record<MaturityArea, number>;
  /** Nota 0-100 de cada área (para o gráfico e o reteste). */
  areaScores: Record<MaturityArea, number>;
  /** Média dos 4 níveis (sem arredondar). */
  averageLevel: number;
  /** Etapa antes do teto e da regra P1 (floor da média). */
  stageRaw: number;
  /** Etapa final 1-5. */
  stage: number;
  /** true quando o teto (área mais fraca + 1) reduziu a etapa. */
  cappedByWeakest: boolean;
  /** true quando a P1 "ainda estou conhecendo" forçou Descoberta. */
  forcedDiscoveryByP1: boolean;
  /** Áreas com nível acima da etapa (pontos fortes). */
  strengthAreas: MaturityArea[];
  /** Ponto forte principal (maior nível, desempate pela maior nota) ou null. */
  topStrength: MaturityArea | null;
  /** Área a desenvolver: menor nível, desempate pela menor nota. */
  developArea: MaturityArea;
}

// ─────────────────────────────── Mapeamento por id ───────────────────────────────

/** Área da afirmação por faixa de id (1-12, 13-24, 25-36, 37-48). */
export function areaForStatementId(id: number): MaturityArea | null {
  if (!Number.isInteger(id)) return null;
  if (id >= 1 && id <= 12) return "conhecimento";
  if (id >= 13 && id <= 24) return "espiritual";
  if (id >= 25 && id <= 36) return "comunidade";
  if (id >= 37 && id <= 48) return "missao";
  return null;
}

/** Bloco (F/C/S/M) da afirmação. */
export function blockForStatementId(id: number): MaturityBlock | null {
  if (areaForStatementId(id) === null) return null;
  const local = (id - 1) % 12; // 0..11 dentro da área
  return MATURITY_BLOCKS[Math.floor(local / 3)];
}

/** true se a afirmação é a trava ⏱ (3º item de cada bloco). */
export function isTimedStatementId(id: number): boolean {
  if (areaForStatementId(id) === null) return false;
  return (id - 1) % 3 === 2;
}

/** Os 3 ids (em ordem) do bloco de uma área; o último é o item ⏱. */
export function blockStatementIds(area: MaturityArea, block: MaturityBlock): number[] {
  const ai = MATURITY_AREAS.indexOf(area);
  const bi = MATURITY_BLOCKS.indexOf(block);
  const base = ai * 12 + bi * 3 + 1;
  return [base, base + 1, base + 2];
}

/** Os 12 ids de uma área, em ordem. */
export function areaStatementIds(area: MaturityArea): number[] {
  const ai = MATURITY_AREAS.indexOf(area);
  const base = ai * 12 + 1;
  return Array.from({ length: 12 }, (_, i) => base + i);
}

// ─────────────────────────────── Cálculos ───────────────────────────────

function toValueMap(answers: MaturityAnswer[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const a of answers) {
    if (
      Number.isInteger(a.id) &&
      a.id >= 1 &&
      a.id <= MATURITY_STATEMENT_COUNT &&
      typeof a.value === "number" &&
      a.value >= 1 &&
      a.value <= 5
    ) {
      m.set(a.id, a.value);
    }
  }
  return m;
}

/** Bloco aprovado: média das 3 >= 3,5 E item ⏱ >= 3. Faltando resposta → reprova. */
export function isBlockApproved(values: [number, number, number]): boolean {
  const [a, b, timed] = values;
  const mean = (a + b + timed) / 3;
  return mean >= BLOCK_PASS_MEAN && timed >= TIMED_PASS_MIN;
}

/** Nível 1-5 de uma área a partir do mapa de respostas. */
export function computeAreaLevel(values: Map<number, number>, area: MaturityArea): number {
  let level = 1;
  for (const block of MATURITY_BLOCKS) {
    const ids = blockStatementIds(area, block);
    const trio = ids.map((id) => values.get(id) ?? 0) as [number, number, number];
    if (isBlockApproved(trio)) level += 1;
    else break; // sequência interrompida no primeiro bloco reprovado
  }
  return level;
}

/** Nota 0-100 de uma área: (soma das 12 − 12) ÷ 48 × 100. */
export function computeAreaScore(values: Map<number, number>, area: MaturityArea): number {
  const sum = areaStatementIds(area).reduce((s, id) => s + (values.get(id) ?? 0), 0);
  return Math.round(((sum - 12) / 48) * 100);
}

export interface StageFromLevels {
  stageRaw: number;
  cap: number;
  stage: number;
  cappedByWeakest: boolean;
  averageLevel: number;
}

/**
 * Etapa a partir dos 4 níveis de área (sem a regra P1).
 * Média arredondada para baixo, com teto = (área mais fraca + 1).
 */
export function stageFromLevels(levels: number[]): StageFromLevels {
  const sum = levels.reduce((s, n) => s + n, 0);
  const averageLevel = sum / levels.length;
  const stageRaw = Math.floor(averageLevel);
  const cap = Math.min(...levels) + 1;
  const cappedByWeakest = stageRaw > cap;
  const stage = Math.max(1, Math.min(5, Math.min(stageRaw, cap)));
  return { stageRaw, cap, stage, cappedByWeakest, averageLevel };
}

export interface ComputeOptions {
  /** true quando a P1 é "ainda estou conhecendo a fé cristã". */
  discoveryP1?: boolean;
}

/** Resultado completo do teste a partir das 48 respostas. */
export function computeMaturityResult(
  answers: MaturityAnswer[],
  opts: ComputeOptions = {},
): MaturityResult {
  const values = toValueMap(answers);

  const areaLevels = {} as Record<MaturityArea, number>;
  const areaScores = {} as Record<MaturityArea, number>;
  for (const area of MATURITY_AREAS) {
    areaLevels[area] = computeAreaLevel(values, area);
    areaScores[area] = computeAreaScore(values, area);
  }

  const levelVals = MATURITY_AREAS.map((a) => areaLevels[a]);
  const { stageRaw, stage: stageByLevels, cappedByWeakest, averageLevel } =
    stageFromLevels(levelVals);

  let stage = stageByLevels;
  let forcedDiscoveryByP1 = false;
  if (opts.discoveryP1) {
    stage = 1;
    forcedDiscoveryByP1 = true;
  }

  // Pontos fortes: nível acima da etapa.
  const strengthAreas = MATURITY_AREAS.filter((a) => areaLevels[a] > stage);
  const topStrength =
    [...strengthAreas].sort(
      (a, b) => areaLevels[b] - areaLevels[a] || areaScores[b] - areaScores[a],
    )[0] ?? null;

  // Área a desenvolver: menor nível, desempate pela menor nota.
  const developArea = [...MATURITY_AREAS].sort(
    (a, b) => areaLevels[a] - areaLevels[b] || areaScores[a] - areaScores[b],
  )[0];

  return {
    areaLevels,
    areaScores,
    averageLevel,
    stageRaw,
    stage,
    cappedByWeakest,
    forcedDiscoveryByP1,
    strengthAreas,
    topStrength,
    developArea,
  };
}

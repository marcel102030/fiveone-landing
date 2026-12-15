import { describe, it, expect } from "vitest";
import {
  areaForStatementId,
  blockForStatementId,
  isTimedStatementId,
  blockStatementIds,
  areaStatementIds,
  isBlockApproved,
  computeAreaLevel,
  computeAreaScore,
  stageFromLevels,
  computeMaturityResult,
  MATURITY_AREAS,
  MATURITY_BLOCKS,
  type MaturityAnswer,
  type MaturityArea,
} from "./scoring";

// ───────── Helpers de teste ─────────

/** Monta respostas (1-5) para produzir níveis-alvo exatos por área. */
function answersForLevels(levels: Record<MaturityArea, number>): MaturityAnswer[] {
  const out: MaturityAnswer[] = [];
  for (const area of MATURITY_AREAS) {
    const approvedBlocks = levels[area] - 1; // nível = 1 + blocos aprovados em sequência
    MATURITY_BLOCKS.forEach((block, bi) => {
      const ids = blockStatementIds(area, block);
      const trio = bi < approvedBlocks ? [4, 4, 4] : [1, 1, 1];
      ids.forEach((id, i) => out.push({ id, value: trio[i] }));
    });
  }
  return out;
}

function allValue(v: number): MaturityAnswer[] {
  return Array.from({ length: 48 }, (_, i) => ({ id: i + 1, value: v }));
}

// ───────── Mapeamento por id ─────────

describe("mapeamento por id", () => {
  it("área por faixa de id", () => {
    expect(areaForStatementId(1)).toBe("conhecimento");
    expect(areaForStatementId(12)).toBe("conhecimento");
    expect(areaForStatementId(13)).toBe("espiritual");
    expect(areaForStatementId(24)).toBe("espiritual");
    expect(areaForStatementId(25)).toBe("comunidade");
    expect(areaForStatementId(36)).toBe("comunidade");
    expect(areaForStatementId(37)).toBe("missao");
    expect(areaForStatementId(48)).toBe("missao");
    expect(areaForStatementId(0)).toBeNull();
    expect(areaForStatementId(49)).toBeNull();
  });

  it("bloco F/C/S/M por posição dentro da área", () => {
    expect(blockForStatementId(1)).toBe("F");
    expect(blockForStatementId(3)).toBe("F");
    expect(blockForStatementId(4)).toBe("C");
    expect(blockForStatementId(6)).toBe("C");
    expect(blockForStatementId(7)).toBe("S");
    expect(blockForStatementId(10)).toBe("M");
    expect(blockForStatementId(12)).toBe("M");
    expect(blockForStatementId(13)).toBe("F"); // reinicia na próxima área
    expect(blockForStatementId(48)).toBe("M");
  });

  it("trava ⏱ é o 3º item de cada bloco", () => {
    // Conhecimento: 3,6,9,12 são ⏱ (bate com o documento)
    expect(isTimedStatementId(3)).toBe(true);
    expect(isTimedStatementId(6)).toBe(true);
    expect(isTimedStatementId(9)).toBe(true);
    expect(isTimedStatementId(12)).toBe(true);
    expect(isTimedStatementId(1)).toBe(false);
    expect(isTimedStatementId(2)).toBe(false);
    // Missão: 39,42,45,48
    expect(isTimedStatementId(39)).toBe(true);
    expect(isTimedStatementId(48)).toBe(true);
    expect(isTimedStatementId(37)).toBe(false);
  });

  it("ids de bloco e de área", () => {
    expect(blockStatementIds("conhecimento", "F")).toEqual([1, 2, 3]);
    expect(blockStatementIds("missao", "M")).toEqual([46, 47, 48]);
    expect(areaStatementIds("conhecimento")).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(areaStatementIds("missao")).toEqual([37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48]);
  });
});

// ───────── Bloco aprovado + trava ─────────

describe("isBlockApproved", () => {
  it("aprova quando média >= 3,5 e ⏱ >= 3", () => {
    expect(isBlockApproved([4, 4, 4])).toBe(true);
    expect(isBlockApproved([5, 3, 3])).toBe(true); // média 3.67, ⏱ 3
    expect(isBlockApproved([4, 4, 3])).toBe(true); // média 3.67, ⏱ 3
  });
  it("reprova quando a média fica abaixo de 3,5", () => {
    expect(isBlockApproved([3, 3, 3])).toBe(false); // média 3
    expect(isBlockApproved([4, 3, 3])).toBe(false); // média 3.33
  });
  it("a trava ⏱ reprova mesmo com média alta", () => {
    expect(isBlockApproved([5, 5, 2])).toBe(false); // média 4, mas ⏱ 2
    expect(isBlockApproved([5, 5, 1])).toBe(false);
  });
});

describe("computeAreaLevel", () => {
  it("para no primeiro bloco reprovado, mesmo com bloco acima alto", () => {
    // F aprovado, C reprovado, S aprovado → nível 2 (exemplo do documento)
    const m = new Map<number, number>();
    // Conhecimento: F=1,2,3 ; C=4,5,6 ; S=7,8,9 ; M=10,11,12
    [1, 2, 3].forEach((id) => m.set(id, 4)); // F aprovado
    [4, 5, 6].forEach((id) => m.set(id, 1)); // C reprovado
    [7, 8, 9].forEach((id) => m.set(id, 5)); // S alto mas inalcançável
    [10, 11, 12].forEach((id) => m.set(id, 5));
    expect(computeAreaLevel(m, "conhecimento")).toBe(2);
  });
});

describe("computeAreaScore", () => {
  it("(soma − 12) ÷ 48 × 100", () => {
    const todos5 = new Map(allValue(5).map((a) => [a.id, a.value]));
    expect(computeAreaScore(todos5, "conhecimento")).toBe(100); // soma 60
    const todos1 = new Map(allValue(1).map((a) => [a.id, a.value]));
    expect(computeAreaScore(todos1, "conhecimento")).toBe(0); // soma 12
    const todos3 = new Map(allValue(3).map((a) => [a.id, a.value]));
    expect(computeAreaScore(todos3, "conhecimento")).toBe(50); // soma 36 → 24/48
  });
});

// ───────── Etapa (os 4 exemplos do documento) ─────────

describe("stageFromLevels — exemplos do documento", () => {
  it("Pessoa A: 3,3,2,2 → Fundamentos (2)", () => {
    const r = stageFromLevels([3, 3, 2, 2]);
    expect(r.stageRaw).toBe(2); // média 2,5 → floor 2
    expect(r.cap).toBe(3); // mais fraca 2 + 1
    expect(r.stage).toBe(2);
    expect(r.cappedByWeakest).toBe(false);
  });

  it("Pessoa B: 4,4,4,1 → Fundamentos (2) por causa do teto", () => {
    const r = stageFromLevels([4, 4, 4, 1]);
    expect(r.stageRaw).toBe(3); // média 3,25 → floor 3
    expect(r.cap).toBe(2); // mais fraca 1 + 1
    expect(r.stage).toBe(2); // teto derruba para 2
    expect(r.cappedByWeakest).toBe(true);
  });

  it("Pessoa C: 4,3,4,4 → Crescimento (3)", () => {
    const r = stageFromLevels([4, 3, 4, 4]);
    expect(r.stageRaw).toBe(3); // média 3,75 → floor 3
    expect(r.cap).toBe(4); // mais fraca 3 + 1
    expect(r.stage).toBe(3);
    expect(r.cappedByWeakest).toBe(false);
  });

  it("Pessoa D: 5,5,4,5 → Serviço (4)", () => {
    const r = stageFromLevels([5, 5, 4, 5]);
    expect(r.stageRaw).toBe(4); // média 4,75 → floor 4
    expect(r.cap).toBe(5);
    expect(r.stage).toBe(4);
  });
});

// ───────── Pipeline completo ─────────

describe("computeMaturityResult", () => {
  it("todas 5 → todas as áreas nível 5, etapa 5 (Multiplicação)", () => {
    const r = computeMaturityResult(allValue(5));
    expect(Object.values(r.areaLevels)).toEqual([5, 5, 5, 5]);
    expect(r.stage).toBe(5);
    expect(r.areaScores.conhecimento).toBe(100);
  });

  it("todas 1 → todas nível 1, etapa 1 (Descoberta)", () => {
    const r = computeMaturityResult(allValue(1));
    expect(Object.values(r.areaLevels)).toEqual([1, 1, 1, 1]);
    expect(r.stage).toBe(1);
  });

  it("reproduz a Pessoa B via respostas: níveis 4,4,4,1 → etapa 2, Missão a desenvolver", () => {
    const r = computeMaturityResult(
      answersForLevels({ conhecimento: 4, espiritual: 4, comunidade: 4, missao: 1 }),
    );
    expect(r.areaLevels).toEqual({ conhecimento: 4, espiritual: 4, comunidade: 4, missao: 1 });
    expect(r.stage).toBe(2);
    expect(r.cappedByWeakest).toBe(true);
    expect(r.developArea).toBe("missao");
    expect(r.strengthAreas).toContain("conhecimento");
    expect(r.strengthAreas).not.toContain("missao");
  });

  it("reproduz a Pessoa C: níveis 4,3,4,4 → etapa 3, Vida espiritual a desenvolver", () => {
    const r = computeMaturityResult(
      answersForLevels({ conhecimento: 4, espiritual: 3, comunidade: 4, missao: 4 }),
    );
    expect(r.stage).toBe(3);
    expect(r.developArea).toBe("espiritual"); // menor nível, mesmo não estando abaixo da etapa
    expect(r.topStrength).not.toBe("espiritual");
  });

  it("P1 'ainda estou conhecendo' força Descoberta mesmo com notas altas", () => {
    const r = computeMaturityResult(allValue(5), { discoveryP1: true });
    expect(r.stage).toBe(1);
    expect(r.forcedDiscoveryByP1).toBe(true);
    // níveis/notas continuam calculados para o gráfico e o reteste
    expect(Object.values(r.areaLevels)).toEqual([5, 5, 5, 5]);
    expect(r.areaScores.missao).toBe(100);
  });

  it("empate de níveis → área a desenvolver é a de menor nota (desempate)", () => {
    // Conhecimento e Espiritual nível 3; Comunidade e Missão ambos nível 2,
    // mas o bloco F da Missão tem nota menor (ainda aprovado pela trava).
    const set = (ids: number[], v: number) => ids.map((id) => ({ id, value: v }));
    const answers: MaturityAnswer[] = [
      // conhecimento: F+C aprovados → nível 3
      ...set([1, 2, 3, 4, 5, 6], 4),
      ...set([7, 8, 9, 10, 11, 12], 1),
      // espiritual: F+C aprovados → nível 3
      ...set([13, 14, 15, 16, 17, 18], 4),
      ...set([19, 20, 21, 22, 23, 24], 1),
      // comunidade: só F aprovado, com nota alta → nível 2, nota maior
      ...set([25, 26, 27], 5),
      ...set([28, 29, 30, 31, 32, 33, 34, 35, 36], 1),
      // missao: só F aprovado, nota mais baixa (média 3,67, trava 3) → nível 2, nota menor
      { id: 37, value: 4 },
      { id: 38, value: 4 },
      { id: 39, value: 3 },
      ...set([40, 41, 42, 43, 44, 45, 46, 47, 48], 1),
    ];
    const r = computeMaturityResult(answers);
    expect(r.areaLevels.comunidade).toBe(2);
    expect(r.areaLevels.missao).toBe(2);
    expect(r.areaScores.missao).toBeLessThan(r.areaScores.comunidade);
    expect(r.developArea).toBe("missao");
  });
});

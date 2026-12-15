import { describe, it, expect } from "vitest";
import {
  MATURITY_STATEMENTS,
  MATURITY_STAGES,
  PROFILE_QUESTIONS,
  MATURITY_SCALE,
} from "./maturityTest";
import {
  areaForStatementId,
  blockForStatementId,
  isTimedStatementId,
} from "../../../shared/maturity/scoring";

describe("maturityTest — dados x pontuação", () => {
  it("tem exatamente 48 afirmações com ids 1..48 em ordem", () => {
    expect(MATURITY_STATEMENTS).toHaveLength(48);
    expect(MATURITY_STATEMENTS.map((s) => s.id)).toEqual(
      Array.from({ length: 48 }, (_, i) => i + 1),
    );
  });

  it("área/bloco/⏱ declarados batem com o mapeamento por id da pontuação", () => {
    for (const s of MATURITY_STATEMENTS) {
      expect(s.area).toBe(areaForStatementId(s.id));
      expect(s.block).toBe(blockForStatementId(s.id));
      expect(s.timed).toBe(isTimedStatementId(s.id));
    }
  });

  it("cada área tem exatamente 1 trava ⏱ por bloco (4 no total)", () => {
    const timedByArea = new Map<string, number>();
    for (const s of MATURITY_STATEMENTS) {
      if (s.timed) timedByArea.set(s.area, (timedByArea.get(s.area) ?? 0) + 1);
    }
    for (const n of timedByArea.values()) expect(n).toBe(4);
  });

  it("5 etapas numeradas de 1 a 5", () => {
    expect(MATURITY_STAGES.map((s) => s.num)).toEqual([1, 2, 3, 4, 5]);
  });

  it("2 perguntas de perfil; só a P1 tem opção que leva à Descoberta", () => {
    expect(PROFILE_QUESTIONS.map((q) => q.id)).toEqual(["p1", "p2"]);
    const p1 = PROFILE_QUESTIONS[0];
    expect(p1.options.some((o) => o.startsDiscovery)).toBe(true);
    const p2 = PROFILE_QUESTIONS[1];
    expect(p2.options.some((o) => o.startsDiscovery)).toBe(false);
  });

  it("escala de 1 a 5", () => {
    expect(MATURITY_SCALE.map((s) => s.value)).toEqual([1, 2, 3, 4, 5]);
  });
});

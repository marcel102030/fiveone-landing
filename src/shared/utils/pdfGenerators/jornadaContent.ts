// Conteúdo de apoio do PDF do Teste de Maturidade (Jornada Cristã).
// Textos editáveis. Os textos das ETAPAS e o parágrafo automático ficam em
// src/features/institucional/data/maturityTest.ts — aqui só o que é específico
// do PDF: o que cada ÁREA mede e o que significa cada nível (1 a 5).

import type { MaturityArea } from "../../maturity/scoring";

export interface AreaContent {
  /** O que a área mede (uma frase). */
  measures: string;
  /** Blurb curto para cada nível 1..5 (índice 0 = nível 1). */
  levels: [string, string, string, string, string];
}

export const JORNADA_AREA_CONTENT: Record<MaturityArea, AreaContent> = {
  conhecimento: {
    measures: "o quanto você conhece a Bíblia e a fé cristã, e consegue explicá-las a outras pessoas.",
    levels: [
      "Você está começando a conhecer a mensagem central do evangelho.",
      "Lê a Bíblia com constância e conhece as verdades essenciais da fé.",
      "Entende o contexto dos textos e sabe por que crê no que crê.",
      "Responde dúvidas com calma e mostra a outros como a Bíblia aponta para Jesus.",
      "Prepara estudos e mensagens e ensina a Palavra a um grupo.",
    ],
  },
  espiritual: {
    measures: "sua intimidade com Deus no dia a dia: oração, caráter e constância.",
    levels: [
      "Tem segurança do perdão em Jesus e começa a orar por conta própria.",
      "Mantém um tempo a sós com Deus na maioria dos dias.",
      "Pratica disciplinas espirituais e percebe mudanças no seu caráter.",
      "Decide com oração e Palavra e sustenta a rotina mesmo nas dificuldades.",
      "Acompanha outros espiritualmente, e sua vida com Deus serve de exemplo.",
    ],
  },
  comunidade: {
    measures: "sua vida junto da igreja: pertencer, ser conhecido, servir e cuidar.",
    levels: [
      "Faz parte de uma igreja e tem com quem conversar sobre a fé.",
      "Vive em um grupo pequeno e é acompanhado por alguém mais maduro.",
      "Serve com regularidade e busca a pessoa para resolver conflitos.",
      "Ajuda a liderar, acolhe quem chega e cuida de quem passa por necessidade.",
      "Prepara outras pessoas para assumir tarefas e liderança.",
    ],
  },
  missao: {
    measures: "como sua fé transborda para fora: testemunho, evangelismo e discipulado.",
    levels: [
      "Entende que todo cristão é chamado a anunciar Jesus, e é conhecido como cristão.",
      "Conta seu testemunho e fala de Jesus a quem ainda está longe.",
      "Conhece seus dons e convida pessoas a responderem ao evangelho.",
      "Acompanha alguém de perto para ajudar essa pessoa a seguir Jesus.",
      "Treina outros para evangelizar e discipular, e vê a obra se multiplicar.",
    ],
  },
};

/** Blurb do nível (1..5) de uma área. */
export function levelBlurb(area: MaturityArea, level: number): string {
  const idx = Math.max(1, Math.min(5, level)) - 1;
  return JORNADA_AREA_CONTENT[area].levels[idx];
}

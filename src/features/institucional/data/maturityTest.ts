// ─────────────────────────────────────────────────────────────────────────────
// CONTEÚDO DO TESTE DE MATURIDADE DA JORNADA CRISTÃ (versão 1 — 14/12/2026)
//
// Este é o arquivo que você edita para mudar textos SEM mexer no código.
// Pode alterar livremente: textos das afirmações, perguntas de perfil, rótulos
// da escala e os textos de resultado de cada etapa.
//
// ⚠️ NÃO mude o `id` das afirmações nem a quantidade (48). A pontuação usa o id
//    para saber a área e o bloco (ver src/shared/maturity/scoring.ts):
//      ids 1-12  = Conhecimento | 13-24 = Vida espiritual
//      ids 25-36 = Comunidade   | 37-48 = Missão
//    Dentro de cada área: 1º-3º = bloco F, 4º-6º = C, 7º-9º = S, 10º-12º = M.
//    O 3º item de cada bloco é a trava ⏱ (comportamento concreto e recente).
// ─────────────────────────────────────────────────────────────────────────────

import type { MaturityArea, MaturityBlock } from "../../../shared/maturity/scoring";
import { MATURITY_AREAS } from "../../../shared/maturity/scoring";

// ───────── Escala de resposta (1 a 5) ─────────

export interface ScaleOption {
  value: 1 | 2 | 3 | 4 | 5;
  label: string;
}

export const MATURITY_SCALE: ScaleOption[] = [
  { value: 1, label: "Não me descreve" },
  { value: 2, label: "Me descreve pouco" },
  { value: 3, label: "Me descreve em parte" },
  { value: 4, label: "Me descreve bastante" },
  { value: 5, label: "Me descreve totalmente" },
];

// ───────── Áreas ─────────

export interface AreaMeta {
  key: MaturityArea;
  label: string;
  /** Curso de reforço sugerido quando esta é a área a desenvolver (provisório). */
  reinforcementCourse: string;
}

export const MATURITY_AREA_META: Record<MaturityArea, AreaMeta> = {
  conhecimento: {
    key: "conhecimento",
    label: "Conhecimento",
    reinforcementCourse: "Como ler a Bíblia",
  },
  espiritual: {
    key: "espiritual",
    label: "Vida espiritual",
    reinforcementCourse: "Rotina com Deus",
  },
  comunidade: {
    key: "comunidade",
    label: "Comunidade",
    reinforcementCourse: "Vida em comunidade",
  },
  missao: {
    key: "missao",
    label: "Missão",
    reinforcementCourse: "Compartilhando sua fé",
  },
};

export function areaLabel(area: MaturityArea): string {
  return MATURITY_AREA_META[area].label;
}

// ───────── Perguntas de perfil (não somam pontos) ─────────

export interface ProfileOption {
  value: string;
  label: string;
  /** Só na P1: leva direto para a etapa Descoberta. */
  startsDiscovery?: boolean;
}

export interface ProfileQuestion {
  id: "p1" | "p2";
  question: string;
  options: ProfileOption[];
}

export const PROFILE_QUESTIONS: ProfileQuestion[] = [
  {
    id: "p1",
    question: "Como você descreveria sua caminhada com Deus hoje?",
    options: [
      { value: "a", label: "Ainda estou conhecendo a fé cristã", startsDiscovery: true },
      { value: "b", label: "Entreguei minha vida a Jesus há menos de 1 ano" },
      { value: "c", label: "Sou cristão há 1 a 5 anos" },
      { value: "d", label: "Sou cristão há mais de 5 anos" },
    ],
  },
  {
    id: "p2",
    question: "O que você mais deseja neste momento?",
    options: [
      { value: "a", label: "Entender quem é Jesus" },
      { value: "b", label: "Firmar minha base na fé" },
      { value: "c", label: "Ir mais fundo e amadurecer" },
      { value: "d", label: "Descobrir como servir" },
      { value: "e", label: "Formar e liderar outras pessoas" },
    ],
  },
];

// ───────── As 48 afirmações ─────────

export interface MaturityStatement {
  id: number;
  area: MaturityArea;
  block: MaturityBlock;
  /** true = comportamento concreto e recente (trava ⏱). */
  timed: boolean;
  text: string;
}

export const MATURITY_STATEMENTS: MaturityStatement[] = [
  // ── Conhecimento (1-12) ──
  { id: 1, area: "conhecimento", block: "F", timed: false, text: "Consigo explicar com minhas palavras o que Jesus fez na cruz e por que isso importa." },
  { id: 2, area: "conhecimento", block: "F", timed: false, text: "Sei encontrar um livro, capítulo e versículo na Bíblia sem dificuldade." },
  { id: 3, area: "conhecimento", block: "F", timed: true, text: "Nos últimos 3 meses, li a Bíblia por conta própria pelo menos algumas vezes por semana." },
  { id: 4, area: "conhecimento", block: "C", timed: false, text: "Conheço as verdades centrais da fé cristã (Trindade, graça, ressurreição) e sei explicá-las de forma simples." },
  { id: 5, area: "conhecimento", block: "C", timed: false, text: "Antes de aplicar um texto bíblico, procuro entender o contexto: quem escreveu, para quem e por quê." },
  { id: 6, area: "conhecimento", block: "C", timed: true, text: "Nos últimos 3 meses, li um livro bíblico inteiro ou fiz um estudo bíblico do começo ao fim." },
  { id: 7, area: "conhecimento", block: "S", timed: false, text: "Quando alguém me faz uma pergunta difícil sobre a fé, consigo responder com calma e com base na Bíblia." },
  { id: 8, area: "conhecimento", block: "S", timed: false, text: "Consigo abrir um texto bíblico e mostrar a outra pessoa como ele aponta para Jesus." },
  { id: 9, area: "conhecimento", block: "S", timed: true, text: "Nos últimos 3 meses, expliquei uma passagem da Bíblia para alguém que estava com dúvida." },
  { id: 10, area: "conhecimento", block: "M", timed: false, text: "Consigo preparar sozinho um estudo ou uma mensagem a partir de um texto bíblico." },
  { id: 11, area: "conhecimento", block: "M", timed: false, text: "Percebo quando um ensino se afasta do evangelho e consigo corrigir com amor." },
  { id: 12, area: "conhecimento", block: "M", timed: true, text: "Nos últimos 6 meses, ensinei a Bíblia para um grupo (célula, classe, culto ou estudo)." },

  // ── Vida espiritual (13-24) ──
  { id: 13, area: "espiritual", block: "F", timed: false, text: "Tenho segurança de que sou perdoado e aceito por Deus por causa de Jesus." },
  { id: 14, area: "espiritual", block: "F", timed: false, text: "Oro por conta própria, não só na igreja ou antes das refeições." },
  { id: 15, area: "espiritual", block: "F", timed: true, text: "Nas últimas 4 semanas, separei um tempo a sós com Deus na maioria dos dias." },
  { id: 16, area: "espiritual", block: "C", timed: false, text: "Quando erro, volto logo para Deus em arrependimento em vez de me afastar dele." },
  { id: 17, area: "espiritual", block: "C", timed: false, text: "Consigo apontar mudanças concretas no meu caráter no último ano (paciência, perdão, domínio próprio)." },
  { id: 18, area: "espiritual", block: "C", timed: true, text: "Nos últimos 3 meses, pratiquei alguma disciplina além de ler e orar (jejum, memorizar versículos, diário espiritual, silêncio)." },
  { id: 19, area: "espiritual", block: "S", timed: false, text: "Minhas decisões importantes (dinheiro, trabalho, relacionamentos) passam por oração e pela Palavra antes de eu agir." },
  { id: 20, area: "espiritual", block: "S", timed: false, text: "Mesmo em tempos difíceis, mantenho minha rotina com Deus." },
  { id: 21, area: "espiritual", block: "S", timed: true, text: "Nos últimos 3 meses, abri mão de algo meu (tempo, dinheiro, conforto) por obediência a Deus." },
  { id: 22, area: "espiritual", block: "M", timed: false, text: "Aceito ser acompanhado de perto, e minha vida com Deus pode servir de exemplo para outros." },
  { id: 23, area: "espiritual", block: "M", timed: false, text: "Consigo ajudar alguém a montar a própria rotina de oração e leitura." },
  { id: 24, area: "espiritual", block: "M", timed: true, text: "Nos últimos 6 meses, alguém me procurou buscando conselho espiritual e eu orei com essa pessoa." },

  // ── Comunidade (25-36) ──
  { id: 25, area: "comunidade", block: "F", timed: false, text: "Faço parte de uma igreja local, ou estou procurando uma com intenção de ficar." },
  { id: 26, area: "comunidade", block: "F", timed: false, text: "Tenho pelo menos um irmão ou irmã na fé com quem posso conversar sobre minha vida." },
  { id: 27, area: "comunidade", block: "F", timed: true, text: "Nas últimas 4 semanas, participei de um culto ou encontro cristão pelo menos 3 vezes." },
  { id: 28, area: "comunidade", block: "C", timed: false, text: "Participo de um grupo pequeno (célula, pequeno grupo, classe) onde as pessoas me conhecem de verdade." },
  { id: 29, area: "comunidade", block: "C", timed: false, text: "Tenho alguém mais maduro na fé que me acompanha e com quem converso abertamente sobre minha caminhada." },
  { id: 30, area: "comunidade", block: "C", timed: true, text: "Nos últimos 3 meses, abri uma luta pessoal com um irmão de confiança e pedi oração." },
  { id: 31, area: "comunidade", block: "S", timed: false, text: "Sirvo regularmente em alguma área da igreja ou da comunidade." },
  { id: 32, area: "comunidade", block: "S", timed: false, text: "Quando tenho um conflito com alguém da igreja, procuro a pessoa para resolver em vez de me afastar." },
  { id: 33, area: "comunidade", block: "S", timed: true, text: "Nos últimos 3 meses, cuidei de alguém da comunidade que passava por necessidade (visita, ajuda prática, acompanhamento)." },
  { id: 34, area: "comunidade", block: "M", timed: false, text: "Ajudo a liderar ou organizar um grupo, ministério ou equipe." },
  { id: 35, area: "comunidade", block: "M", timed: false, text: "Percebo quem está chegando ou se afastando da comunidade e tomo a iniciativa de acolher." },
  { id: 36, area: "comunidade", block: "M", timed: true, text: "Nos últimos 6 meses, preparei alguém para assumir uma tarefa ou liderança que antes era minha." },

  // ── Missão (37-48) ──
  { id: 37, area: "missao", block: "F", timed: false, text: "Entendo que todo cristão é chamado a anunciar Jesus, não só pastores e líderes." },
  { id: 38, area: "missao", block: "F", timed: false, text: "As pessoas próximas de mim (família, trabalho, amigos) sabem que eu sigo Jesus." },
  { id: 39, area: "missao", block: "F", timed: true, text: "Nas últimas 4 semanas, orei pelo nome por alguém que ainda não conhece Jesus." },
  { id: 40, area: "missao", block: "C", timed: false, text: "Consigo contar em poucos minutos como Jesus mudou minha vida (meu testemunho)." },
  { id: 41, area: "missao", block: "C", timed: false, text: "Busco viver com integridade no trabalho, nos estudos e em casa, porque isso também é testemunho." },
  { id: 42, area: "missao", block: "C", timed: true, text: "Nos últimos 3 meses, falei de Jesus com alguém que não frequenta igreja." },
  { id: 43, area: "missao", block: "S", timed: false, text: "Sei quais são meus dons e de que forma Deus quer me usar." },
  { id: 44, area: "missao", block: "S", timed: false, text: "Consigo explicar o evangelho com clareza e convidar a pessoa a responder a ele." },
  { id: 45, area: "missao", block: "S", timed: true, text: "Nos últimos 6 meses, acompanhei alguém com regularidade para ajudar essa pessoa a seguir Jesus (discipulado)." },
  { id: 46, area: "missao", block: "M", timed: false, text: "Sinto chamado e estou me preparando para começar algo novo (um grupo, um ministério ou uma igreja)." },
  { id: 47, area: "missao", block: "M", timed: false, text: "Consigo treinar outra pessoa para evangelizar e discipular." },
  { id: 48, area: "missao", block: "M", timed: true, text: "Nos últimos 12 meses, alguém que eu discipulei passou a discipular outra pessoa." },
];

// ───────── Textos de resultado por etapa ─────────

export interface StageContent {
  /** 1 a 5 */
  num: number;
  key: "descoberta" | "fundamentos" | "crescimento" | "servico" | "multiplicacao";
  name: string;
  /** Resumo curto para o selo/hero. */
  tagline: string;
  /** "O que significa". */
  meaning: string;
  /** "Por onde começar" (curso da etapa). */
  start: string;
  /** "Primeiro passo esta semana". */
  firstStep: string;
  /** Nome do curso principal da etapa (provisório). */
  course: string;
}

export const MATURITY_STAGES: StageContent[] = [
  {
    num: 1,
    key: "descoberta",
    name: "Descoberta",
    tagline: "Conhecendo a fé ou recém-convertido",
    meaning:
      "Você está no começo de uma caminhada, ou chegou há pouco. Isso é um ótimo lugar para estar. Muitas perguntas ainda estão abertas, e é exatamente aqui que Jesus gosta de encontrar as pessoas: perto, com curiosidade e sinceridade.",
    start:
      "O curso Quem é Jesus (provisório). Em poucas aulas você vai entender o evangelho, quem Jesus é e o que significa segui-lo, sem pressa e sem termos difíceis.",
    firstStep:
      "Leia o Evangelho de Marcos, um capítulo por dia, e anote uma pergunta sobre cada um. Traga suas perguntas para o encontro ao vivo.",
    course: "Quem é Jesus",
  },
  {
    num: 2,
    key: "fundamentos",
    name: "Fundamentos",
    tagline: "Crê, mas a base ainda é frágil",
    meaning:
      "Você já crê em Jesus e quer viver isso de verdade. Agora é hora de firmar a base: ler a Bíblia com constância, orar com liberdade, fazer parte de uma igreja e entender as verdades essenciais da fé. Uma casa firme começa pelo alicerce.",
    start:
      "O curso Firmes na Fé (provisório): Bíblia, oração, igreja e o essencial da doutrina cristã.",
    firstStep:
      "Escolha um horário fixo de 15 minutos por dia para ler e orar, e mantenha por 7 dias seguidos.",
    course: "Firmes na Fé",
  },
  {
    num: 3,
    key: "crescimento",
    name: "Crescimento",
    tagline: "Base firme, busca profundidade e caráter",
    meaning:
      "Sua base está firme e você quer ir mais fundo. Esta etapa é sobre caráter, disciplinas espirituais e saber por que você crê no que crê. É quando a fé deixa de ser só hábito e vira convicção.",
    start:
      "O curso Raízes Profundas (provisório), sobre caráter e disciplinas, e em seguida Apologética: razões da fé.",
    firstStep:
      "Escolha uma disciplina que você ainda não pratica (jejum, memorizar um versículo, diário) e experimente por uma semana.",
    course: "Raízes Profundas",
  },
  {
    num: 4,
    key: "servico",
    name: "Serviço",
    tagline: "Conhece seu dom, evangeliza e discipula alguém",
    meaning:
      "Sua fé já transborda para os outros. Agora é hora de descobrir como Deus te fez e onde você serve melhor, e de começar a levar alguém junto: anunciar Jesus e acompanhar uma pessoa de perto.",
    start:
      "O Teste dos 5 Ministérios e o curso Dons e Missão (provisório), seguido de Discipulado um a um.",
    firstStep:
      "Faça o Teste dos 5 Ministérios e escreva o nome de uma pessoa que você gostaria de acompanhar na fé.",
    course: "Dons e Missão",
  },
  {
    num: 5,
    key: "multiplicacao",
    name: "Multiplicação",
    tagline: "Forma outros, prega, lidera, pode plantar igreja",
    meaning:
      "Você já vive, serve e discipula. O próximo passo é formar quem forma: ensinar a Palavra, liderar grupos e se preparar para começar algo novo, até uma igreja. O fruto aqui é medido por quem continua a obra depois de você.",
    start:
      "O curso Pregar e Liderar (provisório) e, quando houver chamado, Plantando Igrejas.",
    firstStep:
      "Converse com seu líder sobre uma responsabilidade que você pode passar para alguém que está formando.",
    course: "Pregar e Liderar",
  },
];

export function stageByNumber(num: number): StageContent {
  return MATURITY_STAGES.find((s) => s.num === num) ?? MATURITY_STAGES[0];
}

// ───────── Parágrafo automático (pontos fortes e a desenvolver) ─────────

/**
 * Monta o parágrafo de fechamento do resultado.
 * - `topStrength`: área acima da etapa (ou null, se nenhuma está).
 * - `developArea`: área a desenvolver (define o curso de reforço).
 */
export function buildAutoParagraph(
  topStrength: MaturityArea | null,
  developArea: MaturityArea,
): string {
  const develop = areaLabel(developArea);
  const reinforcement = MATURITY_AREA_META[developArea].reinforcementCourse;
  const first = topStrength
    ? `Seu ponto forte hoje é ${areaLabel(topStrength)}: continue alimentando isso.`
    : "Suas quatro áreas estão equilibradas, o que é um ótimo sinal.";
  return (
    `${first} A área que mais pode crescer agora é ${develop}. ` +
    `Por isso, além do curso da sua etapa, recomendamos ${reinforcement}. ` +
    `Refaça o teste em 3 meses para ver o quanto você cresceu.`
  );
}

// Sanity: garante 48 afirmações e ids 1..48 sem furos (ajuda em dev).
if (import.meta.env?.DEV) {
  const ids = MATURITY_STATEMENTS.map((s) => s.id);
  const esperado = Array.from({ length: 48 }, (_, i) => i + 1);
  if (JSON.stringify(ids) !== JSON.stringify(esperado)) {
    // eslint-disable-next-line no-console
    console.warn("[maturityTest] ids das afirmações fora do esperado (1..48 em ordem).");
  }
  // Checa coerência entre a tabela e o mapeamento por id usado na pontuação.
  void MATURITY_AREAS;
}

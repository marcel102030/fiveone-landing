// Fonte única das ofertas de mentoria e igrejas: valores, textos e regras.
// Usada pelo site (cartões e pedido) e pelo e-mail enviado em /api/service-request.

export type OfferId = "mentoria" | "palestra" | "treinamento" | "imersao";
export type OfferFormat = "online" | "presencial";

export type Offer = {
  id: OfferId;
  title: string;
  badge: string;
  duration: string;
  /** null = valor a combinar */
  price: string | null;
  points: string[];
  path: string;
  cta: string;
  onlineHint: string;
  goalLabel: string;
  goalPlaceholder: string;
  replyDays: number;
  /** Página da Hotmart com a agenda e o pagamento; vale só para o formato online. */
  bookingUrl?: string;
};

export const OFFERS: Offer[] = [
  {
    id: "mentoria",
    title: "Mentoria Individual",
    badge: "Individual",
    duration: "60 a 90 min, 1 pessoa",
    price: "R$ 149,90",
    points: [
      "Diagnóstico do dom (teste e conversa guiada)",
      "Fundamentação bíblica aplicada ao perfil",
      "Plano prático de 30 dias",
    ],
    path: "/solucoes/mentoria-individual",
    cta: "Agendar mentoria",
    onlineHint: "Por chamada de vídeo",
    goalLabel: "O que você espera da mentoria?",
    goalPlaceholder: "Conte um pouco sobre seus objetivos ou dúvidas.",
    replyDays: 2,
    bookingUrl: "https://go.hotmart.com/I109332674T?dp=1",
  },
  {
    id: "palestra",
    title: "Palestra Introdutória",
    badge: "Igreja toda",
    duration: "1 a 2 h, comunidade",
    price: "R$ 590",
    points: [
      "Efésios 4:11-16 e o propósito dos dons",
      "Sinais de cada dom no dia a dia",
      "Primeiros passos de aplicação",
    ],
    path: "/solucoes/palestra-introdutoria",
    cta: "Levar para minha igreja",
    onlineHint: "Transmitida para a igreja",
    goalLabel: "O que a igreja espera da palestra?",
    goalPlaceholder: "Conte sobre o momento da igreja.",
    replyDays: 3,
  },
  {
    id: "treinamento",
    title: "Treinamento para Liderança",
    badge: "Presbíteros e líderes",
    duration: "5 encontros de 2 a 3 horas",
    price: "R$ 1.490",
    points: [
      "Fundamentos bíblicos (Efésios 4 e textos-chave)",
      "Diagnóstico da equipe por dons",
      "Mapa de funções e primeiros 90 dias",
      "Pensado para uma semana, ou no ritmo melhor para a liderança",
    ],
    path: "/solucoes/treinamento-lideranca",
    cta: "Agendar treinamento",
    onlineHint: "5 encontros por vídeo",
    goalLabel: "Quais áreas precisam de alinhamento?",
    goalPlaceholder: "Ministérios, departamentos ou desafios.",
    replyDays: 3,
  },
  {
    id: "imersao",
    title: "Imersão Ministerial",
    badge: "Acompanhamento",
    duration: "1 semana a 3 meses, igreja inteira",
    price: null,
    points: [
      "Aplicação do Teste Five One (membros e líderes)",
      "Módulos por dom: apóstolo, profeta, evangelista, pastor e mestre",
      "Reuniões de alinhamento e metas mensais",
    ],
    path: "/solucoes/imersao-ministerial",
    cta: "Pedir proposta",
    onlineHint: "Encontros por vídeo",
    goalLabel: "O que a igreja quer alcançar com a imersão?",
    goalPlaceholder: "Conte o cenário atual e as metas.",
    replyDays: 3,
  },
];

export const TRAINING_RHYTHMS = [
  "5 encontros em uma semana",
  "Mais horas em menos dias",
  "Outro ritmo, a combinar",
];

export function findOffer(id: string): Offer | undefined {
  return OFFERS.find((o) => o.id === id);
}

/** Link da agenda, quando a pessoa já pode marcar e pagar sozinha. */
export function bookingUrlFor(offer: Offer, format: OfferFormat): string | null {
  return format === "online" ? offer.bookingUrl ?? null : null;
}

export function formatLabel(format: OfferFormat) {
  return format === "presencial" ? "Presencial" : "Online";
}

/** Linhas do resumo: iguais na página, na confirmação e no e-mail. */
export function offerSummary(offer: Offer, format: OfferFormat): [string, string][] {
  const rows: [string, string][] = [
    ["Serviço", offer.title],
    ["Formato", formatLabel(format)],
  ];
  if (offer.id === "treinamento") rows.push(["Encontros", "5, de 2 a 3 horas"]);
  rows.push(["Valor", offer.price ?? "A combinar"]);
  rows.push(["Viagem", format === "presencial" ? "À parte, conforme o lugar" : "Não há"]);
  return rows;
}

export function costNote(offer: Offer, format: OfferFormat): string {
  if (format === "online") {
    return offer.price
      ? "Este é o valor total. No online não há custo de viagem."
      : "O valor é combinado com a sua igreja, conforme a duração e o número de encontros. Ele vai por escrito na proposta.";
  }
  const base = offer.price
    ? "O valor do serviço é o mesmo do online."
    : "O valor da imersão é combinado com a sua igreja e vai por escrito na proposta.";
  const payer = offer.id === "mentoria" ? "você paga" : "a igreja paga";
  return `${base} No presencial, ${payer} também o custo da viagem: transporte, hospedagem e alimentação. Ele depende do lugar, e você fica sabendo quanto é antes de fechar.`;
}

export function nextSteps(offer: Offer, format: OfferFormat, city?: string | null): string[] {
  const inPerson = format === "presencial";
  if (bookingUrlFor(offer, format)) {
    return [
      "Escolha o dia e o horário na página da Hotmart e pague no cartão. O horário só fica reservado depois do pagamento.",
      "Depois da compra, entramos em contato com o link da chamada de vídeo.",
      "Faça o Teste dos 5 Ministérios antes da conversa, se ainda não fez.",
    ];
  }
  const destination = city?.trim() ? ` até ${city.trim()}` : "";
  if (!offer.price) {
    return [
      "Conversamos com você para entender a igreja e a duração ideal.",
      inPerson
        ? `Enviamos a proposta com o valor da imersão e, separado, o custo da viagem${destination}.`
        : "Enviamos a proposta com o valor e o cronograma.",
      "A imersão só é confirmada depois que a igreja aceitar a proposta.",
    ];
  }
  const what =
    offer.id === "mentoria" ? "o dia e o horário" : offer.id === "treinamento" ? "as datas dos 5 encontros" : "a data";
  return [
    `Confirmamos com você ${what}${inPerson ? ` e informamos o custo da viagem${destination}` : ""}.`,
    inPerson
      ? `Você recebe as instruções para pagar ${offer.price}. A viagem é paga à parte.`
      : `Você recebe o link para pagar ${offer.price}.`,
    "A reserva vale depois do pagamento.",
  ];
}

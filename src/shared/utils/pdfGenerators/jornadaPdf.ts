import jsPDF from "jspdf";
import { FRAUNCES_DISPLAY, FRAUNCES_ITALIC } from "./frauncesFont";
import { JORNADA_AREA_CONTENT, levelBlurb } from "./jornadaContent";
import {
  MATURITY_AREAS,
  type MaturityArea,
  type MaturityResult,
} from "../../maturity/scoring";
import {
  MATURITY_STAGES,
  MATURITY_AREA_META,
  stageByNumber,
  buildAutoParagraph,
  areaLabel,
} from "../../../features/institucional/data/maturityTest";

const SERIF = "Fraunces";

// ── Paleta (RGB) ──────────────────────────────────────────────────────────────
type RGB = [number, number, number];
const C = {
  navy: [13, 27, 42] as RGB,
  panel: [18, 41, 61] as RGB,
  panelSoft: [16, 32, 49] as RGB,
  mint: [100, 255, 218] as RGB,
  gold: [216, 180, 90] as RGB,
  text: [207, 216, 220] as RGB,
  muted: [154, 176, 188] as RGB,
  label: [127, 152, 166] as RGB,
  white: [244, 248, 251] as RGB,
  line: [42, 60, 78] as RGB,
  track: [28, 46, 64] as RGB,
};

const PAGE = { w: 210, h: 297 };
const M = 18;
const CW = PAGE.w - 2 * M;

// blocos (degraus) e as etapas que eles destravam
const BLOCKS: { key: string; label: string }[] = [
  { key: "F", label: "Fundamentos" },
  { key: "C", label: "Crescimento" },
  { key: "S", label: "Serviço" },
  { key: "M", label: "Multiplicação" },
];

// ── Helpers ─────────────────────────────────────────────────────────────────
const tc = (d: jsPDF, c: RGB) => d.setTextColor(c[0], c[1], c[2]);
const fc = (d: jsPDF, c: RGB) => d.setFillColor(c[0], c[1], c[2]);
const dc = (d: jsPDF, c: RGB) => d.setDrawColor(c[0], c[1], c[2]);

function bg(d: jsPDF) {
  fc(d, C.navy);
  d.rect(0, 0, PAGE.w, PAGE.h, "F");
}
function addPage(d: jsPDF) {
  d.addPage();
  bg(d);
}
function eyebrow(d: jsPDF, text: string, x: number, y: number, color: RGB = C.mint) {
  d.setFont("helvetica", "bold");
  d.setFontSize(7.6);
  tc(d, color);
  d.text(text.toUpperCase(), x, y, { charSpace: 0.7 });
}
function heading(d: jsPDF, text: string, x: number, y: number, size: number, color: RGB = C.white) {
  d.setFont(SERIF, "normal");
  d.setFontSize(size);
  tc(d, color);
  d.text(text, x, y);
}
function para(
  d: jsPDF,
  text: string,
  x: number,
  y: number,
  w: number,
  size: number,
  color: RGB,
  lh = 1.5,
  font: [string, string] = ["helvetica", "normal"],
): number {
  d.setFont(font[0], font[1]);
  d.setFontSize(size);
  tc(d, color);
  const lines = d.splitTextToSize(text, w) as string[];
  const step = size * 0.352778 * lh;
  lines.forEach((ln, i) => d.text(ln, x, y + i * step));
  return y + lines.length * step;
}
function footer(d: jsPDF, pageStr: string) {
  const y = 283;
  dc(d, C.line);
  d.setLineWidth(0.2);
  d.line(M, y, PAGE.w - M, y);
  d.setFont("helvetica", "normal");
  d.setFontSize(7.5);
  tc(d, C.label);
  d.text("Jornada Cristã · Teste de Maturidade", M, y + 5);
  d.text(pageStr, PAGE.w - M, y + 5, { align: "right" });
}

// traça um polígono (coordenadas absolutas) via jsPDF.lines
function polyPath(d: jsPDF, pts: [number, number][], style: string, close = true) {
  const rel: [number, number][] = [];
  for (let i = 1; i < pts.length; i++) {
    rel.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
  }
  d.lines(rel, pts[0][0], pts[0][1], [1, 1], style, close);
}

// gráfico radar das 4 áreas (0-100), com rótulo nível/nota em cada ponta
function areaRadar(
  d: jsPDF,
  cx: number,
  cy: number,
  R: number,
  r: MaturityResult,
) {
  const n = MATURITY_AREAS.length; // 4
  // ângulos: topo, direita, baixo, esquerda
  const ang = (i: number) => (-90 + i * (360 / n)) * (Math.PI / 180);
  const vertex = (i: number, radius: number): [number, number] => [
    cx + Math.cos(ang(i)) * radius,
    cy + Math.sin(ang(i)) * radius,
  ];

  // grade concêntrica
  dc(d, C.line);
  d.setLineWidth(0.25);
  for (const ring of [0.34, 0.67, 1]) {
    const pts = MATURITY_AREAS.map((_, i) => vertex(i, R * ring));
    polyPath(d, pts, "S");
  }
  // raios
  for (let i = 0; i < n; i++) {
    const [vx, vy] = vertex(i, R);
    d.line(cx, cy, vx, vy);
  }

  // polígono dos dados
  const dpts = MATURITY_AREAS.map((area, i) => {
    const v = Math.max(0, Math.min(100, r.areaScores[area])) / 100;
    return vertex(i, R * Math.max(v, 0.04));
  });

  // preenchimento translúcido
  d.saveGraphicsState();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  d.setGState(new (d as any).GState({ opacity: 0.18 }));
  fc(d, C.mint);
  polyPath(d, dpts, "F");
  d.restoreGraphicsState();

  // contorno + vértices
  dc(d, C.mint);
  d.setLineWidth(0.7);
  polyPath(d, dpts, "S");
  for (const [vx, vy] of dpts) {
    fc(d, C.mint);
    d.circle(vx, vy, 1.5, "F");
    fc(d, C.navy);
    d.circle(vx, vy, 0.7, "F");
  }

  // rótulos nas pontas
  MATURITY_AREAS.forEach((area, i) => {
    const level = r.areaLevels[area];
    const score = r.areaScores[area];
    const isStrength = r.topStrength === area;
    const isDevelop = r.developArea === area && r.topStrength !== null;
    const nameColor = isStrength ? C.mint : isDevelop ? C.gold : C.white;
    const [vx, vy] = vertex(i, R);
    let tx = vx;
    let ty = vy;
    let align: "left" | "center" | "right" = "center";
    if (i === 0) { ty = vy - 11; align = "center"; }           // topo
    else if (i === 1) { tx = vx + 5; ty = vy - 1.5; align = "left"; }  // direita
    else if (i === 2) { ty = vy + 8; align = "center"; }       // baixo
    else { tx = vx - 5; ty = vy - 1.5; align = "right"; }      // esquerda

    d.setFont("helvetica", "bold");
    d.setFontSize(8.6);
    tc(d, nameColor);
    d.text(areaLabel(area), tx, ty, { align });
    d.setFont("helvetica", "normal");
    d.setFontSize(7.4);
    tc(d, C.muted);
    d.text(`nível ${level} · ${score}/100`, tx, ty + 4.2, { align });
  });
}

// escada de 5 etapas
function stageLadder(d: jsPDF, x: number, y: number, w: number, current: number) {
  const gap = 2.5;
  const segW = (w - gap * 4) / 5;
  for (let i = 0; i < 5; i++) {
    const sx = x + i * (segW + gap);
    fc(d, i + 1 <= current ? C.mint : C.track);
    d.roundedRect(sx, y, segW, 2.2, 1, 1, "F");
    d.setFont("helvetica", i + 1 === current ? "bold" : "normal");
    d.setFontSize(6.2);
    tc(d, i + 1 === current ? C.mint : i + 1 <= current ? C.muted : C.label);
    d.text(MATURITY_STAGES[i].name, sx + segW / 2, y + 6, { align: "center", charSpace: 0 });
  }
}

// ── Páginas ───────────────────────────────────────────────────────────────────

function renderCover(d: jsPDF, name: string, dateStr: string, r: MaturityResult) {
  bg(d);
  const stage = stageByNumber(r.stage);

  eyebrow(d, "Jornada Cristã", M, 34);
  heading(d, "Teste de Maturidade", M, 50, 30);

  d.setFont("helvetica", "normal");
  d.setFontSize(10);
  tc(d, C.muted);
  d.text(`${name}  ·  ${dateStr}`, M, 60);

  // bloco da etapa
  const by = 92;
  fc(d, C.panel);
  d.roundedRect(M, by, CW, 96, 4, 4, "F");
  dc(d, C.mint);
  d.setLineWidth(0.4);
  d.roundedRect(M, by, CW, 96, 4, 4, "S");

  eyebrow(d, "Sua etapa hoje", M + 12, by + 18);
  heading(d, `${stage.num}. ${stage.name}`, M + 12, by + 36, 26);
  d.setFont(SERIF, "italic");
  d.setFontSize(11);
  tc(d, C.mint);
  d.text(stage.tagline, M + 12, by + 46);

  para(d, stage.meaning, M + 12, by + 60, CW - 24, 10, C.text, 1.45);

  stageLadder(d, M + 12, by + 108 - 20, CW - 24, r.stage);

  // índice "neste relatório"
  eyebrow(d, "Neste relatório", M, 212);
  const items = [
    "Suas 4 áreas, com o nível e a nota de cada uma",
    "Os 5 níveis de cada área — e onde você está hoje",
    "Seu próximo passo para esta semana",
    "Como acompanhar o seu crescimento ao longo do tempo",
  ];
  let iy = 222;
  for (const it of items) {
    fc(d, C.mint);
    d.circle(M + 1.5, iy - 1.3, 1, "F");
    d.setFont("helvetica", "normal");
    d.setFontSize(9.5);
    tc(d, C.text);
    d.text(it, M + 7, iy);
    iy += 9.5;
  }

  footer(d, "1");
}

function renderResultado(d: jsPDF, r: MaturityResult) {
  addPage(d);
  let y = 34;
  eyebrow(d, "Suas 4 áreas", M, y);
  y += 10;
  heading(d, "Onde você está em cada área", M, y, 19);
  y += 10;
  y = para(
    d,
    "A nota (0 a 100) mostra sua força em cada área; o nível (1 a 5) é o degrau que você já firmou. O radar mostra o seu equilíbrio entre as quatro áreas — quanto mais cheio e simétrico, mais equilibrada a sua caminhada.",
    M,
    y,
    CW,
    9.5,
    C.muted,
    1.45,
  );
  y += 6;

  // radar das 4 áreas (nível/nota em cada ponta)
  const radarR = 29;
  const radarCy = y + 13 + radarR;
  areaRadar(d, PAGE.w / 2, radarCy, radarR, r);
  // legenda ponto forte / a desenvolver
  y = radarCy + radarR + 15;
  if (r.topStrength) {
    fc(d, C.mint);
    d.circle(M + 1.5, y - 1.3, 1.4, "F");
    d.setFont("helvetica", "bold");
    d.setFontSize(8);
    tc(d, C.mint);
    d.text("PONTO FORTE", M + 6, y, { charSpace: 0.4 });
  }
  fc(d, C.gold);
  d.circle(M + 62, y - 1.3, 1.4, "F");
  d.setFont("helvetica", "bold");
  d.setFontSize(8);
  tc(d, C.gold);
  d.text("A DESENVOLVER", M + 66.5, y, { charSpace: 0.4 });
  y += 10;
  fc(d, C.panelSoft);
  const auto = buildAutoParagraph(r.topStrength, r.developArea);
  const autoLines = d.splitTextToSize(auto, CW - 20) as string[];
  const boxH = 16 + autoLines.length * 5.2;
  d.roundedRect(M, y, CW, boxH, 3, 3, "F");
  eyebrow(d, "Onde focar agora", M + 10, y + 11);
  para(d, auto, M + 10, y + 20, CW - 20, 10, C.text, 1.45);
  y += boxH + 14;

  // as 5 etapas da jornada (etapa atual destacada)
  eyebrow(d, "As 5 etapas da jornada", M, y);
  y += 6;
  y = para(
    d,
    "A etapa de hoje está destacada. Cada etapa se abre conforme você firma os degraus nas quatro áreas.",
    M,
    y,
    CW,
    9,
    C.muted,
    1.4,
  );
  y += 7;
  for (let s = 1; s <= 5; s++) {
    const st = MATURITY_STAGES[s - 1];
    const isCur = s === r.stage;
    const reached = s <= r.stage;
    const rowH = 12.5;
    if (isCur) {
      fc(d, C.panel);
      d.roundedRect(M - 3, y - 5, CW + 6, rowH, 2.5, 2.5, "F");
    }
    const cx = M + 4;
    const cy = y - 0.5;
    fc(d, isCur ? C.mint : C.track);
    d.circle(cx, cy, 4, "F");
    if (reached && !isCur) {
      dc(d, C.mint);
      d.setLineWidth(0.3);
      d.circle(cx, cy, 4, "S");
    }
    d.setFont("helvetica", "bold");
    d.setFontSize(8.5);
    tc(d, isCur ? C.navy : reached ? C.mint : C.label);
    d.text(String(s), cx, cy + 1.4, { align: "center" });
    d.setFont("helvetica", "bold");
    d.setFontSize(9.8);
    tc(d, isCur ? C.white : reached ? C.text : C.muted);
    d.text(st.name, M + 12, y);
    d.setFont("helvetica", "normal");
    d.setFontSize(8.5);
    tc(d, isCur ? C.mint : C.label);
    d.text(st.tagline, PAGE.w - M, y, { align: "right" });
    y += rowH;
  }

  footer(d, "2");
}

function renderArea(d: jsPDF, area: MaturityArea, r: MaturityResult, pageNum: number) {
  addPage(d);
  const level = r.areaLevels[area];
  const score = r.areaScores[area];
  const content = JORNADA_AREA_CONTENT[area];
  const isStrength = r.topStrength === area;
  const isDevelop = r.developArea === area && r.topStrength !== null;

  let y = 34;
  eyebrow(d, "Área", M, y);
  y += 10;
  heading(d, areaLabel(area), M, y, 24);
  if (isStrength || isDevelop) {
    d.setFont("helvetica", "bold");
    d.setFontSize(7.5);
    tc(d, isStrength ? C.mint : C.gold);
    d.text(isStrength ? "PONTO FORTE" : "A DESENVOLVER", PAGE.w - M, y - 2, {
      align: "right",
      charSpace: 0.5,
    });
  }
  y += 8;
  d.setFont("helvetica", "normal");
  d.setFontSize(10);
  tc(d, C.muted);
  y = para(d, `Esta área mede ${content.measures}`, M, y, CW, 10, C.muted, 1.45);
  y += 8;

  // nível + nota
  fc(d, C.panel);
  d.roundedRect(M, y, CW, 30, 3, 3, "F");
  d.setFont(SERIF, "normal");
  d.setFontSize(30);
  tc(d, C.mint);
  d.text(String(level), M + 14, y + 21);
  d.setFont("helvetica", "normal");
  d.setFontSize(8);
  tc(d, C.label);
  d.text("NÍVEL (1-5)", M + 14, y + 26, { charSpace: 0.5 });

  d.setFont(SERIF, "normal");
  d.setFontSize(26);
  tc(d, C.white);
  d.text(`${score}`, M + 54, y + 21);
  d.setFont("helvetica", "normal");
  d.setFontSize(8);
  tc(d, C.label);
  d.text("NOTA (0-100)", M + 54, y + 26, { charSpace: 0.5 });

  para(d, levelBlurb(area, level), M + 92, y + 11, CW - 92 - 12, 9.5, C.text, 1.4);
  y += 40;

  // degraus F/C/S/M
  eyebrow(d, "Seus degraus nesta área", M, y);
  y += 8;
  const blocksPassed = level - 1; // nº de blocos aprovados
  const colW = (CW - 9) / 4;
  BLOCKS.forEach((b, i) => {
    const bx = M + i * (colW + 3);
    const passed = i < blocksPassed;
    fc(d, passed ? C.panel : C.panelSoft);
    d.roundedRect(bx, y, colW, 22, 3, 3, "F");
    if (passed) {
      dc(d, C.mint);
      d.setLineWidth(0.3);
      d.roundedRect(bx, y, colW, 22, 3, 3, "S");
    }
    d.setFont("helvetica", "bold");
    d.setFontSize(9);
    tc(d, passed ? C.mint : C.label);
    d.text(b.label, bx + colW / 2, y + 9, { align: "center" });
    d.setFont("helvetica", "normal");
    d.setFontSize(7.5);
    tc(d, passed ? C.muted : C.label);
    d.text(passed ? "firmado" : "a firmar", bx + colW / 2, y + 15, { align: "center" });
  });
  y += 22 + 16;

  // régua dos 5 níveis desta área
  eyebrow(d, "O caminho nesta área", M, y);
  y += 6;
  y = para(
    d,
    "Os cinco níveis desta área, do início ao mais maduro. O seu nível de hoje está destacado.",
    M,
    y,
    CW,
    9,
    C.muted,
    1.4,
  );
  y += 7;
  for (let lv = 1; lv <= 5; lv++) {
    const blurb = content.levels[lv - 1];
    const isCur = lv === level;
    const reached = lv <= level;
    d.setFont("helvetica", isCur ? "bold" : "normal");
    d.setFontSize(9.4);
    const lines = d.splitTextToSize(blurb, CW - 24) as string[];
    const rowH = Math.max(13, 7 + lines.length * 4.7);
    if (isCur) {
      fc(d, C.panel);
      d.roundedRect(M - 3, y - 5.5, CW + 6, rowH, 2.5, 2.5, "F");
    }
    const cx = M + 4;
    const cy = y - 0.6;
    fc(d, isCur ? C.mint : C.track);
    d.circle(cx, cy, 4, "F");
    if (reached && !isCur) {
      dc(d, C.mint);
      d.setLineWidth(0.3);
      d.circle(cx, cy, 4, "S");
    }
    d.setFont("helvetica", "bold");
    d.setFontSize(8.5);
    tc(d, isCur ? C.navy : reached ? C.mint : C.label);
    d.text(String(lv), cx, cy + 1.4, { align: "center" });
    d.setFont("helvetica", isCur ? "bold" : "normal");
    d.setFontSize(9.4);
    tc(d, isCur ? C.white : reached ? C.text : C.muted);
    lines.forEach((ln, i) => d.text(ln, M + 12, y + i * 4.7));
    y += rowH + 2.5;
  }

  footer(d, String(pageNum));
}

function renderComecar(d: jsPDF, name: string, r: MaturityResult, pageNum: number) {
  addPage(d);
  const stage = stageByNumber(r.stage);
  const reinforcement = MATURITY_AREA_META[r.developArea].reinforcementCourse;

  let y = 34;
  eyebrow(d, "Seu próximo passo", M, y);
  y += 10;
  heading(d, "Por onde começar", M, y, 22);
  y += 12;
  y = para(d, stage.start, M, y, CW, 11, C.text, 1.5);
  y += 10;

  // primeiro passo
  fc(d, C.panel);
  const fpLines = d.splitTextToSize(stage.firstStep, CW - 20) as string[];
  const fpH = 16 + fpLines.length * 5.5;
  d.roundedRect(M, y, CW, fpH, 3, 3, "F");
  eyebrow(d, "Primeiro passo esta semana", M + 10, y + 11);
  para(d, stage.firstStep, M + 10, y + 20, CW - 20, 10.5, C.text, 1.45);
  y += fpH + 12;

  // curso de reforço
  fc(d, C.panelSoft);
  d.roundedRect(M, y, CW, 26, 3, 3, "F");
  eyebrow(d, "Curso de reforço da sua área a desenvolver", M + 10, y + 11, C.gold);
  d.setFont(SERIF, "normal");
  d.setFontSize(14);
  tc(d, C.white);
  d.text(reinforcement, M + 10, y + 21);
  y += 26 + 20;

  // para guardar — refaça em 3 meses
  dc(d, C.line);
  d.setLineWidth(0.2);
  d.line(M, y - 8, PAGE.w - M, y - 8);
  eyebrow(d, "Para guardar", M, y);
  y += 10;
  heading(d, "Refaça em 3 meses", M, y, 18);
  y += 9;
  para(
    d,
    `${name}, a caminhada cristã não é uma corrida, é um crescimento. Volte a este teste daqui a 3 a 6 meses: comparando as notas de cada área, você vê de forma concreta o quanto cresceu — mesmo quando a etapa ainda não mudou.`,
    M,
    y,
    CW,
    10.5,
    C.text,
    1.5,
  );

  footer(d, String(pageNum));
}

// ── Util base64 ─────────────────────────────────────────────────────────────
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export interface JornadaPdfResult {
  base64: string;
  filename: string;
}

export async function generateJornadaPdf(
  name: string,
  dateStr: string,
  result: MaturityResult,
  download = true,
): Promise<JornadaPdfResult> {
  const nome = name || "Participante";
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });

  doc.addFileToVFS("Fraunces.ttf", FRAUNCES_DISPLAY);
  doc.addFont("Fraunces.ttf", SERIF, "normal");
  doc.addFileToVFS("Fraunces-Italic.ttf", FRAUNCES_ITALIC);
  doc.addFont("Fraunces-Italic.ttf", SERIF, "italic");

  renderCover(doc, nome, dateStr, result);
  renderResultado(doc, result);
  let page = 3;
  for (const area of MATURITY_AREAS) {
    renderArea(doc, area, result, page);
    page += 1;
  }
  renderComecar(doc, nome, result, page);

  const filename = `Jornada_Crista_${nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")}.pdf`;

  const base64 = arrayBufferToBase64(doc.output("arraybuffer") as ArrayBuffer);
  if (download) doc.save(filename);
  return { base64, filename };
}

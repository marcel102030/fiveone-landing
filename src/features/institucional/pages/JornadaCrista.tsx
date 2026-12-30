import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { focusStore } from "../../../shared/state/focusMode";
import {
  MATURITY_STATEMENTS,
  MATURITY_SCALE,
  MATURITY_STAGES,
  MATURITY_AREA_META,
  PROFILE_QUESTIONS,
  stageByNumber,
  buildAutoParagraph,
  areaLabel,
  type MaturityStatement,
} from "../data/maturityTest";
import {
  computeMaturityResult,
  MATURITY_AREAS,
  type MaturityResult,
  type MaturityAnswer,
  type MaturityArea,
} from "../../../shared/maturity/scoring";

// ───────── util ─────────

/** Embaralhamento Fisher–Yates (as afirmações aparecem misturadas na tela). */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Phase = "intro" | "questions" | "lead" | "result";

const TOTAL_QUESTIONS = PROFILE_QUESTIONS.length + MATURITY_STATEMENTS.length; // 2 + 48 = 50

// ───────── componente ─────────

export default function JornadaCrista() {
  const [phase, setPhase] = useState<Phase>("intro");

  // ordem das 48 afirmações (embaralhada uma vez por sessão)
  const shuffledStatements = useMemo(() => shuffle(MATURITY_STATEMENTS), []);
  // telas de pergunta: 2 de perfil primeiro, depois as 48 afirmações
  const questions = useMemo(
    () => [
      ...PROFILE_QUESTIONS.map((q) => ({ kind: "profile" as const, profile: q })),
      ...shuffledStatements.map((s) => ({ kind: "statement" as const, statement: s })),
    ],
    [shuffledStatements],
  );

  const [index, setIndex] = useState(0);
  const [profileAnswers, setProfileAnswers] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<number, number>>({});

  const [result, setResult] = useState<MaturityResult | null>(null);
  const [leadName, setLeadName] = useState("");
  const [, setResultToken] = useState<string | null>(null);
  const startedAtRef = useRef<string | null>(null);

  // modo foco: esconde navbar/rodapé enquanto o teste está em andamento
  useEffect(() => {
    focusStore.set(phase === "questions" || phase === "lead");
    return () => focusStore.set(false);
  }, [phase]);

  // rola para o topo a cada troca de pergunta
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [index, phase]);

  const current = questions[index];
  const answeredCurrent =
    current?.kind === "profile"
      ? Boolean(profileAnswers[current.profile.id])
      : current
        ? typeof values[current.statement.id] === "number"
        : false;

  const progressPct = Math.round((index / TOTAL_QUESTIONS) * 100);

  function start() {
    startedAtRef.current = new Date().toISOString();
    setPhase("questions");
    setIndex(0);
  }

  function selectProfile(qId: string, optValue: string) {
    setProfileAnswers((p) => ({ ...p, [qId]: optValue }));
    advanceSoon();
  }

  function selectValue(statementId: number, v: number) {
    setValues((p) => ({ ...p, [statementId]: v }));
    advanceSoon();
  }

  // avança após um toque curto (UX rápida, estilo typeform), mas permite voltar
  const advanceTimer = useRef<number | null>(null);
  function advanceSoon() {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => {
      setIndex((i) => {
        if (i >= questions.length - 1) {
          setPhase("lead");
          return i;
        }
        return i + 1;
      });
    }, 220);
  }

  function goBack() {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    setIndex((i) => Math.max(0, i - 1));
  }

  function finish(lead: { name: string; email: string; phone?: string }) {
    const answers: MaturityAnswer[] = MATURITY_STATEMENTS.map((s) => ({
      id: s.id,
      value: values[s.id] ?? 0,
    }));
    const p1 = PROFILE_QUESTIONS[0];
    const chosen = p1.options.find((o) => o.value === profileAnswers[p1.id]);
    const r = computeMaturityResult(answers, { discoveryP1: Boolean(chosen?.startsDiscovery) });
    setResult(r);
    setLeadName(lead.name);
    setPhase("result");
    // persiste e envia o PDF por e-mail (ambos best-effort)
    void saveResult(lead);
    void sendPdfEmail(lead, r);
  }

  async function sendPdfEmail(
    lead: { name: string; email: string; phone?: string },
    r: MaturityResult,
  ) {
    try {
      const { generateJornadaPdf } = await import(
        "../../../shared/utils/pdfGenerators/jornadaPdf"
      );
      const dateStr = new Date().toLocaleDateString("pt-BR");
      const { base64, filename } = await generateJornadaPdf(lead.name, dateStr, r, false);
      const stage = stageByNumber(r.stage);
      await fetch("/api/jornada-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: lead.name,
          email: lead.email,
          phone: lead.phone ?? null,
          stage: r.stage,
          stageName: stage.name,
          stageTagline: stage.tagline,
          areas: MATURITY_AREAS.map((a) => ({
            label: areaLabel(a),
            level: r.areaLevels[a],
            score: r.areaScores[a],
          })),
          developCourse: MATURITY_AREA_META[r.developArea].reinforcementCourse,
          pdf: { filename, base64 },
        }),
      });
    } catch {
      /* best-effort: resultado na tela funciona mesmo se o e-mail falhar */
    }
  }

  async function saveResult(lead: { name: string; email: string; phone?: string }) {
    const startedAt = startedAtRef.current;
    const completionSeconds = startedAt
      ? Math.round((Date.now() - new Date(startedAt).getTime()) / 1000)
      : undefined;
    const deviceType =
      typeof window !== "undefined" && window.innerWidth < 768
        ? "mobile"
        : window.innerWidth < 1024
          ? "tablet"
          : "desktop";
    try {
      const res = await fetch("/api/jornada-store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: lead.name,
          email: lead.email,
          phone: lead.phone ?? null,
          profile: { p1: profileAnswers.p1 ?? null, p2: profileAnswers.p2 ?? null },
          answers: MATURITY_STATEMENTS.map((s) => ({ id: s.id, value: values[s.id] ?? 0 })),
          startedAt,
          completionSeconds,
          deviceType,
          source: "direct",
          instrumentVersion: 1,
        }),
      });
      if (res.ok) {
        const json = (await res.json().catch(() => null)) as { result_token?: string } | null;
        if (json?.result_token) setResultToken(json.result_token);
      }
    } catch {
      /* best-effort: a tela de resultado funciona mesmo se o salvamento falhar */
    }
  }

  return (
    <div className="min-h-screen bg-navy text-slate-light">
      <div ref={topRef} />

      {phase === "intro" && <Intro onStart={start} />}

      {phase === "questions" && current && (
        <QuestionScreen
          index={index}
          total={TOTAL_QUESTIONS}
          progressPct={progressPct}
          item={current}
          profileValue={current.kind === "profile" ? profileAnswers[current.profile.id] : undefined}
          statementValue={current.kind === "statement" ? values[current.statement.id] : undefined}
          onSelectProfile={selectProfile}
          onSelectValue={selectValue}
          onBack={goBack}
          canGoBack={index > 0}
          onNext={answeredCurrent ? advanceSoon : undefined}
        />
      )}

      {phase === "lead" && <LeadForm onSubmit={finish} onBack={() => { setPhase("questions"); setIndex(questions.length - 1); }} />}

      {phase === "result" && result && <ResultScreen result={result} name={leadName} />}
    </div>
  );
}

// ───────── Intro ─────────

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <>
      {/* Hero */}
      <section className="relative flex min-h-[calc(100vh-76px)] flex-col items-center justify-center overflow-hidden px-5 pb-12 pt-28 text-center">
        {/* brilho de fundo sutil */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-24 h-[420px] w-[420px] -translate-x-1/2 rounded-full opacity-60 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(100,255,218,0.12), transparent 70%)" }}
        />

        <div className="relative z-10 flex flex-col items-center">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-mint/30 bg-mint/[0.08] px-4 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-mint">
            Jornada Cristã
          </span>

          <h1 className="text-balance text-4xl font-bold leading-[1.05] text-slate-white sm:text-6xl">
            Teste de{" "}
            <span className="bg-gradient-to-r from-mint to-emerald-300 bg-clip-text text-transparent">
              Maturidade
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-slate sm:text-lg">
            Em cerca de 10 minutos você descobre em que etapa da caminhada cristã está hoje — e qual
            é o próximo passo. É gratuito, e o ideal é refazer a cada 3 a 6 meses para ver o seu
            crescimento.
          </p>

          <StageJourney />

          <div className="mt-9 flex flex-wrap justify-center gap-2.5 text-sm">
            {["50 perguntas", "~10 minutos", "Resultado com PDF"].map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-mint/20 bg-mint/[0.06] px-4 py-2 text-slate-light"
              >
                {chip}
              </span>
            ))}
          </div>

          <button
            onClick={onStart}
            className="mt-9 w-full max-w-sm rounded-2xl bg-mint px-8 py-4 text-base font-bold text-navy shadow-[0_0_28px_rgba(100,255,218,0.3)] transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_0_44px_rgba(100,255,218,0.55)] active:scale-[0.98]"
          >
            Começar o teste
          </button>

          <p className="mt-4 text-xs text-slate/70">
            Sem respostas certas ou erradas — responda com sinceridade.
          </p>
        </div>
      </section>

      {/* Como funciona */}
      <section className="mx-auto max-w-xl px-5 pb-24">
        <div className="rounded-2xl border border-slate/15 bg-navy-light/60 p-6 sm:p-7">
          <h2 className="text-center text-sm font-semibold uppercase tracking-wide text-mint">
            Como funciona
          </h2>
          <ul className="mt-5 flex flex-col gap-4">
            {[
              ["①", "Você responde o quanto cada frase combina com você, de 1 a 5."],
              ["②", "Não existe resposta certa ou errada — responda com sinceridade."],
              ["③", "No fim, você vê sua etapa, seus pontos fortes e por onde começar."],
            ].map(([n, text]) => (
              <li key={n} className="flex items-start gap-3">
                <span className="mt-0.5 text-lg leading-none text-mint">{n}</span>
                <span className="text-sm leading-relaxed text-slate-light">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

// Trilha visual das 5 etapas da Jornada
function StageJourney() {
  return (
    <div className="mt-11 w-full max-w-lg">
      <div className="relative flex items-start justify-between">
        <div
          aria-hidden
          className="absolute left-3 right-3 top-[13px] h-px bg-gradient-to-r from-mint/10 via-mint/40 to-mint/10"
        />
        {MATURITY_STAGES.map((s) => (
          <div key={s.num} className="relative z-10 flex flex-1 flex-col items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-mint/40 bg-navy text-[0.72rem] font-bold text-mint shadow-[0_0_12px_rgba(100,255,218,0.15)]">
              {s.num}
            </span>
            <span className="px-0.5 text-center text-[0.6rem] font-medium leading-tight text-slate-light sm:text-[0.7rem]">
              {s.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ───────── Tela de pergunta ─────────

type QItem =
  | { kind: "profile"; profile: (typeof PROFILE_QUESTIONS)[number] }
  | { kind: "statement"; statement: MaturityStatement };

function QuestionScreen({
  index,
  total,
  progressPct,
  item,
  profileValue,
  statementValue,
  onSelectProfile,
  onSelectValue,
  onBack,
  canGoBack,
}: {
  index: number;
  total: number;
  progressPct: number;
  item: QItem;
  profileValue?: string;
  statementValue?: number;
  onSelectProfile: (qId: string, value: string) => void;
  onSelectValue: (statementId: number, value: number) => void;
  onBack: () => void;
  canGoBack: boolean;
  onNext?: () => void;
}) {
  return (
    <div className="relative mx-auto flex min-h-screen max-w-2xl flex-col px-5 py-6">
      {/* brilho de fundo */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-[380px] w-[380px] -translate-x-1/2 rounded-full opacity-50 blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(100,255,218,0.10), transparent 70%)" }}
      />

      {/* barra de foco */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-bold tracking-wide text-mint">
          <span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_8px_rgba(100,255,218,0.7)]" />
          Jornada Cristã
        </span>
        <span className="text-xs font-medium text-slate">
          Pergunta {index + 1} de {total} · {progressPct}%
        </span>
      </div>

      {/* barra de progresso */}
      <div className="relative z-10 mt-3 h-2 w-full overflow-hidden rounded-full bg-navy-light/80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-mint to-emerald-300 shadow-[0_0_12px_rgba(100,255,218,0.5)] transition-all duration-500"
          style={{ width: `${Math.max(progressPct, 2)}%` }}
        />
      </div>

      {/* painel da pergunta */}
      <div className="relative z-10 flex flex-1 items-center py-8">
        <div
          key={index}
          className="w-full animate-fade-in-up rounded-3xl border border-slate/10 bg-navy-light/50 p-6 shadow-[0_10px_50px_rgba(0,0,0,0.35)] sm:p-9"
        >
          {item.kind === "profile" ? (
            <>
              <p className="mb-3 text-center text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-mint">
                Sobre você
              </p>
              <h2 className="text-balance text-center text-2xl font-bold leading-snug text-slate-white sm:text-[1.7rem]">
                {item.profile.question}
              </h2>
              <div className="mt-7 flex flex-col gap-3">
                {item.profile.options.map((opt) => {
                  const active = profileValue === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => onSelectProfile(item.profile.id, opt.value)}
                      className={`group flex items-center gap-4 rounded-2xl border px-4 py-4 text-left transition-all duration-200 ${
                        active
                          ? "border-mint bg-mint/[0.12]"
                          : "border-slate/15 bg-navy/50 hover:border-mint/50 hover:bg-navy-light"
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition ${
                          active
                            ? "border-mint bg-mint text-navy"
                            : "border-slate/30 text-slate group-hover:border-mint/60 group-hover:text-mint"
                        }`}
                      >
                        {opt.value.toUpperCase()}
                      </span>
                      <span
                        className={`flex-1 text-base ${active ? "text-slate-white" : "text-slate-light"}`}
                      >
                        {opt.label}
                      </span>
                      <span
                        className={`shrink-0 text-lg transition-all ${
                          active ? "text-mint" : "text-transparent group-hover:text-slate/50"
                        }`}
                        aria-hidden
                      >
                        →
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <p className="mb-3 text-center text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-mint">
                O quanto isso descreve você?
              </p>
              <h2 className="text-balance text-center text-2xl font-bold leading-snug text-slate-white sm:text-[1.7rem]">
                {item.statement.text}
              </h2>

              {/* escala 1-5 como medidor */}
              <div className="relative mt-9">
                <div
                  aria-hidden
                  className="absolute left-[10%] right-[10%] top-[32px] h-0.5 rounded-full bg-gradient-to-r from-slate/15 via-mint/15 to-mint/40 sm:top-[26px]"
                />
                <div className="relative grid grid-cols-5 gap-1.5 sm:gap-3">
                  {MATURITY_SCALE.map((opt) => {
                    const active = statementValue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => onSelectValue(item.statement.id, opt.value)}
                        className={`group flex flex-col items-center gap-2.5 rounded-2xl border px-1 py-3.5 transition-all duration-200 sm:py-4 ${
                          active
                            ? "-translate-y-0.5 border-mint bg-mint/[0.12] shadow-[0_0_22px_rgba(100,255,218,0.22)]"
                            : "border-slate/15 bg-navy/60 hover:-translate-y-0.5 hover:border-mint/50"
                        }`}
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold transition ${
                            active
                              ? "bg-mint text-navy shadow-[0_0_16px_rgba(100,255,218,0.45)]"
                              : "bg-navy-light text-slate-light group-hover:text-white"
                          }`}
                        >
                          {opt.value}
                        </span>
                        {/* rótulo completo só no desktop (no mobile fica apertado) */}
                        <span
                          className={`hidden min-h-[2.4rem] text-center text-[0.66rem] leading-tight sm:block ${
                            active ? "text-slate-white" : "text-slate"
                          }`}
                        >
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* legenda das pontas — só no mobile */}
                <div className="mt-3 flex justify-between px-1 text-[0.7rem] text-slate/70 sm:hidden">
                  <span>Não me descreve</span>
                  <span>Descreve totalmente</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* navegação */}
      <div className="relative z-10 flex items-center justify-between pb-4">
        <button
          onClick={onBack}
          disabled={!canGoBack}
          className="rounded-lg px-4 py-2 text-sm text-slate transition enabled:hover:text-slate-white disabled:opacity-30"
        >
          ← Voltar
        </button>
        <span className="text-xs text-slate/60">Toque numa opção para avançar</span>
      </div>
    </div>
  );
}

// ───────── Formulário de lead ─────────

function LeadForm({
  onSubmit,
  onBack,
}: {
  onSubmit: (lead: { name: string; email: string; phone?: string }) => void;
  onBack: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Escreva seu nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Escreva um e-mail válido.");
    if (!consent) return setError("Marque o aceite para receber o resultado.");
    setError("");
    onSubmit({ name: name.trim(), email: email.trim(), phone: phone.trim() || undefined });
  }

  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <button onClick={onBack} className="mb-6 text-sm text-slate hover:text-slate-white">
        ← Voltar
      </button>
      <h2 className="text-balance text-2xl font-bold text-slate-white">
        Quase lá! Para onde enviamos o seu resultado?
      </h2>
      <p className="mt-2 text-sm text-slate">
        Você verá a sua etapa na próxima tela e também receberá o PDF completo por e-mail.
      </p>

      <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-slate-light">
          Nome
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-slate/20 bg-navy-light px-4 py-3 text-slate-white outline-none focus:border-mint"
            placeholder="Seu nome"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-light">
          E-mail
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-slate/20 bg-navy-light px-4 py-3 text-slate-white outline-none focus:border-mint"
            placeholder="voce@email.com"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-light">
          WhatsApp <span className="text-slate/60">(opcional)</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-lg border border-slate/20 bg-navy-light px-4 py-3 text-slate-white outline-none focus:border-mint"
            placeholder="(00) 00000-0000"
          />
        </label>
        <label className="flex items-start gap-3 text-xs text-slate">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-mint"
          />
          Aceito receber meu resultado e conteúdos da Jornada Cristã por e-mail. Posso cancelar
          quando quiser.
        </label>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          className="mt-2 w-full rounded-xl bg-mint px-6 py-4 text-base font-bold text-navy shadow-mint transition hover:shadow-mint-strong"
        >
          Ver meu resultado
        </button>
      </form>
    </div>
  );
}

// ───────── Tela de resultado ─────────

function ResultScreen({ result, name }: { result: MaturityResult; name: string }) {
  const stage = stageByNumber(result.stage);
  const auto = buildAutoParagraph(result.topStrength, result.developArea);
  const reinforcement = MATURITY_AREA_META[result.developArea].reinforcementCourse;
  // perfil equilibrado: todos os 4 níveis iguais → não destacar "a desenvolver" nas barras
  const levelsSet = new Set(MATURITY_AREAS.map((a) => result.areaLevels[a]));
  const balanced = levelsSet.size === 1;
  const [pdfBusy, setPdfBusy] = useState(false);

  async function downloadPdf() {
    setPdfBusy(true);
    try {
      const { generateJornadaPdf } = await import(
        "../../../shared/utils/pdfGenerators/jornadaPdf"
      );
      const dateStr = new Date().toLocaleDateString("pt-BR");
      await generateJornadaPdf(name || "Participante", dateStr, result, true);
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      {/* Hero da etapa */}
      <div className="rounded-3xl border border-mint/25 bg-gradient-card p-6 shadow-glow sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-mint">
          Sua etapa hoje
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-white sm:text-4xl">
          {stage.num}. {stage.name}
        </h1>
        <p className="mt-1 text-sm text-slate">{stage.tagline}</p>
        {result.forcedDiscoveryByP1 && (
          <p className="mt-3 rounded-lg bg-mint-dim px-3 py-2 text-xs text-mint">
            Como você está começando a conhecer a fé, seu ponto de partida é a Descoberta.
          </p>
        )}
        <p className="mt-4 text-base leading-relaxed text-slate-light">{stage.meaning}</p>
      </div>

      {/* Escada de etapas */}
      <StageLadder current={result.stage} />

      {/* Gráfico das 4 áreas */}
      <div className="mt-8 rounded-2xl border border-slate/15 bg-navy-light p-5 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-mint">
          Suas 4 áreas
        </h2>
        <p className="mt-1 text-xs text-slate">
          A nota (0 a 100) mostra sua força em cada área; o nível (1 a 5) é o degrau que você já
          firmou. Guarde para comparar no próximo teste.
        </p>
        <div className="mt-5 flex flex-col gap-4">
          {MATURITY_AREAS.map((area) => (
            <AreaBar
              key={area}
              area={area}
              score={result.areaScores[area]}
              level={result.areaLevels[area]}
              isStrength={result.topStrength === area}
              isDevelop={!balanced && result.developArea === area}
            />
          ))}
        </div>
      </div>

      {/* Pontos fortes / a desenvolver */}
      <div className="mt-8 rounded-2xl border border-slate/15 bg-navy-light p-5 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-mint">
          Onde focar agora
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-light">{auto}</p>
      </div>

      {/* Por onde começar */}
      <div className="mt-8 rounded-2xl border border-mint/25 bg-gradient-mint p-5 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-mint">Por onde começar</h2>
        <p className="mt-3 text-base leading-relaxed text-slate-light">{stage.start}</p>
        <div className="mt-4 rounded-xl border border-slate/15 bg-navy/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-mint">
            Primeiro passo esta semana
          </p>
          <p className="mt-1 text-sm text-slate-light">{stage.firstStep}</p>
        </div>
      </div>

      {/* CTAs */}
      <div className="mt-8 flex flex-col gap-3">
        <a
          href={`https://fiveonemovement.com/curso/${stage.key.toUpperCase()}/modulos`}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-balance rounded-xl bg-mint px-4 py-4 text-center text-[0.95rem] font-bold leading-snug text-navy shadow-mint transition hover:bg-mint/90 sm:px-6 sm:text-base"
        >
          Começar o curso {stage.name}
        </a>
        <button
          onClick={downloadPdf}
          disabled={pdfBusy}
          className="w-full text-balance rounded-xl border border-mint/40 bg-transparent px-4 py-4 text-[0.95rem] font-semibold leading-snug text-mint transition hover:bg-mint-dim disabled:opacity-50 sm:px-6 sm:text-base"
        >
          {pdfBusy ? "Gerando PDF…" : "Baixar meu resultado em PDF"}
        </button>
        <p className="text-center text-xs text-slate">
          Curso de reforço sugerido: <span className="text-slate-light">{reinforcement}</span>
        </p>
        <Link
          to="/"
          className="mt-2 text-center text-sm text-slate underline-offset-4 hover:text-slate-white hover:underline"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function StageLadder({ current }: { current: number }) {
  return (
    <div className="mt-6 grid grid-cols-5 gap-1.5">
      {MATURITY_STAGES.map((s) => {
        const reached = s.num <= current;
        const isCurrent = s.num === current;
        return (
          <div key={s.num} className="flex flex-col items-center gap-1.5">
            <div
              className={`h-1.5 w-full rounded-full ${reached ? "bg-mint" : "bg-navy-light"}`}
            />
            <span
              className={`text-center text-[0.6rem] leading-tight sm:text-[0.7rem] ${
                isCurrent ? "font-bold text-mint" : reached ? "text-slate-light" : "text-slate/50"
              }`}
            >
              {s.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function AreaBar({
  area,
  score,
  level,
  isStrength,
  isDevelop,
}: {
  area: MaturityArea;
  score: number;
  level: number;
  isStrength: boolean;
  isDevelop: boolean;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-light">
          {areaLabel(area)}
          {isStrength && <span className="ml-2 text-xs text-mint">• ponto forte</span>}
          {isDevelop && <span className="ml-2 text-xs text-golden">• a desenvolver</span>}
        </span>
        <span className="text-xs text-slate">
          nível {level} · {score}/100
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-navy">
        <div
          className={`h-full rounded-full ${isDevelop ? "bg-golden" : "bg-mint"}`}
          style={{ width: `${Math.max(score, 2)}%` }}
        />
      </div>
    </div>
  );
}

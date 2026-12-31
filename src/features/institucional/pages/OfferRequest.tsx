import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  TRAINING_RHYTHMS,
  bookingUrlFor,
  costNote,
  findOffer,
  nextSteps,
  offerSummary,
  type Offer,
  type OfferFormat,
  type OfferId,
} from "../../../shared/config/offers";

const INPUT =
  "mt-1.5 block w-full min-h-[48px] rounded-xl border border-slate/40 bg-navy-light/60 px-4 py-3 text-base font-normal text-slate-white placeholder:text-slate focus:border-mint focus:outline-none focus:ring-2 focus:ring-mint/40 aria-[invalid=true]:border-red-300";
const LABEL = "block text-sm font-semibold text-slate-white";

type FieldName = "name" | "email" | "phone" | "church" | "city";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Summary({ offer, format }: { offer: Offer; format: OfferFormat }) {
  return (
    <>
      <dl className="divide-y divide-slate/20">
        {offerSummary(offer, format).map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-slate-light/80">{label}</dt>
            <dd className="text-right font-semibold text-slate-white">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-relaxed text-slate-light">{costNote(offer, format)}</p>
    </>
  );
}

function OfferRequestPage({ offer }: { offer: Offer }) {
  const isMentoria = offer.id === "mentoria";
  const [format, setFormat] = useState<OfferFormat>("online");
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    church: "",
    city: "",
    rhythm: TRAINING_RHYTHMS[0],
    preferredDate: "",
    goals: "",
  });
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!done) return;
    window.scrollTo({ top: 0 });
    doneRef.current?.focus({ preventScroll: true });
  }, [done]);

  const inPerson = format === "presencial";
  const bookingUrl = bookingUrlFor(offer, format);
  const set = (key: keyof typeof values, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function validate() {
    const found: Partial<Record<FieldName, string>> = {};
    if (!values.name.trim()) found.name = "Escreva o seu nome.";
    if (!EMAIL_RE.test(values.email.trim())) found.email = "Confira o e-mail.";
    if (values.phone.replace(/\D/g, "").length < 10) found.phone = "Informe o WhatsApp com DDD.";
    if (!isMentoria && !values.church.trim()) found.church = "Escreva o nome da igreja.";
    if (inPerson && !values.city.trim()) found.city = "Informe a cidade e o estado.";
    return found;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = validate();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }

    setSending(true);
    setSendError(null);
    try {
      const response = await fetch("/api/service-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          serviceType: offer.id,
          format,
          contact: { name: values.name, email: values.email, phone: values.phone },
          city: inPerson ? values.city : null,
          church: isMentoria ? null : { name: values.church, leaderName: values.name },
          answers: {
            ...(offer.id === "treinamento" ? { rhythm: values.rhythm } : {}),
            preferredDate: bookingUrl ? "" : values.preferredDate.trim(),
            goals: values.goals.trim(),
          },
          context: { pageUrl: window.location.href, submittedAt: new Date().toISOString() },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.ok) throw new Error();
      setDone(true);
      if (bookingUrl) window.location.assign(bookingUrl);
    } catch {
      setSendError("Não conseguimos enviar o seu pedido. Tente de novo em instantes ou fale conosco no WhatsApp.");
    } finally {
      setSending(false);
    }
  }

  const field = (
    name: FieldName,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    hint?: string
  ) => (
    <label className={LABEL}>
      {label}
      {hint && <span className="font-normal text-slate-light/80"> ({hint})</span>}
      <input
        name={name}
        className={INPUT}
        value={values[name]}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-erro` : undefined}
        {...props}
      />
      {errors[name] && (
        <span id={`${name}-erro`} role="alert" className="mt-1 block text-sm font-normal text-red-300">
          {errors[name]}
        </span>
      )}
    </label>
  );

  if (done) {
    return (
      <section className="min-h-[80vh] bg-navy px-6 pb-20 pt-28 text-slate-light">
        <div className="mx-auto max-w-2xl">
          <h1 ref={doneRef} tabIndex={-1} className="text-3xl font-extrabold tracking-tight text-slate-white outline-none sm:text-4xl">
            {bookingUrl ? "Falta escolher o seu horário" : "Recebemos o seu pedido"}
          </h1>
          <p className="mt-3 text-lg">
            {bookingUrl
              ? `${values.name.trim()}, estamos abrindo a página da Hotmart com os horários livres. Se ela não abrir, use o botão.`
              : `${values.name.trim()}, respondemos em até ${offer.replyDays} dias úteis, por e-mail ou WhatsApp.`}
          </p>
          {bookingUrl && (
            <a
              href={bookingUrl}
              className="mt-6 flex min-h-[52px] items-center justify-center rounded-xl bg-mint px-5 py-3 font-bold text-navy hover:shadow-mint-strong"
            >
              Ver horários na Hotmart
            </a>
          )}
          <div className="my-7 rounded-2xl border border-mint/40 bg-navy-light p-6">
            <h2 className="mb-2 text-lg font-bold text-slate-white">O seu pedido</h2>
            <Summary offer={offer} format={format} />
          </div>
          <h2 className="text-xl font-bold text-slate-white">Próximos passos</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {nextSteps(offer, format, values.city).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <Link to="/treinamentos" className="mt-8 inline-flex min-h-[44px] items-center font-semibold text-mint hover:underline">
            Ver as outras opções
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[80vh] bg-navy px-6 pb-20 pt-28 text-slate-light">
      <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <header className="lg:col-span-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-white sm:text-4xl">
            {offer.price ? offer.title : "Peça uma proposta de Imersão"}
          </h1>
          <p className="mt-2">{offer.duration}</p>
        </header>

        <form onSubmit={handleSubmit} noValidate className="grid gap-5">
          <fieldset>
            <legend className={LABEL}>Como você prefere?</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["online", "Online", offer.onlineHint],
                  ["presencial", "Presencial", "Mais o custo da viagem"],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className="cursor-pointer rounded-xl border border-slate/40 px-4 py-3 has-[:checked]:border-mint has-[:checked]:bg-mint/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-mint"
                >
                  <input
                    type="radio"
                    name="format"
                    value={value}
                    checked={format === value}
                    onChange={() => setFormat(value)}
                    className="mr-2 accent-[#64ffda]"
                  />
                  <span className="font-semibold text-slate-white">{label}</span>
                  <span className="mt-0.5 block text-sm">{hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {field("name", "Seu nome", { type: "text", autoComplete: "name" })}
          {field("email", "E-mail", { type: "email", autoComplete: "email" })}
          {field("phone", "WhatsApp com DDD", { type: "tel", autoComplete: "tel" })}
          {!isMentoria && field("church", "Nome da igreja", { type: "text", autoComplete: "organization" })}
          {inPerson &&
            field(
              "city",
              isMentoria ? "Cidade e estado do encontro" : "Cidade e estado da igreja",
              { type: "text" },
              "usamos para calcular a viagem"
            )}

          {offer.id === "treinamento" && (
            <label className={LABEL}>
              Como fica melhor para a liderança?
              <select className={INPUT} value={values.rhythm} onChange={(e) => set("rhythm", e.target.value)}>
                {TRAINING_RHYTHMS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          )}

          {!bookingUrl && (
          <label className={LABEL}>
            {isMentoria ? "Melhor dia e horário para você" : "Melhor data para você"}
            <span className="font-normal text-slate-light/80">
              {isMentoria ? " (opcional; atendemos todos os dias, das 9h às 22h)" : " (opcional)"}
            </span>
            <input className={INPUT} type="text" value={values.preferredDate} onChange={(e) => set("preferredDate", e.target.value)} />
          </label>
          )}

          <label className={LABEL}>
            {offer.goalLabel}
            <span className="font-normal text-slate-light/80"> (opcional)</span>
            <textarea
              className={INPUT}
              rows={4}
              placeholder={offer.goalPlaceholder}
              value={values.goals}
              onChange={(e) => set("goals", e.target.value)}
            />
          </label>

          {sendError && (
            <p role="alert" className="text-sm text-red-300">
              {sendError}
            </p>
          )}

          <button
            type="submit"
            disabled={sending}
            className="min-h-[52px] rounded-xl bg-mint px-5 py-3 font-bold text-navy transition-shadow hover:shadow-mint-strong disabled:cursor-wait disabled:opacity-60"
          >
            {sending ? "Enviando…" : bookingUrl ? "Escolher horário e pagar" : offer.price ? "Enviar pedido" : "Pedir proposta"}
          </button>
          <p className="text-sm">
            {bookingUrl
              ? "A próxima tela é a da Hotmart, com os horários livres e o pagamento no cartão. Garantia de 7 dias."
              : !offer.price
                ? "Você não paga nada agora. Primeiro enviamos a proposta com o valor."
                : inPerson
                  ? "Você não paga nada agora. Primeiro confirmamos a data e o custo da viagem."
                  : "Você não paga nada agora. Primeiro confirmamos a data."}
          </p>
        </form>

        <aside className="rounded-2xl border border-mint/40 bg-navy-light p-6 max-lg:row-start-2 lg:sticky lg:top-28" aria-live="polite">
          <h2 className="mb-2 text-lg font-bold text-slate-white">Resumo</h2>
          <Summary offer={offer} format={format} />
        </aside>
      </div>
    </section>
  );
}

export default function OfferRequest({ id }: { id: OfferId }) {
  const offer = findOffer(id);
  // key: trocar de oferta começa um pedido novo
  return offer ? <OfferRequestPage key={id} offer={offer} /> : null;
}

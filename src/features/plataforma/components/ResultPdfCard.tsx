import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../../shared/lib/supabaseClient';

const COURSE_WITH_RESULT_PDF = 'VIVA_CHAMADO';
const DOM_LABEL: Record<string, string> = {
  apostolo: 'Apóstolo', profeta: 'Profeta', evangelista: 'Evangelista', pastor: 'Pastor', mestre: 'Mestre',
};
const GENERIC_ERROR = 'Não foi possível agora. Tente de novo em instantes.';
const IG_URL = 'https://www.instagram.com/marcelojunior.fiveone/';

interface Result {
  token: string;
  name: string | null;
  topDom: string | null;
  date: string;
  scores: Record<string, number>;
}

async function api(path: string, body?: object) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`/api/course-result${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) throw new Error(json.error || GENERIC_ERROR);
  return json as { result?: Result | null; hint?: Result | null; sent?: boolean };
}

function deviceToken(): string {
  try { return localStorage.getItem('fiveone_pdf_token') || ''; } catch { return ''; }
}

/** PDF completo do resultado do teste, que vem junto com o curso. */
export default function ResultPdfCard({ courseId }: { courseId: string }) {
  const [params] = useSearchParams();
  const token = params.get('resultado') || deviceToken();
  const active = courseId.toUpperCase() === COURSE_WITH_RESULT_PDF;
  const [state, setState] = useState<'loading' | 'ready' | 'hidden'>('loading');
  const [result, setResult] = useState<Result | null>(null);
  const [hint, setHint] = useState<Result | null>(null);
  const [searching, setSearching] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!active) return;
    let alive = true;
    api(token ? `?token=${encodeURIComponent(token)}` : '')
      .then((r) => { if (alive) { setResult(r.result ?? null); setHint(r.hint ?? null); setState('ready'); } })
      .catch(() => { if (alive) setState('hidden'); });
    return () => { alive = false; };
  }, [active, token]);

  if (!active || state !== 'ready') return null;

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try { await job(); } catch (e) { setMessage(e instanceof Error ? e.message : GENERIC_ERROR); } finally { setBusy(false); }
  };

  const download = (r: Result) => run(async () => {
    const total = Object.values(r.scores).reduce((sum, v) => sum + Number(v), 0);
    if (!total) throw new Error(GENERIC_ERROR);
    const [{ generateMinisterialPdf }, { makeQrDataUrl }] = await Promise.all([
      import('../../../shared/utils/pdfGenerators/ministerialPdf'),
      import('../../institucional/utils/qr'),
    ]);
    const percents = Object.fromEntries(Object.entries(r.scores).map(([k, v]) => [k, (Number(v) / total) * 100]));
    const date = new Date(r.date).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    await generateMinisterialPdf(r.name || 'Aluno', date, percents, true, (await makeQrDataUrl(IG_URL)) ?? undefined);
  });

  const claimHint = () => run(async () => {
    const { result: linked } = await api('', { token: hint!.token });
    if (!linked) throw new Error(GENERIC_ERROR);
    setResult(linked);
    setHint(null);
  });

  const search = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api('', { email });
      setMessage(`Se existe um teste feito com ${email.trim()}, o link acabou de ir para esse e-mail. Olhe também no spam.`);
    });
  };

  const button = 'w-full mt-4 rounded-xl bg-mint px-5 py-3 text-sm font-bold text-navy text-center hover:bg-mint/90 disabled:opacity-60 transition-colors';
  const shown = result ?? hint;

  return (
    <div className="bg-navy-light rounded-2xl border border-mint/30 p-5 text-left">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-mint">Já está liberado</p>
      <p className="text-base font-semibold text-slate-white mt-1">O PDF do seu resultado</p>
      {shown ? (
        <>
          <p className="text-sm text-slate mt-2 leading-relaxed">
            {result ? 'Teste' : 'Achamos um teste feito neste aparelho,'} de {shown.name || 'você'}
            {shown.topDom && DOM_LABEL[shown.topDom] ? `, com dom principal de ${DOM_LABEL[shown.topDom]}` : ''}.
          </p>
          <button onClick={() => (result ? download(result) : claimHint())} disabled={busy} className={button}>
            {busy ? 'Preparando…' : result ? 'Baixar meu PDF' : 'Este resultado é meu'}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-slate mt-2 leading-relaxed">
            Ele vem junto com o curso. Faça o teste com o e-mail desta conta e volte aqui para baixar.
          </p>
          <a href="/descubra-seu-dom" className={`block ${button}`}>Fazer o teste</a>
        </>
      )}
      {!result && (
        searching ? (
          <form onSubmit={search} className="mt-4">
            <label htmlFor="resultado-email" className="block text-sm text-slate-light">E-mail que você usou no teste</label>
            <input
              id="resultado-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/15 bg-navy px-4 py-3 text-base text-slate-white focus:border-mint focus:outline-none"
            />
            <button type="submit" disabled={busy} className="mt-3 w-full rounded-xl border border-mint/40 px-5 py-3 text-sm font-semibold text-mint hover:bg-mint/10 disabled:opacity-60">
              Enviar o link para esse e-mail
            </button>
          </form>
        ) : (
          <button onClick={() => setSearching(true)} className="mt-3 py-2 text-sm text-mint underline underline-offset-4">
            Fiz o teste com outro e-mail
          </button>
        )
      )}
      {message && <p role="status" className="text-sm text-slate-light mt-3">{message}</p>}
    </div>
  );
}

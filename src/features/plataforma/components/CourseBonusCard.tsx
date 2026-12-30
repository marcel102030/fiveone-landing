import { useCallback, useEffect, useState } from 'react';
import { bonusState, CourseBonus, fetchCourseBonuses, getBonusDownloadUrl, uploadBonusFile } from '../services/courseBonus';

interface Props {
  courseId: string;
  isAdmin?: boolean;
}

/** Bônus do curso. O banco só devolve o que o aluno tem direito; sem bônus, não mostra nada. */
export default function CourseBonusCard({ courseId, isAdmin = false }: Props) {
  const [bonuses, setBonuses] = useState<CourseBonus[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(
    () => fetchCourseBonuses(courseId).then(setBonuses).catch(() => setBonuses([])),
    [courseId],
  );
  useEffect(() => { load(); }, [load]);

  const download = async (b: CourseBonus) => {
    setBusy(b.id);
    setMessage('');
    try {
      window.location.assign(await getBonusDownloadUrl(b));
    } catch {
      setMessage('Não foi possível baixar agora. Tente de novo em instantes.');
    } finally {
      setBusy(null);
    }
  };

  const upload = async (b: CourseBonus, file?: File) => {
    if (!file) return;
    setBusy(b.id);
    setMessage('');
    try {
      await uploadBonusFile(b, file);
      await load();
      setMessage('Arquivo enviado.');
    } catch (e) {
      setMessage(`O arquivo não foi enviado: ${e instanceof Error ? e.message : 'erro desconhecido'}`);
    } finally {
      setBusy(null);
    }
  };

  if (!bonuses.length) return null;

  return (
    <div className="bg-navy-light rounded-2xl border border-golden/30 p-5 text-left">
      {bonuses.map((b) => {
        const state = bonusState(b);
        const day = new Date(b.release_at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
        return (
          <div key={b.id}>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-golden">Seu bônus</p>
            <p className="text-base font-semibold text-slate-white mt-1">{b.title}</p>
            {state === 'ready' ? (
              <button
                onClick={() => download(b)}
                disabled={busy === b.id}
                className="w-full mt-4 rounded-xl bg-mint px-5 py-3 text-sm font-bold text-navy hover:bg-mint/90 disabled:opacity-60 transition-colors"
              >
                {busy === b.id ? 'Preparando…' : 'Baixar o livro'}
              </button>
            ) : (
              <p className="text-sm text-slate mt-2 leading-relaxed">
                {state === 'scheduled'
                  ? `Já está garantido. Ele aparece aqui para baixar em ${day}.`
                  : 'Está em preparo e aparece aqui assim que ficar pronto.'}
              </p>
            )}
            {isAdmin && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-xs text-slate mb-2">
                  {b.file_path ? `Arquivo atual: ${b.file_name}` : 'Nenhum arquivo enviado ainda.'} (só administradores veem isto)
                </p>
                <label className="inline-block cursor-pointer rounded-lg border border-mint/40 px-4 py-2 text-sm font-semibold text-mint hover:bg-mint/10 focus-within:ring-2 focus-within:ring-mint">
                  {busy === b.id ? 'Enviando…' : b.file_path ? 'Trocar arquivo' : 'Enviar arquivo (PDF ou EPUB)'}
                  <input
                    type="file"
                    accept=".pdf,.epub,application/pdf,application/epub+zip"
                    className="sr-only"
                    disabled={busy === b.id}
                    onChange={(e) => { upload(b, e.target.files?.[0]); e.target.value = ''; }}
                  />
                </label>
              </div>
            )}
          </div>
        );
      })}
      {message && <p role="status" className="text-xs text-slate-light mt-3">{message}</p>}
    </div>
  );
}

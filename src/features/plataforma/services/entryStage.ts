import { supabase } from '../../../shared/lib/supabaseClient';

/**
 * Etapa inicial do aluno na Jornada = etapa apurada no teste de maturidade
 * (`maturity_response.stage`), amarrada por e-mail. A tabela é admin-only no RLS,
 * então a leitura é por RPC SECURITY DEFINER.
 *
 * Retorna 1..5, ou null se a pessoa não fez o teste (começa pela etapa 1).
 */
export async function fetchEntryStage(email: string | null | undefined): Promise<number | null> {
  const e = (email || '').trim();
  if (!e) return null;
  const { data, error } = await supabase.rpc('fetch_entry_stage', { p_email: e });
  if (error) return null;
  const n = typeof data === 'number' ? data : Number(data);
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
}

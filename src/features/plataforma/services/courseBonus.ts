// Bônus de curso (ex.: Livro dos 5 Ministérios). Quem pode ver e baixar é decidido
// no banco (RLS): matrícula na pré-venda, dentro do prazo e já lançado.
import { supabase } from '../../../shared/lib/supabaseClient';

const BUCKET = 'course-bonus';

export interface CourseBonus {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  file_path: string | null;
  file_name: string | null;
  release_at: string;
}

export type BonusState = 'scheduled' | 'preparing' | 'ready';

/** Antes da data: agendado. Depois: pronto, ou em preparo se o arquivo ainda não foi enviado. */
export function bonusState(b: Pick<CourseBonus, 'release_at' | 'file_path'>, now = Date.now()): BonusState {
  if (now < new Date(b.release_at).getTime()) return 'scheduled';
  return b.file_path ? 'ready' : 'preparing';
}

export async function fetchCourseBonuses(courseId: string): Promise<CourseBonus[]> {
  const { data, error } = await supabase
    .from('platform_course_bonus')
    .select('id, course_id, title, description, file_path, file_name, release_at')
    .eq('course_id', courseId);
  if (error) throw error;
  return (data ?? []) as CourseBonus[];
}

/** Link temporário (10 min) para baixar o arquivo do bônus. */
export async function getBonusDownloadUrl(bonus: CourseBonus): Promise<string> {
  if (!bonus.file_path) throw new Error('Arquivo ainda não enviado');
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(bonus.file_path, 600, { download: bonus.file_name || true });
  if (error) throw error;
  return data.signedUrl;
}

/** Só admin: envia (ou troca) o arquivo do bônus. */
export async function uploadBonusFile(bonus: CourseBonus, file: File): Promise<void> {
  const ext = file.name.toLowerCase().endsWith('.epub') ? 'epub' : 'pdf';
  const path = `${bonus.course_id}/${bonus.id}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: ext === 'epub' ? 'application/epub+zip' : 'application/pdf',
  });
  if (error) throw error;
  const { data, error: updateError } = await supabase
    .from('platform_course_bonus')
    .update({ file_path: path, file_name: file.name, updated_at: new Date().toISOString() })
    .eq('id', bonus.id)
    .select('id');
  if (updateError) throw updateError;
  if (!data?.length) throw new Error('Sem permissão para atualizar o bônus');
}

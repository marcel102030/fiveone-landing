import { supabase } from "../../../shared/lib/supabaseClient";

/**
 * Adiciona o JWT da sessão Supabase atual no header Authorization.
 * Necessário para que as Cloudflare Functions possam validar que a chamada
 * vem de um administrador autenticado.
 */
async function adminFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  const headers = new Headers(init.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');
  return fetch(input, { ...init, headers });
}

export type PlatformUser = {
  email: string;
  name?: string | null;
  formation?: FormationKey; // mantido para compatibilidade
  role?: PlatformUserRole;
  member_id?: string | null;
  created_at?: string;
};

/** Qualquer ID de curso/ministério (string genérica). Mantido por compatibilidade de importações. */
export type FormationKey = string;

/** ID genérico de curso */
export type CourseId = string;

/** @deprecated Use ministries from usePlatformContent() instead. Kept for legacy imports. */
export const FORMATION_KEYS: FormationKey[] = [];

// ── Matrículas ──────────────────────────────────────────────────────────────

/** Retorna os IDs dos cursos em que o aluno está matriculado. */
export async function getEnrollments(email: string): Promise<CourseId[]> {
  const { data, error } = await supabase
    .from('platform_enrollment')
    .select('course_id')
    .eq('user_email', email.toLowerCase());
  if (error) throw error;
  return (data || []).map((r: any) => r.course_id as CourseId);
}

/**
 * Situação do aluno em um curso: sem matrícula, no prazo ou com o prazo vencido.
 * O banco também barra as aulas de matrícula vencida; aqui é só para a tela certa.
 */
export async function getCourseEnrollment(
  email: string,
  courseId: CourseId,
): Promise<{ status: 'none' | 'active' | 'expired'; expiresAt: string | null }> {
  const { data, error } = await supabase
    .from('platform_enrollment')
    .select('expires_at')
    .eq('user_email', email.toLowerCase())
    .eq('course_id', courseId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return { status: 'none', expiresAt: null };
  const expiresAt = (data.expires_at as string | null) ?? null;
  const expired = !!expiresAt && new Date(expiresAt).getTime() <= Date.now();
  return { status: expired ? 'expired' : 'active', expiresAt };
}

export type EnrolledCourse = { id: CourseId; title: string };

/**
 * Retorna os cursos em que o aluno está matriculado, já com o título legível
 * (de platform_ministry). Fonte de verdade da matrícula é platform_enrollment —
 * NÃO o campo legado platform_user.formation.
 */
export async function getEnrolledCourses(email: string): Promise<EnrolledCourse[]> {
  const ids = await getEnrollments(email);
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from('platform_ministry')
    .select('id,title')
    .in('id', ids);
  if (error) throw error;
  const titleById = new Map((data || []).map((m: any) => [m.id as string, m.title as string]));
  return ids.map((id) => ({ id, title: titleById.get(id) || id }));
}

/** Matricula um aluno em um curso. Idempotente (ON CONFLICT DO NOTHING via upsert). */
export async function enrollUser(email: string, courseId: CourseId): Promise<void> {
  const { error } = await supabase
    .from('platform_enrollment')
    .upsert({ user_email: email.toLowerCase(), course_id: courseId }, { onConflict: 'user_email,course_id' });
  if (error) throw error;
}

/** Remove a matrícula de um aluno em um curso. */
export async function unenrollUser(email: string, courseId: CourseId): Promise<void> {
  const { error } = await supabase
    .from('platform_enrollment')
    .delete()
    .eq('user_email', email.toLowerCase())
    .eq('course_id', courseId);
  if (error) throw error;
}

/** Substitui todas as matrículas de um aluno pela lista fornecida (atômico via RPC). */
export async function setEnrollments(email: string, courseIds: CourseId[]): Promise<void> {
  const { error } = await supabase.rpc('admin_set_user_enrollments', {
    p_email: email.toLowerCase(),
    p_course_ids: courseIds.length ? courseIds : null,
  });
  if (error) throw error;
}

/** Retorna mapa email → courseIds[] para uma lista de emails (batch). */
export async function getEnrollmentsBatch(emails: string[]): Promise<Record<string, CourseId[]>> {
  if (!emails.length) return {};
  const { data, error } = await supabase
    .from('platform_enrollment')
    .select('user_email,course_id')
    .in('user_email', emails.map(e => e.toLowerCase()));
  if (error) throw error;
  const out: Record<string, CourseId[]> = {};
  for (const r of (data || []) as any[]) {
    if (!out[r.user_email]) out[r.user_email] = [];
    out[r.user_email].push(r.course_id);
  }
  return out;
}

/**
 * @deprecated Use ministries from usePlatformContent() to get course labels.
 * Returns the raw key as-is (falls back to empty string).
 */
export function toFormationLabel(key: FormationKey | string | null | undefined): string {
  return String(key || '');
}

/**
 * Normalises any course string to uppercase.
 * Returns empty string if null/undefined.
 */
export function toFormationKey(s: string | null | undefined): string {
  return String(s || '').toUpperCase();
}

export type PlatformUserRole = 'ADMIN' | 'MEMBER' | 'STUDENT';
export type PlatformUserCreateInput = PlatformUser & { password: string };

export async function createUser(u: PlatformUserCreateInput): Promise<void> {
  // Usa a Admin API via Cloudflare Function — jamais usar supabase.auth.signUp()
  // no painel admin, pois esse método é para auto-cadastro e falha com 422 para
  // e-mails já existentes no Auth (mesmo que seja o próprio admin tentando criar outro).
  const res = await adminFetch('/api/create-student', {
    method: 'POST',
    body: JSON.stringify({
      email: u.email.toLowerCase(),
      password: u.password,
      name: u.name || null,
      formation: u.formation || null,
    }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Resposta inválida do servidor' })) as { ok: boolean; error?: string };
  if (!data.ok) throw new Error(data.error || 'Erro ao criar aluno');
}

export async function verifyUser(email: string, password: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) return false;
  return true;
}

export type PlatformUserListItem = {
  email: string;
  name: string | null;
  created_at: string | null;
  formation?: FormationKey;
  role?: PlatformUserRole | null;
  member_id?: string | null;
  is_active?: boolean | null;
};

export async function listUsers(q?: string): Promise<PlatformUserListItem[]> {
  let query = supabase
    .from('platform_user')
    .select('email,name,created_at,formation,role,member_id')
    .order('created_at', { ascending: false });
  if (q && q.trim()) {
    query = query.ilike('email', `%${q.trim()}%`);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as PlatformUserListItem[];
}

export type ListUsersPage = {
  rows: PlatformUserListItem[];
  total: number;
};

export async function listUsersPage(params: { q?: string; page: number; pageSize: number; formation?: FormationKey | 'ALL' }): Promise<ListUsersPage> {
  const { q, page, pageSize, formation } = params;
  const from = page * pageSize;
  const to = from + pageSize - 1;

  // When filtering by course, resolve via platform_enrollment first
  let allowedEmails: string[] | null = null;
  if (formation && formation !== 'ALL') {
    const { data: enrollData } = await supabase
      .from('platform_enrollment')
      .select('user_email')
      .eq('course_id', formation);
    allowedEmails = (enrollData || []).map((r: any) => r.user_email as string);
    if (!allowedEmails.length) return { rows: [], total: 0 };
  }

  let query = supabase
    .from('platform_user')
    .select('email,name,created_at,formation,role,member_id,is_active', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);
  if (q && q.trim()) {
    const safe = q.trim().replace(/[%_]/g, '\\$&');
    // Busca por nome OU e-mail (case-insensitive)
    query = query.or(`email.ilike.%${safe}%,name.ilike.%${safe}%`);
  }
  if (allowedEmails !== null) query = query.in('email', allowedEmails);
  const { data, error, count } = await query;
  if (error) throw error;
  return { rows: (data || []) as PlatformUserListItem[], total: count || 0 };
}

export async function emailExists(email: string): Promise<boolean> {
  const { count, error } = await supabase
    .from('platform_user')
    .select('email', { count: 'exact', head: true })
    .eq('email', email.toLowerCase());
  if (error) throw error;
  return (count || 0) > 0;
}

export async function updateUserEmail(oldEmail: string, newEmail: string): Promise<void> {
  // Usa a Admin API via Cloudflare Function para sincronizar Auth + DB + enrollment
  const res = await adminFetch('/api/update-student-email', {
    method: 'POST',
    body: JSON.stringify({ oldEmail: oldEmail.toLowerCase(), newEmail: newEmail.toLowerCase() }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Resposta inválida do servidor' })) as { ok: boolean; error?: string };
  if (!data.ok) throw new Error(data.error || 'Erro ao atualizar e-mail');
}

export async function updateUserRole(email: string, role: PlatformUserRole): Promise<void> {
  const { error } = await supabase
    .from('platform_user')
    .update({ role })
    .eq('email', email.toLowerCase());
  if (error) throw error;
}

export async function updateUserMemberLink(email: string, memberId: string | null): Promise<void> {
  const { error } = await supabase
    .from('platform_user')
    .update({ member_id: memberId })
    .eq('email', email.toLowerCase());
  if (error) throw error;
}

export async function updateUserName(email: string, name: string | null): Promise<void> {
  const { error } = await supabase
    .from('platform_user')
    .update({ name })
    .eq('email', email.toLowerCase());
  if (error) throw error;
}

/**
 * Notifica o aluno, por e-mail, que a senha dele foi alterada (best-effort).
 * O endpoint envia SOMENTE para o e-mail do JWT — não bloqueia o fluxo se falhar.
 */
export async function sendPasswordChangedEmail(): Promise<void> {
  try {
    await adminFetch('/api/password-changed-email', { method: 'POST', body: JSON.stringify({}) });
  } catch {
    /* o e-mail é só uma notificação — não impede a troca de senha */
  }
}

/**
 * Self-service: altera a senha do PRÓPRIO usuário logado.
 * Usa supabase.auth.updateUser — NÃO precisa de admin (ao contrário de
 * resetUserPassword, que é para um admin redefinir a senha de outro aluno e
 * exige role ADMIN no endpoint). É isto que a tela "Meu perfil" deve usar.
 */
export async function updateOwnPassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function resetUserPassword(email: string, newPassword: string): Promise<void> {
  // Usa a Admin API via Cloudflare Function — supabase.auth.updateUser() só
  // alteraria a senha do usuário ATUALMENTE LOGADO, não do aluno alvo.
  const res = await adminFetch('/api/reset-student-password', {
    method: 'POST',
    body: JSON.stringify({ email: email.toLowerCase(), password: newPassword }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Resposta inválida do servidor' })) as { ok: boolean; error?: string };
  if (!data.ok) throw new Error(data.error || 'Erro ao redefinir senha');
}

// Admin management
export type AdminUser = { email: string; name: string | null; created_at: string | null };

export async function listAdmins(): Promise<AdminUser[]> {
  const { data, error } = await supabase
    .from('platform_user')
    .select('email,name,created_at')
    .eq('role', 'ADMIN')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []) as AdminUser[];
}

export async function createAdmin(email: string, password: string, name?: string | null): Promise<void> {
  const res = await adminFetch('/api/create-admin', {
    method: 'POST',
    body: JSON.stringify({ email: email.toLowerCase(), password, name: name || null }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Resposta inválida do servidor' })) as { ok: boolean; error?: string };
  if (!data.ok) throw new Error(data.error || 'Erro ao criar administrador');
}

export async function revokeAdmin(email: string): Promise<void> {
  const { error } = await supabase
    .from('platform_user')
    .update({ role: 'STUDENT' })
    .eq('email', email.toLowerCase());
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function deleteUser(email: string): Promise<void> {
  // Usa a Admin API via Cloudflare Function para remover do Auth + DB + enrollment
  const res = await adminFetch('/api/delete-student', {
    method: 'POST',
    body: JSON.stringify({ email: email.toLowerCase() }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Resposta inválida do servidor' })) as { ok: boolean; error?: string };
  if (!data.ok) throw new Error(data.error || 'Erro ao remover aluno');
}

export async function setUserActive(email: string, active: boolean): Promise<void> {
  const { error } = await supabase
    .from('platform_user')
    .update({ is_active: active })
    .eq('email', email.toLowerCase());
  if (error) throw error;
}

export async function setUsersActive(emails: string[], active: boolean): Promise<void> {
  if (!emails.length) return;
  const { error } = await supabase.from('platform_user').update({ is_active: active }).in('email', emails.map(e => e.toLowerCase()));
  if (error) throw error;
}

/** @deprecated Prefer addCourseToUsers() which updates platform_enrollment. */
export async function updateUsersFormation(emails: string[], formation: FormationKey): Promise<void> {
  if (!emails.length) return;
  const { error } = await supabase.from('platform_user').update({ formation }).in('email', emails.map(e=>e.toLowerCase()));
  if (error) throw error;
}

/**
 * Matricula um conjunto de alunos em um curso (upsert aditivo — não remove matrículas existentes).
 * Atualiza também o campo legacy `formation` para o novo curso.
 */
export async function addCourseToUsers(emails: string[], courseId: CourseId): Promise<void> {
  if (!emails.length) return;
  const rows = emails.map(e => ({ user_email: e.toLowerCase(), course_id: courseId }));
  const { error } = await supabase
    .from('platform_enrollment')
    .upsert(rows, { onConflict: 'user_email,course_id' });
  if (error) throw error;
  // Atualiza campo legacy formation para compatibilidade
  await supabase.from('platform_user').update({ formation: courseId }).in('email', emails.map(e => e.toLowerCase()));
}

/**
 * Redefine a senha de vários alunos via Admin API (uma chamada por aluno).
 * Não existe coluna `password` em platform_user — a senha vive apenas no Supabase Auth,
 * portanto cada reset precisa passar pela function /api/reset-student-password.
 */
export async function resetUsersPasswords(emails: string[], newPassword: string): Promise<void> {
  if (!emails.length) return;
  const errors: string[] = [];
  for (const email of emails) {
    try {
      await resetUserPassword(email, newPassword);
    } catch (e: any) {
      errors.push(`${email}: ${e?.message || 'erro desconhecido'}`);
    }
  }
  if (errors.length) {
    throw new Error(`Falha ao redefinir ${errors.length} senha(s): ${errors.slice(0, 3).join('; ')}`);
  }
}

export async function deleteUsers(emails: string[]): Promise<void> {
  if (!emails.length) return;
  // Deletar sequencialmente via Admin API para garantir remoção do Auth também
  const errors: string[] = [];
  for (const email of emails) {
    try {
      await deleteUser(email);
    } catch (e: any) {
      errors.push(`${email}: ${e?.message || 'erro desconhecido'}`);
    }
  }
  if (errors.length) throw new Error(`Falha ao remover ${errors.length} aluno(s): ${errors.slice(0, 3).join('; ')}`);
}

// Invitations
export type Invite = { id: string; email: string; token: string; formation: FormationKey; expires_at: string; used_at: string | null; created_at: string };
export async function createInvite(email: string, formation: FormationKey, daysValid: number): Promise<Invite> {
  const token = cryptoRandom(32);
  const expires = new Date(Date.now() + daysValid*24*60*60*1000).toISOString();
  const { data, error } = await supabase.from('platform_user_invite').insert({ email: email.toLowerCase(), formation, token, expires_at: expires }).select().single();
  if (error) throw error;
  return data as Invite;
}

function cryptoRandom(len: number): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const randomValues = crypto.getRandomValues(new Uint32Array(len));
  return Array.from(randomValues, v => alphabet[v % alphabet.length]).join('');
}

export async function updateUserFormation(email: string, formation: FormationKey): Promise<void> {
  const { error } = await supabase
    .from('platform_user')
    .update({ formation })
    .eq('email', email.toLowerCase());
  if (error) throw error;
}

export async function getUserByEmail(email: string): Promise<PlatformUserListItem | null> {
  const { data, error } = await supabase
    .from('platform_user')
    .select('email,name,created_at,formation,role,member_id')
    .eq('email', email.toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return (data as any) || null;
}

// Comments API (platform_lesson_comment)
export type UserComment = { id: string; lesson_id: string; text: string; likes: number | null; created_at: string; status?: 'pendente' | 'aprovado' };

export async function getUserComments(email: string): Promise<UserComment[]> {
  const { data, error } = await supabase
    .from('platform_lesson_comment')
    .select('id,lesson_id,text,likes,created_at,status')
    .eq('user_id', email.toLowerCase())
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as UserComment[];
}

export async function deleteUserComment(id: string): Promise<void> {
  const { error } = await supabase.from('platform_lesson_comment').delete().eq('id', id);
  if (error) throw error;
}

export async function setUserCommentStatus(id: string, status: 'pendente'|'aprovado'|'rejeitado'): Promise<void> {
  const { error } = await supabase.from('platform_lesson_comment').update({ status }).eq('id', id);
  if (error) throw error;
}

/** Counts of active enrollments per course_id. */
export type CourseCounts = Record<string, number>;

/** Returns enrollment counts grouped by course_id from platform_enrollment. */
export async function getCourseCounts(): Promise<CourseCounts> {
  const { data, error } = await supabase
    .from('platform_enrollment')
    .select('course_id');
  if (error) throw error;
  const out: CourseCounts = {};
  for (const row of (data || []) as any[]) {
    const key = String(row.course_id || '');
    if (key) out[key] = (out[key] || 0) + 1;
  }
  return out;
}

/** @deprecated Use getCourseCounts() instead. */
export async function getFormationCounts(): Promise<CourseCounts> {
  return getCourseCounts();
}

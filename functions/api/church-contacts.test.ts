import { describe, expect, it, vi } from 'vitest';

const row = {
  id: 'r1', church_id: 'c1', person_name: 'Pessoa Teste', person_email: 'p@x.test', person_phone: '83999990000',
  top_dom: 'Mestre', ties: [], created_at: '2026-12-01T12:00:00Z', scores_json: {},
};
const church = { id: 'c1', slug: 'igreja', name: 'Igreja', expected_members: 10 };

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: async (t: string) =>
        ['adm', 'aluno'].includes(t)
          ? { data: { user: { email: `${t}@x.test` } }, error: null }
          : { data: { user: null }, error: { message: 'invalid' } },
    },
    from: (table: string) => {
      const filters: string[] = [];
      const single = () => {
        if (table === 'platform_user') return { role: filters.includes('adm@x.test') ? 'ADMIN' : 'STUDENT', is_active: true };
        return table === 'church' ? church : row;
      };
      const q: any = {
        select: () => q, gte: () => q, lte: () => q, order: () => q,
        eq: (_c: string, v: string) => { filters.push(v); return q; },
        maybeSingle: async () => ({ data: single(), error: null }),
        then: (ok: any) => ok({ data: [row], error: null }),
      };
      return q;
    },
  }),
}));

import { onRequestGet as people } from './church-people';
import { onRequestGet as summary } from './church-summary';
import { onRequestGet as result } from './quiz-result';

const env = { SUPABASE_URL: 'https://x.test', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const endpoints: [string, (ctx: any) => Promise<Response>, string][] = [
  ['church-people', people, 'churchSlug=igreja&dom=mestre&includeContacts=true'],
  ['church-summary', summary, 'churchSlug=igreja&includePeople=true&includeContacts=true'],
  ['quiz-result', result, 'churchSlug=igreja&id=r1'],
];
const get = async (fn: (ctx: any) => Promise<Response>, qs: string, token?: string) => {
  const request = new Request(`https://site.test/api/x?${qs}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const res = await fn({ request, env });
  return { status: res.status, text: await res.text() };
};

describe.each(endpoints)('contatos em %s', (_name, fn, qs) => {
  it.each([undefined, 'aluno', 'falso'])('token %s vê o nome, sem e-mail nem telefone', async (token) => {
    const { status, text } = await get(fn, qs, token);
    expect(status).toBe(200);
    expect(text).toContain(row.person_name);
    expect(text).not.toContain(row.person_email);
    expect(text).not.toContain(row.person_phone);
  });

  it('administrador vê os contatos', async () => {
    const { text } = await get(fn, qs, 'adm');
    expect(text).toContain(row.person_email);
    expect(text).toContain(row.person_phone);
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  users: {} as Record<string, string>,
  roles: {} as Record<string, { role: string; is_active: boolean }>,
  tablesRead: [] as string[],
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: async (token: string) =>
        state.users[token]
          ? { data: { user: { email: state.users[token] } }, error: null }
          : { data: { user: null }, error: { message: 'invalid' } },
    },
    from: (table: string) => {
      state.tablesRead.push(table);
      if (table === 'platform_user') {
        return {
          select: () => ({
            eq: (_col: string, email: string) => ({
              maybeSingle: async () => ({ data: state.roles[email] ?? null, error: null }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          order: () => ({
            limit: async () => ({
              data: [{ id: '1', service_type: 'mentoria', contact_name: 'Pessoa Teste' }],
              error: null,
            }),
          }),
        }),
      };
    },
  }),
}));

import { onRequest } from './service-request-list';

const env = { SUPABASE_URL: 'https://x.test', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const call = (token?: string) =>
  onRequest({
    request: new Request('https://site.test/api/service-request-list', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
    env,
  });

beforeEach(() => {
  state.users = { adm: 'adm@x.test', aluno: 'aluno@x.test' };
  state.roles = {
    'adm@x.test': { role: 'ADMIN', is_active: true },
    'aluno@x.test': { role: 'STUDENT', is_active: true },
  };
  state.tablesRead = [];
});

describe('service-request-list', () => {
  it.each([
    [undefined, 401],
    ['token-invalido', 401],
    ['aluno', 403],
  ])('token %s recebe %i e não lê os pedidos', async (token, status) => {
    const res = await call(token);
    expect(res.status).toBe(status);
    expect(state.tablesRead).not.toContain('service_request');
  });

  it('administrador recebe a lista', async () => {
    const res = await call('adm');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.requestsByType.mentoria).toHaveLength(1);
    expect(body.requestsByType.imersao).toEqual([]);
  });
});

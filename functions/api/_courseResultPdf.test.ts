import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ tables: {} as Record<string, any[]>, authEmail: '' }));

// Banco em memória com os filtros usados aqui (ilike trata _ e % como curinga, como no Postgres).
const makeClient = vi.hoisted(() => () => ({
  auth: { getUser: async () => ({ data: { user: db.authEmail ? { email: db.authEmail } : null } }) },
  from: (table: string) => {
    const filters: Array<(r: any) => boolean> = [];
    let patch: any = null;
    const run = () => {
      const rows = (db.tables[table] ?? []).filter((r) => filters.every((f) => f(r)));
      if (patch) rows.forEach((r) => Object.assign(r, patch));
      return [...rows].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    };
    const like = (p: string) => new RegExp(`^${p.replace(/\\([\\%_])|([%_])|([.*+?^${}()|[\]])/g, (_m, esc, wild, special) => esc ?? (wild === '%' ? '.*' : wild === '_' ? '.' : `\\${special}`))}$`, 'i');
    const q: any = {
      select: () => q, order: () => q,
      update: (p: any) => { patch = p; return q; },
      eq: (k: string, v: any) => { filters.push((r) => r[k] === v); return q; },
      is: (k: string, v: any) => { filters.push((r) => (r[k] ?? null) === v); return q; },
      ilike: (k: string, v: string) => { filters.push((r) => like(v).test(r[k] ?? '')); return q; },
      limit: async (n: number) => ({ data: run().slice(0, n), error: null }),
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      then: (ok: any) => ok({ data: run(), error: null }),
    };
    return q;
  },
}));
vi.mock('@supabase/supabase-js', () => ({ createClient: makeClient }));

import { checkoutToken, deliverResultPdfWithCourse, revokeResultPdf } from './_courseResultPdf';
import { onRequest } from './course-result';

const T1 = '11111111-1111-4111-8111-111111111111';
const T2 = '22222222-2222-4222-8222-222222222222';
let mails: any[] = [];
const admin = makeClient();
const deliver = (email: string, purchase: any = {}) => deliverResultPdfWithCourse({
  admin, env: { RESEND_API_KEY: 'k' }, purchase, email, name: 'Ana Lima', transaction: 'HP1',
});
const call = async (method: string, body?: object, query = '') => {
  const res = await onRequest({
    request: new Request(`https://x.test/api/course-result${query}`, { method, headers: { authorization: 'Bearer j' }, body: body && JSON.stringify(body) }),
    env: { SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x', RESEND_API_KEY: 'k' },
  });
  return { status: res.status, ...(await res.json() as any) };
};

beforeEach(() => {
  mails = [];
  vi.stubGlobal('fetch', async (_u: string, init: any) => { mails.push(JSON.parse(init.body)); return new Response('{}'); });
  db.authEmail = 'ana@x.com';
  db.tables = {
    quiz_pdf: [{ result_token: T1, person_name: 'Ana', person_email: 'Ana@x.com', pdf_base64: 'JVBER1', scores_json: [], paid: false, created_at: '2026-01-01' }],
    quiz_response: [
      { result_token: T1, person_name: 'Ana', person_email: 'Ana@x.com', scores_json: { pastor: 40 }, top_dom: 'pastor', created_at: '2026-01-01' },
      { result_token: T2, person_name: 'Bia', person_email: 'b_a@x.com', scores_json: { mestre: 40 }, top_dom: 'mestre', created_at: '2026-01-02' },
    ],
    platform_enrollment: [{ user_email: 'ana@x.com', course_id: 'VIVA_CHAMADO', expires_at: null }],
  };
});

describe('PDF do resultado junto com o curso', () => {
  it('mesmo e-mail do teste: manda o PDF em anexo uma vez só', async () => {
    expect(await deliver('ana@x.com')).toBe('attached');
    expect(mails[0].to).toBe('ana@x.com');
    expect(mails[0].attachments[0].content).toBe('JVBER1');
    expect(db.tables.quiz_pdf[0]).toMatchObject({ paid: true, hotmart_transaction: 'HP1' });
    expect(await deliver('ana@x.com')).toBe('already_sent');
    expect(mails).toHaveLength(1);
  });
  it('e-mail diferente na Hotmart: o código do checkout acha o PDF e liga à conta de quem comprou', async () => {
    expect(await deliver('outro@y.com', { origin: { src: T1 } })).toBe('attached');
    expect(mails[0].to).toBe('outro@y.com');
    expect(db.tables.quiz_response[0].platform_user_email).toBe('outro@y.com');
  });
  it('sem teste: o e-mail explica como baixar', async () => {
    expect(await deliver('novo@y.com')).toBe('instructions');
    expect(mails[0].attachments).toBeUndefined();
    expect(mails[0].html).toContain('/curso/VIVA_CHAMADO/modulos');
  });
  it('"_" no e-mail não casa com o teste de outra pessoa', async () => {
    db.tables.quiz_pdf[0].person_email = 'axb@x.com';
    expect(await deliver('a_b@x.com')).toBe('instructions');
  });
  it('erro no envio não derruba a compra', async () => {
    vi.stubGlobal('fetch', async () => { throw new Error('fora do ar'); });
    expect(await deliver('ana@x.com')).toBe('failed');
  });
  it('reembolso do curso não mexe no PDF comprado à parte', async () => {
    Object.assign(db.tables.quiz_pdf[0], { paid: true, hotmart_transaction: 'PDF9', emailed_at: 'x' });
    await deliver('ana@x.com');
    await revokeResultPdf(admin, 'HP1');
    expect(db.tables.quiz_pdf[0].paid).toBe(true);
  });
  it('ignora src que não é código de resultado', () => {
    expect(checkoutToken({ tracking: { source: 'instagram' }, sck: T2 })).toBe(T2);
    expect(checkoutToken(undefined)).toBe('');
  });
});

describe('área do aluno', () => {
  it('sem matrícula ou vencida, não entrega', async () => {
    db.tables.platform_enrollment[0].expires_at = '2020-01-01';
    expect((await call('GET')).status).toBe(403);
    db.tables.platform_enrollment = [];
    expect((await call('GET')).status).toBe(403);
  });
  it('acha o teste pelo e-mail da conta', async () => {
    expect((await call('GET')).result.token).toBe(T1);
  });
  it('resultado do aparelho é só sugestão até o aluno confirmar', async () => {
    db.tables.quiz_response.shift();
    const r = await call('GET', undefined, `?token=${T2}`);
    expect([r.result, r.hint.token]).toEqual([null, T2]);
    expect((await call('POST', { token: T2 })).result.token).toBe(T2);
    expect((await call('GET')).result.token).toBe(T2);
  });
  it('quem já tem resultado não puxa o de outra pessoa', async () => {
    expect((await call('POST', { token: T2 })).result.token).toBe(T1);
    expect(db.tables.quiz_response[1].platform_user_email).toBeUndefined();
  });
  it('outro e-mail: o link vai para ele e a resposta não revela se existe teste', async () => {
    db.tables.quiz_response.shift();
    const found = await call('POST', { email: 'B_a@x.com' });
    const missing = await call('POST', { email: 'ninguem@x.com' });
    expect(found).toEqual(missing);
    expect(mails.map((m) => m.to)).toEqual(['b_a@x.com']);
    expect(mails[0].html).toContain(`resultado=${T2}`);
  });
});

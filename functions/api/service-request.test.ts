import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ inserts: [] as { table: string; row: any }[] }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
      insert: ([row]: any[]) => {
        db.inserts.push({ table, row });
        return { select: () => ({ single: async () => ({ data: { id: `${table}-1`, slug: row.slug, name: row.name }, error: null }) }) };
      },
    }),
  }),
}));

import { onRequest } from './service-request';

const env = { SUPABASE_URL: 'https://x.test', SUPABASE_SERVICE_ROLE_KEY: 'k', RESEND_API_KEY: 're_test' };
const contact = { name: 'Ana Souza', email: 'ana@x.test', phone: '81999990000' };
const post = (body: object) =>
  onRequest({ request: new Request('https://site.test/api/service-request', { method: 'POST', body: JSON.stringify(body) }), env });

let emails: any[];
beforeEach(() => {
  db.inserts = [];
  emails = [];
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    emails.push(JSON.parse(String(init.body)));
    return new Response('{}');
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('service-request', () => {
  it('mentoria online: sem igreja, com o valor e sem custo de viagem', async () => {
    const res = await post({ serviceType: 'mentoria', format: 'online', contact });
    expect(res.status).toBe(200);
    expect(db.inserts.map((i) => i.table)).toEqual(['service_request']);
    expect(db.inserts[0].row.church_id).toBeNull();
    const [toPerson, toSchool] = emails;
    expect(toPerson.to).toBe(contact.email);
    expect(toPerson.text).toContain('Valor: R$ 149,90');
    expect(toPerson.text).toContain('No online não há custo de viagem');
    expect(toPerson.text).toContain('https://go.hotmart.com/I109332674T');
    expect(toSchool.text).toContain('Confira lá se a compra foi feita');
    expect(toSchool.to).toBe('escolafiveone@gmail.com');
    expect(toSchool.text).not.toContain('Igreja:');
  });

  it('palestra presencial: cria a igreja sem contatos e avisa da viagem', async () => {
    const res = await post({ serviceType: 'palestra', format: 'presencial', city: 'Recife / PE', contact, church: { name: 'Igreja X' } });
    expect(res.status).toBe(200);
    const church = JSON.stringify(db.inserts.find((i) => i.table === 'church')!.row);
    expect(church).not.toContain(contact.email);
    expect(church).not.toContain(contact.phone);
    expect(emails[0].text).toContain('R$ 590');
    expect(emails[0].text).not.toContain('hotmart');
    expect(emails[0].text).toContain('custo da viagem até Recife / PE');
    expect(emails[1].text).toContain('/relatorio/');
  });

  it('imersão: valor a combinar em todo o e-mail', async () => {
    await post({ serviceType: 'imersao', format: 'online', contact, church: { name: 'Igreja X' } });
    expect(emails[0].subject).toContain('proposta');
    expect(emails[0].text).toContain('Valor: A combinar');
    expect(emails[0].text).not.toContain('R$');
  });

  it('mentoria presencial: não manda para a agenda da Hotmart', async () => {
    await post({ serviceType: 'mentoria', format: 'presencial', city: 'Recife / PE', contact });
    expect(emails[0].text).not.toContain('hotmart');
    expect(emails[0].text).toContain('custo da viagem até Recife / PE');
  });

  it.each([
    ['formato ausente', { serviceType: 'mentoria', contact }],
    ['presencial sem cidade', { serviceType: 'mentoria', format: 'presencial', contact }],
    ['palestra sem igreja', { serviceType: 'palestra', format: 'online', contact }],
    ['serviço inexistente', { serviceType: 'x', format: 'online', contact }],
  ])('%s: recusa sem gravar nem enviar', async (_n, body) => {
    expect((await post(body)).status).toBe(400);
    expect(db.inserts).toEqual([]);
    expect(emails).toEqual([]);
  });
});

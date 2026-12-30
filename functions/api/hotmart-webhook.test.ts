import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ products: [] as any[], users: [] as string[], purchases: [] as any[], enrollments: [] as any[], updates: [] as any[] }));

// Banco em memória que imita a regra real: gravar compra sem o usuário falha.
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { admin: { createUser: async () => ({ data: { user: { id: 'u' } }, error: null }), deleteUser: async () => ({}) } },
    from: (table: string) => {
      const filters: Array<(r: any) => boolean> = [];
      const rows = () => (table === 'platform_product' ? db.products
        : table === 'platform_user' ? db.users.map((email) => ({ email })) : []).filter((r) => filters.every((f) => f(r)));
      const q: any = {
        select: () => q,
        update: (row: any) => { if (table === 'platform_enrollment') db.updates.push(row); return q; },
        in: () => q,
        gt: () => q,
        is: () => q,
        eq: (k: string, v: any) => { filters.push((r) => r[k] === v); return q; },
        contains: (k: string, v: any[]) => { filters.push((r) => v.every((x) => r[k].includes(x))); return q; },
        maybeSingle: async () => ({ data: rows()[0] ?? null }),
        insert: async (row: any) => {
          if (table === 'platform_user') db.users.push(row.email);
          if (table === 'platform_purchase') {
            if (!db.users.includes(row.user_email)) return { error: { code: '23503', message: 'foreign key' } };
            if (db.purchases.some((p) => p.hotmart_transaction === row.hotmart_transaction)) return { error: { code: '23505', message: 'duplicate' } };
            db.purchases.push(row);
          }
          return { error: null };
        },
        upsert: async (list: any[]) => { db.enrollments.push(...list); return { error: null }; },
      };
      return q;
    },
  }),
}));

import { onRequest } from './hotmart-webhook';

const buy = (productId: number, transaction = 'HP1', orderDate?: number) => onRequest({
  request: new Request('https://x.test/api/hotmart-webhook', {
    method: 'POST',
    headers: { 'x-hotmart-hottok': 't' },
    body: JSON.stringify({
      event: 'PURCHASE_APPROVED',
      data: { buyer: { email: 'novo@example.com' }, product: { id: productId }, purchase: { transaction, price: { value: 39.9 }, order_date: orderDate } },
    }),
  }),
  env: { HOTMART_HOTTOK: 't', SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x' },
});

beforeEach(() => {
  db.products = [
    { id: 'apologetica', ministry_id: 'DESCOBERTA', hotmart_product_id: '1', hotmart_offer_codes: [], is_active: true },
    { id: 'viva', ministry_id: 'VIVA_CHAMADO', hotmart_product_id: '2', hotmart_offer_codes: [], is_active: true },
  ];
  db.users = []; db.purchases = []; db.enrollments = []; db.updates = [];
});

describe('hotmart-webhook', () => {
  it('compra do Viva por comprador novo: grava a compra e libera só esse curso', async () => {
    expect((await buy(2)).status).toBe(200);
    expect(db.purchases).toHaveLength(1);
    expect(db.enrollments.map((e) => e.course_id)).toEqual(['VIVA_CHAMADO']);
  });
  it('boleto pago depois guarda a data do pedido', async () => {
    const ordered = Date.now() - 3 * 86400000;
    await buy(2, 'HP2', ordered);
    expect(db.updates).toEqual([{ enrolled_at: new Date(ordered).toISOString() }]);
  });
  it('aviso repetido não duplica a compra', async () => {
    await buy(2);
    expect((await (await buy(2)).json() as any).alreadyProcessed).toBe(true);
    expect(db.purchases).toHaveLength(1);
  });
  it('produto desconhecido não libera curso, nem quando só há um produto ativo', async () => {
    db.products = [db.products[0]];
    expect((await buy(999)).status).toBe(422);
    expect(db.enrollments).toEqual([]);
  });
});

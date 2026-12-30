import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../shared/lib/supabaseClient', () => ({ supabase: {} }));
import { bonusState } from './courseBonus';

const release_at = '2027-02-10T12:00:00Z';
const t = new Date(release_at).getTime();

describe('situação do bônus', () => {
  it('antes da data fica agendado, mesmo com o arquivo enviado', () => {
    expect(bonusState({ release_at, file_path: 'x.pdf' }, t - 1)).toBe('scheduled');
  });
  it('na data, só libera se houver arquivo', () => {
    expect(bonusState({ release_at, file_path: null }, t)).toBe('preparing');
    expect(bonusState({ release_at, file_path: 'x.pdf' }, t)).toBe('ready');
  });
});

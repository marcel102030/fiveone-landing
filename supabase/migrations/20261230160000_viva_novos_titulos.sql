-- Novos títulos do "Viva o seu Chamado", definidos pelo Marcelo em 30/12/2026.
-- A divisão das aulas passa de 4/5/4/4/4 para 5/5/4/3/4; o calendário não muda.
-- A 4ª aula do módulo 4 vira a 5ª do módulo 1 (sem vídeo nem progresso de aluno).
update public.platform_lesson set id = 'viva-m1-l5', video_id = 'viva-m1-l5'
where id = 'viva-m4-l4';

update public.platform_module m set title = v.title
from (values
  ('viva-m1', 'Fundamentos: O caminho para o seu Chamado'),
  ('viva-m2', 'Identidade: O caminho para conhecer o seu dom'),
  ('viva-m3', 'Maturidade: O caminho para um dom saudável'),
  ('viva-m4', 'Prática: O caminho para viver o chamado no dia a dia'),
  ('viva-m5', 'Multiplicação: O caminho para formar outros')
) as v(id, title)
where m.id = v.id;

update public.platform_lesson l
set module_id = v.module_id, order_index = v.order_index, title = v.title, release_at = v.release_at
from (values
  ('viva-m1-l1', 'viva-m1', 0, 'Entendendo o que é chamado e propósito', '2027-02-10 09:00:00-03'::timestamptz),
  ('viva-m1-l2', 'viva-m1', 1, 'A relação da Trindade e os dons', '2027-02-10 09:00:00-03'::timestamptz),
  ('viva-m1-l3', 'viva-m1', 2, 'O propósito dos 5 Ministérios', '2027-02-10 09:00:00-03'::timestamptz),
  ('viva-m1-l4', 'viva-m1', 3, 'A imagem de Cristo e os 5 Ministérios', '2027-02-10 09:00:00-03'::timestamptz),
  ('viva-m1-l5', 'viva-m1', 4, 'Exercendo o sacerdócio a partir do meu chamado', '2027-02-10 09:00:00-03'::timestamptz),
  ('viva-m2-l1', 'viva-m2', 0, 'O ministério apostólico e o envio da Igreja', '2027-02-17 09:00:00-03'::timestamptz),
  ('viva-m2-l2', 'viva-m2', 1, 'O ministério profético e a fidelidade a Deus', '2027-02-24 09:00:00-03'::timestamptz),
  ('viva-m2-l3', 'viva-m2', 2, 'O ministério evangelístico e o anúncio das boas-novas', '2027-03-03 09:00:00-03'::timestamptz),
  ('viva-m2-l4', 'viva-m2', 3, 'O ministério pastoral e o cuidado do rebanho', '2027-03-10 09:00:00-03'::timestamptz),
  ('viva-m2-l5', 'viva-m2', 4, 'O ministério de mestre e a formação na Palavra', '2027-03-17 09:00:00-03'::timestamptz),
  ('viva-m3-l1', 'viva-m3', 0, 'Quando o dom opera na imaturidade', '2027-03-24 09:00:00-03'::timestamptz),
  ('viva-m3-l2', 'viva-m3', 1, 'Reconhecendo os pontos cegos do meu dom', '2027-03-31 09:00:00-03'::timestamptz),
  ('viva-m3-l3', 'viva-m3', 2, 'O processo de amadurecimento em cada ministério', '2027-04-07 09:00:00-03'::timestamptz),
  ('viva-m3-l4', 'viva-m3', 3, 'A dependência mútua entre os cinco ministérios', '2027-04-14 09:00:00-03'::timestamptz),
  ('viva-m4-l1', 'viva-m4', 0, 'Vivendo o chamado na família e nos relacionamentos', '2027-04-21 09:00:00-03'::timestamptz),
  ('viva-m4-l2', 'viva-m4', 1, 'Vivendo o chamado no trabalho e na sociedade', '2027-04-28 09:00:00-03'::timestamptz),
  ('viva-m4-l3', 'viva-m4', 2, 'Servindo com limites saudáveis', '2027-05-05 09:00:00-03'::timestamptz),
  ('viva-m5-l1', 'viva-m5', 0, 'Dom principal, dom secundário e as fases do chamado', '2027-05-12 09:00:00-03'::timestamptz),
  ('viva-m5-l2', 'viva-m5', 1, 'Disciplinas espirituais que fortalecem o chamado', '2027-05-19 09:00:00-03'::timestamptz),
  ('viva-m5-l3', 'viva-m5', 2, 'Formando e enviando outros no chamado deles', '2027-05-26 09:00:00-03'::timestamptz),
  ('viva-m5-l4', 'viva-m5', 3, 'Meu plano para os próximos 90 dias', '2027-06-02 09:00:00-03'::timestamptz)
) as v(id, module_id, order_index, title, release_at)
where l.id = v.id;

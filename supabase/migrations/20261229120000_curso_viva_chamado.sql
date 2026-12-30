-- Curso "Viva o seu Chamado": 5 módulos e 21 aulas, como na página de vendas.
-- Liberação: 5 aulas em 20/03/2027 às 9h (Brasília) e depois 1 por semana.
-- As aulas entram sem vídeo; o vídeo é preenchido no painel antes de cada data.
insert into public.platform_ministry (id, title, tagline, icon, focus_color, gradient) values
  ('VIVA_CHAMADO', 'Viva o seu Chamado', 'Descubra, desenvolva e viva o seu dom ministerial no dia a dia',
   '/assets/icons/default.svg', '#64ffda', 'linear-gradient(135deg, #0f172a, #64ffda44)')
on conflict (id) do nothing;

insert into public.platform_module (id, ministry_id, order_index, title, status) values
  ('viva-m1', 'VIVA_CHAMADO', 0, 'Fundamentos: os 5 Ministérios', 'published'),
  ('viva-m2', 'VIVA_CHAMADO', 1, 'Conheça cada dom a fundo', 'published'),
  ('viva-m3', 'VIVA_CHAMADO', 2, 'Imaturo × Maduro: a sombra de cada dom', 'published'),
  ('viva-m4', 'VIVA_CHAMADO', 3, 'Viva o seu dom no dia a dia', 'published'),
  ('viva-m5', 'VIVA_CHAMADO', 4, 'Desenvolva e multiplique', 'published')
on conflict (id) do nothing;

insert into public.platform_lesson (id, module_id, order_index, title, video_id, instructor, status, release_at) values
  ('viva-m1-l1', 'viva-m1', 0, 'O que é um dom ministerial (e o que não é)', 'viva-m1-l1', 'Marcelo Junior', 'scheduled', '2027-03-20 09:00:00-03'),
  ('viva-m1-l2', 'viva-m1', 1, 'Efésios 4.11-13: a base bíblica dos 5 dons', 'viva-m1-l2', 'Marcelo Junior', 'scheduled', '2027-03-20 09:00:00-03'),
  ('viva-m1-l3', 'viva-m1', 2, 'Por que a Igreja precisa dos cinco — juntos', 'viva-m1-l3', 'Marcelo Junior', 'scheduled', '2027-03-20 09:00:00-03'),
  ('viva-m1-l4', 'viva-m1', 3, 'Dom principal e secundário: como eles se combinam', 'viva-m1-l4', 'Marcelo Junior', 'scheduled', '2027-03-20 09:00:00-03'),
  ('viva-m2-l1', 'viva-m2', 0, 'Apóstolo: o pioneiro que abre caminhos', 'viva-m2-l1', 'Marcelo Junior', 'scheduled', '2027-03-20 09:00:00-03'),
  ('viva-m2-l2', 'viva-m2', 1, 'Profeta: o guardião da verdade', 'viva-m2-l2', 'Marcelo Junior', 'scheduled', '2027-03-27 09:00:00-03'),
  ('viva-m2-l3', 'viva-m2', 2, 'Evangelista: o coração que alcança', 'viva-m2-l3', 'Marcelo Junior', 'scheduled', '2027-04-03 09:00:00-03'),
  ('viva-m2-l4', 'viva-m2', 3, 'Pastor: o cuidador do rebanho', 'viva-m2-l4', 'Marcelo Junior', 'scheduled', '2027-04-10 09:00:00-03'),
  ('viva-m2-l5', 'viva-m2', 4, 'Mestre: o formador na Palavra', 'viva-m2-l5', 'Marcelo Junior', 'scheduled', '2027-04-17 09:00:00-03'),
  ('viva-m3-l1', 'viva-m3', 0, 'Como o seu dom pode operar de forma doentia', 'viva-m3-l1', 'Marcelo Junior', 'scheduled', '2027-04-24 09:00:00-03'),
  ('viva-m3-l2', 'viva-m3', 1, 'Os pontos cegos que sabotam o seu chamado', 'viva-m3-l2', 'Marcelo Junior', 'scheduled', '2027-05-01 09:00:00-03'),
  ('viva-m3-l3', 'viva-m3', 2, 'O caminho da maturidade em cada dom', 'viva-m3-l3', 'Marcelo Junior', 'scheduled', '2027-05-08 09:00:00-03'),
  ('viva-m3-l4', 'viva-m3', 3, 'Cercar-se de quem completa você', 'viva-m3-l4', 'Marcelo Junior', 'scheduled', '2027-05-15 09:00:00-03'),
  ('viva-m4-l1', 'viva-m4', 0, 'O seu dom na família e nos relacionamentos', 'viva-m4-l1', 'Marcelo Junior', 'scheduled', '2027-05-22 09:00:00-03'),
  ('viva-m4-l2', 'viva-m4', 1, 'O seu dom na igreja e no ministério', 'viva-m4-l2', 'Marcelo Junior', 'scheduled', '2027-05-29 09:00:00-03'),
  ('viva-m4-l3', 'viva-m4', 2, 'O seu dom no trabalho e no mundo', 'viva-m4-l3', 'Marcelo Junior', 'scheduled', '2027-06-05 09:00:00-03'),
  ('viva-m4-l4', 'viva-m4', 3, 'Servir sem se esgotar: limites saudáveis', 'viva-m4-l4', 'Marcelo Junior', 'scheduled', '2027-06-12 09:00:00-03'),
  ('viva-m5-l1', 'viva-m5', 0, 'Base × fase: dom permanente e dom de temporada', 'viva-m5-l1', 'Marcelo Junior', 'scheduled', '2027-06-19 09:00:00-03'),
  ('viva-m5-l2', 'viva-m5', 1, 'Como desenvolver o seu dom na prática', 'viva-m5-l2', 'Marcelo Junior', 'scheduled', '2027-06-26 09:00:00-03'),
  ('viva-m5-l3', 'viva-m5', 2, 'Formar e liberar outros no chamado deles', 'viva-m5-l3', 'Marcelo Junior', 'scheduled', '2027-07-03 09:00:00-03'),
  ('viva-m5-l4', 'viva-m5', 3, 'Seu plano dos próximos 90 dias', 'viva-m5-l4', 'Marcelo Junior', 'scheduled', '2027-07-10 09:00:00-03')
on conflict (id) do nothing;

-- Produto da Hotmart que libera o curso (id 9493961, ofertas de R$ 39,90 e de R$ 59,90).
insert into public.platform_product
  (id, title, description, ministry_id, price_cents, hotmart_product_id, hotmart_offer_codes, checkout_url, is_active) values
  ('viva-chamado', 'Viva o seu Chamado', 'Curso dos 5 Ministérios (pré-venda, lançamento em 20/03/2027)',
   'VIVA_CHAMADO', 3990, '9493961', array['z3t7m91u', '8hy1dwch'], 'https://pay.hotmart.com/Y109289455E', true)
on conflict (id) do nothing;

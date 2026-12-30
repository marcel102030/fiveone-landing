-- Lançamento antecipado de 20/03 para 10/02/2027: todas as aulas 38 dias antes
-- (5 em 10/02 às 9h de Brasília, depois 1 por semana às quartas, até 02/06).
update public.platform_lesson l
set release_at = l.release_at - interval '38 days'
from public.platform_module m
where m.id = l.module_id and m.ministry_id = 'VIVA_CHAMADO'
  and exists (select 1 from public.platform_lesson f
              where f.id = 'viva-m1-l1' and f.release_at = '2027-03-20 09:00:00-03');

update public.platform_product
set description = 'Curso dos 5 Ministérios (pré-venda, lançamento em 10/02/2027)'
where id = 'viva-chamado';

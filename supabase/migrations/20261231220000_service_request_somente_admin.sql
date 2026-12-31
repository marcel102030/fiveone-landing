-- A lista de pedidos (service_request) guarda nome, e-mail e telefone.
-- Antes, qualquer usuário logado, aluno incluído, podia ler e alterar.
drop policy if exists service_request_select_auth on public.service_request;
drop policy if exists service_request_update_auth on public.service_request;

create policy service_request_select_admin on public.service_request
  for select to authenticated
  using ((select public.is_platform_admin()));

create policy service_request_update_admin on public.service_request
  for update to authenticated
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()));

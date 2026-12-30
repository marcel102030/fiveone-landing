-- Entrega do "Viva o seu Chamado": acesso por 1 ano, livro bônus da pré-venda.
-- Tudo é por curso: quem não tem access_months continua com acesso sem prazo.

-- ── 1) Prazo de acesso ──────────────────────────────────────────────────────
alter table public.platform_ministry
  add column if not exists launch_at timestamptz,
  add column if not exists access_months integer check (access_months > 0);
alter table public.platform_enrollment
  add column if not exists expires_at timestamptz;

comment on column public.platform_ministry.launch_at is 'Abertura do curso. O prazo de quem compra antes conta a partir daqui.';
comment on column public.platform_ministry.access_months is 'Meses de acesso por matrícula. NULL = sem prazo.';
comment on column public.platform_enrollment.expires_at is 'Fim do acesso. NULL = sem prazo.';

update public.platform_ministry
set launch_at = '2027-02-10 09:00:00-03', access_months = 12
where id = 'VIVA_CHAMADO';

-- Fim do acesso: conta da matrícula ou do lançamento, o que vier depois.
create or replace function public.course_access_expiry(p_course_id text, p_start timestamptz)
returns timestamptz language sql stable set search_path to 'public' as $$
  select greatest(p_start, launch_at) + make_interval(months => access_months)
  from platform_ministry where id = p_course_id;
$$;

create or replace function public.tg_enrollment_set_expiry()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.expires_at is null then
    new.expires_at := course_access_expiry(new.course_id, coalesce(new.enrolled_at, now()));
  end if;
  return new;
end; $$;

drop trigger if exists trg_enrollment_set_expiry on public.platform_enrollment;
create trigger trg_enrollment_set_expiry before insert on public.platform_enrollment
  for each row execute function public.tg_enrollment_set_expiry();

update public.platform_enrollment
set expires_at = public.course_access_expiry(course_id, enrolled_at)
where course_id = 'VIVA_CHAMADO' and expires_at is null;

-- Compra nova de quem já tem matrícula (renovação) estende o prazo.
create or replace function public.tg_purchase_sync_enrollment()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare
  v_ministry text;
begin
  if new.product_id is null then return new; end if;
  select ministry_id into v_ministry from platform_product where id = new.product_id;
  if v_ministry is null then return new; end if;

  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    insert into platform_enrollment(user_email, course_id, enrolled_at)
    values (lower(new.user_email), v_ministry, coalesce(new.approved_at, now()))
    on conflict (user_email, course_id) do update
      set expires_at = greatest(platform_enrollment.expires_at, excluded.expires_at)
      where platform_enrollment.expires_at is not null;
  end if;

  if new.status in ('refunded','chargeback') and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    delete from platform_enrollment
    where lower(user_email) = lower(new.user_email)
      and course_id = v_ministry;
  end if;

  return new;
end; $$;

-- O painel apagava e recriava todas as matrículas, o que zeraria data e prazo.
create or replace function public.admin_set_user_enrollments(p_email text, p_course_ids text[])
returns void language plpgsql security definer set search_path to 'public' as $$
declare
  normalized_email text := lower(p_email);
begin
  if not public.is_platform_admin() then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  delete from public.platform_enrollment
  where user_email = normalized_email
    and course_id <> all (coalesce(p_course_ids, '{}'::text[]));

  insert into public.platform_enrollment (user_email, course_id, enrolled_at)
  select normalized_email, c, now()
  from unnest(coalesce(p_course_ids, '{}'::text[])) as c
  on conflict (user_email, course_id) do nothing;
end; $$;

-- Matrícula vencida deixa de ler módulos e aulas.
alter policy lesson_select_enrolled_or_admin on public.platform_lesson using (
  (select public.is_platform_admin()) or exists (
    select 1 from public.platform_module m
    join public.platform_enrollment e on e.course_id = m.ministry_id
      and e.user_email = (select auth.email())
      and (e.expires_at is null or e.expires_at > now())
    where m.id = platform_lesson.module_id));

alter policy module_select_enrolled_or_admin on public.platform_module using (
  (select public.is_platform_admin()) or exists (
    select 1 from public.platform_enrollment e
    where e.course_id = platform_module.ministry_id
      and e.user_email = (select auth.email())
      and (e.expires_at is null or e.expires_at > now())));

-- ── 2) Bônus de curso (Livro dos 5 Ministérios) ─────────────────────────────
create table if not exists public.platform_course_bonus (
  id text primary key,
  course_id text not null references public.platform_ministry(id) on delete cascade,
  title text not null,
  description text,
  file_path text,
  file_name text,
  release_at timestamptz not null,
  enrolled_before timestamptz,
  updated_at timestamptz not null default now()
);
comment on column public.platform_course_bonus.enrolled_before is 'Só para quem se matriculou antes desta data (pré-venda). NULL = todos do curso.';
alter table public.platform_course_bonus enable row level security;
revoke all on public.platform_course_bonus from anon;
grant select, update on public.platform_course_bonus to authenticated;

create or replace function public.has_course_bonus(p_bonus_id text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from platform_course_bonus b
    join platform_enrollment e on e.course_id = b.course_id
    where b.id = p_bonus_id
      and e.user_email = lower(auth.email())
      and (e.expires_at is null or e.expires_at > now())
      and (b.enrolled_before is null or e.enrolled_at < b.enrolled_before));
$$;

create or replace function public.can_read_course_bonus_file(p_path text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.is_platform_admin() or exists (
    select 1 from platform_course_bonus b
    where b.file_path = p_path and now() >= b.release_at and public.has_course_bonus(b.id));
$$;

create policy course_bonus_select on public.platform_course_bonus for select to authenticated
  using ((select public.is_platform_admin()) or public.has_course_bonus(id));
create policy course_bonus_admin_update on public.platform_course_bonus for update to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));

insert into public.platform_course_bonus (id, course_id, title, description, release_at, enrolled_before) values
  ('viva-livro-5-ministerios', 'VIVA_CHAMADO', 'Livro dos 5 Ministérios', 'Bônus de quem comprou na pré-venda.',
   '2027-02-10 09:00:00-03', '2027-02-10 09:00:00-03')
on conflict (id) do nothing;

-- Arquivos em bucket privado. As políticas "restrictive" valem só para ele: sem
-- elas, as políticas públicas que já existem em storage.objects abririam o livro.
insert into storage.buckets (id, name, public, allowed_mime_types)
values ('course-bonus', 'course-bonus', false, array['application/pdf', 'application/epub+zip'])
on conflict (id) do nothing;

create policy "course-bonus read" on storage.objects for select to authenticated
  using (bucket_id = 'course-bonus' and public.can_read_course_bonus_file(name));
create policy "course-bonus admin write" on storage.objects for all to authenticated
  using (bucket_id = 'course-bonus' and (select public.is_platform_admin()))
  with check (bucket_id = 'course-bonus' and (select public.is_platform_admin()));
create policy "course-bonus guard read" on storage.objects as restrictive for select to public
  using (bucket_id <> 'course-bonus' or public.can_read_course_bonus_file(name));
create policy "course-bonus guard insert" on storage.objects as restrictive for insert to public
  with check (bucket_id <> 'course-bonus' or (select public.is_platform_admin()));
create policy "course-bonus guard update" on storage.objects as restrictive for update to public
  using (bucket_id <> 'course-bonus' or (select public.is_platform_admin()))
  with check (bucket_id <> 'course-bonus' or (select public.is_platform_admin()));
create policy "course-bonus guard delete" on storage.objects as restrictive for delete to public
  using (bucket_id <> 'course-bonus' or (select public.is_platform_admin()));

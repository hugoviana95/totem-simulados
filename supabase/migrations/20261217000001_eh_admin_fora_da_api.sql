-- Tira eh_admin() do schema exposto pela API (/rest/v1/rpc); só as políticas usam.
create schema if not exists privado;
grant usage on schema privado to authenticated;

create or replace function privado.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin'
  );
$$;

revoke execute on function privado.eh_admin() from public, anon;
grant execute on function privado.eh_admin() to authenticated;

drop policy "ver o próprio perfil ou admin vê todos" on public.perfis;
create policy "ver o próprio perfil ou admin vê todos"
  on public.perfis for select
  to authenticated
  using (id = (select auth.uid()) or (select privado.eh_admin()));

drop function public.eh_admin();

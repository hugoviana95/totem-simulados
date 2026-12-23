-- Concurso (cargo) que o aluno está estudando: o painel mostra só os simulados dele.
-- Aditiva: uma coluna nova, nula por padrão, e uma RPC para o próprio aluno gravar.
alter table public.perfis
  add column if not exists cargo_alvo text references public.cargos(id) on delete set null;

create or replace function public.definir_cargo_alvo(p_cargo text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'não autenticado';
  end if;
  if p_cargo is not null and not exists (select 1 from cargos where id = p_cargo) then
    raise exception 'concurso desconhecido';
  end if;
  update perfis set cargo_alvo = p_cargo where id = auth.uid();
end;
$$;

revoke all on function public.definir_cargo_alvo(text) from public, anon;
grant execute on function public.definir_cargo_alvo(text) to authenticated;

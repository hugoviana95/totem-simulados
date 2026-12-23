-- Primeiro simulado grátis (Hugo, 22/12/2026): cada conta tem UM simulado grátis, que é o
-- primeiro simulado (o mais antigo publicado) do cargo que a pessoa escolher. Quem troca de
-- concurso depois não ganha outro. Substitui o teste genérico de 20 questões (simulados.exemplo).
-- Só acrescenta funções; liberar_simulado (usada pela produção) não muda.

-- O simulado é o primeiro publicado (não exemplo) do seu cargo?
create or replace function privado.eh_primeiro_do_cargo(p_simulado text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.simulados s
    where s.id = p_simulado and s.publicado and not s.exemplo and s.cargo_id is not null
      and s.id = (
        select s2.id from public.simulados s2
        where s2.cargo_id = s.cargo_id and s2.publicado and not s2.exemplo
        order by s2.criado_em, s2.id
        limit 1
      )
  );
$$;
revoke execute on function privado.eh_primeiro_do_cargo(text) from public, anon, authenticated;

-- A conta ainda não usou o grátis? (acesso 'gratis' em simulado que não é o exemplo genérico)
create or replace function public.gratis_disponivel()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and not exists (
    select 1 from public.acessos a
    join public.simulados s on s.id = a.simulado_id
    where a.usuario_id = auth.uid() and a.origem = 'gratis' and not s.exemplo
  );
$$;
revoke execute on function public.gratis_disponivel() from public, anon;
grant execute on function public.gratis_disponivel() to authenticated;

-- Libera o simulado como o grátis da conta, se for o primeiro do cargo e o grátis ainda não foi usado.
-- Devolve true quando a pessoa tem acesso ao final (novo ou já existente).
create or replace function public.resgatar_primeiro_gratis(p_simulado text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'login_necessario' using errcode = '28000';
  end if;
  if exists (select 1 from public.acessos where usuario_id = v_uid and simulado_id = p_simulado) then
    return true;
  end if;
  if not privado.eh_primeiro_do_cargo(p_simulado) or not public.gratis_disponivel() then
    return false;
  end if;
  -- Trava por usuário: duas abas ao mesmo tempo não ganham dois grátis.
  perform pg_advisory_xact_lock(hashtext('gratis:' || v_uid::text));
  if not public.gratis_disponivel() then
    return false;
  end if;
  insert into public.acessos (usuario_id, simulado_id, origem) values (v_uid, p_simulado, 'gratis')
  on conflict do nothing;
  return true;
end;
$$;
revoke execute on function public.resgatar_primeiro_gratis(text) from public, anon;
grant execute on function public.resgatar_primeiro_gratis(text) to authenticated;

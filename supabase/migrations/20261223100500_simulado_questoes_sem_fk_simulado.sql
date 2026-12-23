-- A FK simulado_questoes.simulado_id criou um segundo caminho questoes↔simulados e o PostgREST passou a
-- recusar embeds como questoes ( simulados (...) ) ("more than one relationship"), inclusive no código da produção.
-- Troca a FK por triggers equivalentes (confere o simulado ao ligar; apaga as ligações quando o simulado some).
-- Nenhum dado é apagado.
alter table public.simulado_questoes drop constraint if exists simulado_questoes_simulado_id_fkey;

create or replace function privado.conferir_simulado_da_ligacao()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.simulados where id = new.simulado_id) then
    raise exception 'simulado % não existe', new.simulado_id using errcode = '23503';
  end if;
  return new;
end;
$$;
drop trigger if exists simulado_questoes_conferir on public.simulado_questoes;
create trigger simulado_questoes_conferir before insert or update of simulado_id on public.simulado_questoes
for each row execute function privado.conferir_simulado_da_ligacao();

create or replace function privado.apagar_ligacoes_do_simulado()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.simulado_questoes where simulado_id = old.id;
  return old;
end;
$$;
drop trigger if exists simulados_apagar_ligacoes on public.simulados;
create trigger simulados_apagar_ligacoes after delete on public.simulados
for each row execute function privado.apagar_ligacoes_do_simulado();

notify pgrst, 'reload schema';

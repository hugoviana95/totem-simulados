-- Sair da prova no meio descarta a tentativa em andamento (decisão do Hugo, 17/12).
-- Apaga só a tentativa aberta do próprio aluno; as respostas saem em cascata.
-- O acesso ao simulado (acessos) continua: refazer não gasta crédito de novo.
create or replace function public.descartar_tentativa(p_tentativa uuid)
returns void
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
  delete from public.tentativas
  where id = p_tentativa and usuario_id = v_uid and entregue_em is null;
end;
$$;

revoke execute on function public.descartar_tentativa(uuid) from public, anon;
grant execute on function public.descartar_tentativa(uuid) to authenticated;

-- O aluno não fica mais vinculado a um edital: remove perfis.edital_alvo.

-- Trigger de cadastro deixa de gravar o edital.
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, email, nome, whatsapp, aceita_avisos)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'nome', ''),
    nullif(new.raw_user_meta_data ->> 'whatsapp', ''),
    coalesce((new.raw_user_meta_data ->> 'avisos')::boolean, true)
  );
  return new;
end;
$$;

revoke execute on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

-- O grant de update na coluna sai junto com ela.
alter table public.perfis drop column edital_alvo;

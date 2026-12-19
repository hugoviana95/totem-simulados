-- Login com Google: o Google manda o nome em full_name/name (o cadastro por e-mail manda em nome).
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  insert into public.perfis (id, email, nome, whatsapp, aceita_avisos)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), nullif(new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'name', '')),
    nullif(new.raw_user_meta_data ->> 'whatsapp', ''),
    coalesce((new.raw_user_meta_data ->> 'avisos')::boolean, true)
  );
  return new;
end;
$function$;

-- Duas etapas também no banco: privado.eh_admin() só vale com sessão aal2 (código do aplicativo autenticador).
-- Sem o código, a conta de admin vê só o que é dela, como um aluno. Aplicada em 28/12/2026 com ok do Hugo.
-- Para voltar atrás (se o admin perder o acesso e precisar das telas antes de recadastrar o aplicativo):
--   create or replace function privado.eh_admin() returns boolean language sql stable security definer set search_path to '' as $$
--     select exists (select 1 from public.perfis where id = (select auth.uid()) and papel = 'admin');
--   $$;
create or replace function privado.eh_admin() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.perfis where id = (select auth.uid()) and papel = 'admin')
     and coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2';
$$;
comment on function privado.eh_admin() is 'Admin com duas etapas nesta sessão (papel admin + JWT aal2). Sem o código, o admin vê só o que é dele, como um aluno.';

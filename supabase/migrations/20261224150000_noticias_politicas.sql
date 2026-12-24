-- Corrige a leitura de noticias: o anon não pode executar privado.eh_admin(),
-- então a política única dava "permission denied" para todos. Agora são duas:
-- publicadas para todos; rascunhos só para o admin logado.
drop policy "noticias: publicadas para todos, rascunhos só admin" on public.noticias;

create policy "noticias: publicadas para todos"
  on public.noticias for select to anon, authenticated
  using (publicada);

create policy "noticias: rascunhos para o admin"
  on public.noticias for select to authenticated
  using ((select privado.eh_admin()));

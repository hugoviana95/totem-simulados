-- Matéria nova da lista oficial (pedido do Hugo, 19/12): edital PM BA Soldado (IBFC).
insert into public.disciplinas (id, nome, apelidos) values
  ('igualdade-racial-genero', 'Igualdade Racial e de Gênero', array['Igualdade Racial', 'Igualdade de Gênero', 'Estatuto da Igualdade Racial']::text[])
on conflict (id) do update set nome = excluded.nome, apelidos = excluded.apelidos;

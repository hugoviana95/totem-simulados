-- Lista de concursos da página inicial.
-- Aparece na página inicial o concurso que tem simulado publicado
-- ou que foi marcado como visível (para anunciar um concurso "em breve").

alter table public.concursos add column visivel boolean not null default false;

comment on column public.concursos.visivel is
  'Mostrar na página inicial mesmo sem simulado publicado (aparece como "em breve").';

-- Os dois concursos que a página inicial já anunciava como exemplo.
insert into public.concursos (id, orgao, orgao_curto, cargo_id, cargo, banca_id, uf, ano, situacao, data_prova, formato, visivel) values
  ('gm-campinas-2027', 'Guarda Municipal de Campinas', 'GM Campinas', 'guarda-municipal', 'Guarda Municipal', 'vunesp',
   'SP', 2027, 'aberto', '2027-03-21', '60 questões de A a E', true),
  ('pm-sp-2027', 'Polícia Militar de SP', 'PM SP', 'soldado', 'Soldado', 'vunesp',
   'SP', 2027, 'previsto', '2027-02-28', null, true)
on conflict (id) do nothing;

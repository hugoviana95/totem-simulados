-- Nome curto do órgão (como o site mostra: "PM SP", "PC PE", "Polícia Penal PE") passa a vir da tabela orgaos.
-- concursos.orgao_curto fica só como reserva para concurso sem orgao_id. Aditiva: nada é apagado.
alter table public.orgaos add column if not exists nome_curto text;

update public.orgaos o set nome_curto = c.orgao_curto
from (select distinct on (orgao_id) orgao_id, orgao_curto from public.concursos where orgao_id is not null order by orgao_id, criado_em) c
where c.orgao_id = o.id and o.nome_curto is null;

notify pgrst, 'reload schema';

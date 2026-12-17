-- Hugo (17/12/2026): por enquanto, sem concursos de guarda municipal no site.
-- Apaga os concursos de guarda municipal que ainda não têm simulado.
delete from public.concursos c
where c.id like 'gm-%'
  and not exists (select 1 from public.simulados s where s.concurso_id = c.id);

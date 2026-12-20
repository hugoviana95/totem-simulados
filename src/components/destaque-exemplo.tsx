import type { Simulado } from "@/lib/dados";
import { BotaoLink, Etiqueta } from "./ui";

/**
 * Chamada para o simulado de exemplo grátis (simulados.exemplo): o mesmo para todo mundo
 * que quer testar a plataforma. Aparece na página inicial, em /simulados e no painel de quem não começou nada.
 */
export function DestaqueExemplo({ simulado, feito = false }: { simulado: Simulado; feito?: boolean }) {
  const questoes = simulado.materias.reduce((t, m) => t + m.questoes, 0);
  const detalhes = [questoes ? `${questoes} questões` : null, `${simulado.duracaoMin} min`, "gabarito comentado", "desempenho por matéria"]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-xl border border-accent/50 bg-linear-to-br from-accent/15 via-surface to-surface p-6">
      <div className="flex max-w-[560px] flex-col gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <Etiqueta tom="ok">GRÁTIS</Etiqueta>
          <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Simulado de exemplo</span>
        </span>
        <h2 className="text-xl font-semibold">{feito ? "Quer fazer o simulado de exemplo de novo?" : "Teste a plataforma antes de comprar"}</h2>
        <p className="text-sm text-muted">
          {simulado.titulo}: {detalhes}. É só criar a conta.
        </p>
      </div>
      <BotaoLink href={`/simulados/${simulado.id}`} tamanho="lg">
        {feito ? "Refazer o exemplo" : "Fazer o simulado grátis"}
      </BotaoLink>
    </div>
  );
}

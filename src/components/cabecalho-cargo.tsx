import type { ReactNode } from "react";
import { Badge } from "@/components/shadcn/badge";
import { Card } from "@/components/shadcn/card";
import { rotuloStatus, type StatusCertame } from "@/lib/dados";

type Cargo = { cargo: string; banca: string; uf: string; dataProva: string; situacao: "aberto" | "previsto" | "encerrado"; status?: StatusCertame };

/** Etiqueta do status do certame: lima quando o edital saiu, âmbar antes disso. */
export function EtiquetaStatus({ cargo }: { cargo: Pick<Cargo, "status" | "situacao"> }) {
  const publicado = cargo.status ? cargo.status === "edital_publicado" : cargo.situacao === "aberto";
  return (
    <Badge variant="outline" className={`whitespace-nowrap ${publicado ? "border-ok/40 text-ok" : "border-warn/40 text-warn"}`}>
      {rotuloStatus(cargo)}
    </Badge>
  );
}

/**
 * Bloco do cargo: título e status na mesma linha (no celular, o status desce), uma linha de detalhes
 * só com o que existe e, embaixo, a ação. Mesmo formato em todas as telas que listam cargos.
 */
export function CabecalhoCargo({ cargo, titulo, acao }: { cargo: Cargo; titulo?: ReactNode; acao?: ReactNode }) {
  const detalhes = [cargo.banca, cargo.uf, cargo.dataProva !== "a definir" ? `Prova em ${cargo.dataProva}` : "Prova a definir"].filter(Boolean);
  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <h2 className="text-xl leading-tight font-semibold">{titulo ?? cargo.cargo}</h2>
        <span className="self-start">
          <EtiquetaStatus cargo={cargo} />
        </span>
      </div>
      <p className="-mt-2 text-sm text-muted">{detalhes.join(" · ")}</p>
      {acao && <div className="flex flex-wrap items-center gap-3">{acao}</div>}
    </Card>
  );
}

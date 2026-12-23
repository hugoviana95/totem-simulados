import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Card } from "@/components/shadcn/card";
import { EM_DESENVOLVIMENTO, type StatusCertame } from "@/lib/dados";

type Cargo = {
  cargo: string;
  banca: string;
  dataProva: string;
  situacao: "aberto" | "previsto" | "encerrado";
  status?: StatusCertame;
  vagas?: number;
};

/** Status do certame sem status gravado: cai na situação antiga. */
function statusDe(c: Pick<Cargo, "status" | "situacao">): StatusCertame {
  return c.status ?? (c.situacao === "previsto" ? "autorizado" : "edital_publicado");
}

const ROTULO: Record<StatusCertame, string> = { autorizado: "Autorizado", banca_contratada: "Banca contratada", edital_publicado: "Edital publicado" };
// Família roxa do --tag; a força da cor indica o estágio (spec do Design, 23/12).
const ESTILO: Record<StatusCertame, string> = {
  autorizado: "border-line bg-transparent text-muted",
  banca_contratada: "border-transparent bg-tag-soft text-tag-text",
  edital_publicado: "border-transparent bg-tag text-white",
};

export function EtiquetaStatus({ cargo }: { cargo: Pick<Cargo, "status" | "situacao"> }) {
  const s = statusDe(cargo);
  return (
    <Badge variant="outline" className={`rounded-md text-xs font-medium whitespace-nowrap ${ESTILO[s]}`}>
      {ROTULO[s]}
    </Badge>
  );
}

/**
 * Bloco do cargo: cargo e status na linha 1 (no celular o status desce), detalhes só com o que existe na linha 2,
 * e na linha 3 o botão e a contagem de simulados (ou o aviso de em desenvolvimento).
 */
export function CabecalhoCargo({
  cargo,
  titulo,
  href,
  rotuloAcao = "Estudar para este concurso",
  simulados,
  extra,
}: {
  cargo: Cargo;
  titulo?: ReactNode;
  href?: string;
  rotuloAcao?: string;
  simulados?: number;
  extra?: ReactNode;
}) {
  const autorizado = statusDe(cargo) === "autorizado";
  const detalhes = autorizado
    ? ["Banca a definir", "prova a definir"]
    : [
        cargo.banca ? `Banca ${cargo.banca}` : null,
        cargo.dataProva !== "a definir" ? `Prova ${cargo.dataProva}` : null,
        cargo.vagas ? `${cargo.vagas.toLocaleString("pt-BR")} vagas` : null,
      ].filter(Boolean);
  return (
    <Card className="gap-4 border-line bg-surface p-5 shadow-none sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <h2 className="text-xl leading-tight font-semibold">{titulo ?? cargo.cargo}</h2>
        <span className="self-start">
          <EtiquetaStatus cargo={cargo} />
        </span>
      </div>
      {detalhes.length > 0 && (
        <p className="text-sm text-muted">
          {detalhes.map((d, i) => (
            <span key={i} className="whitespace-nowrap">
              {i > 0 && " · "}
              {d}
            </span>
          ))}
        </p>
      )}
      {(href || simulados != null || extra) && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {href && (
            <Button asChild variant="outline" size="sm">
              {/* Sem prefetch: o link grava o concurso na conta, só com clique. */}
              <Link href={href} prefetch={false}>
                {rotuloAcao}
              </Link>
            </Button>
          )}
          {simulados != null && (
            <span className="text-sm text-muted tabular-nums">
              {simulados > 0 ? `${simulados} ${simulados === 1 ? "simulado" : "simulados"}` : EM_DESENVOLVIMENTO}
            </span>
          )}
          {extra}
        </div>
      )}
    </Card>
  );
}

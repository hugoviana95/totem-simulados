import { Badge } from "@/components/shadcn/badge";
import type { Edital, StatusCertame } from "@/lib/dados";

type ComStatus = Pick<Edital, "status" | "situacao"> & Partial<Pick<Edital, "etiqueta">>;

/** Status do certame sem status gravado: cai na situação antiga. */
export function statusDe(c: ComStatus): StatusCertame {
  return c.status ?? (c.situacao === "previsto" ? "autorizado" : "edital_publicado");
}

const ROTULO: Record<StatusCertame, string> = { autorizado: "Autorizado", banca_contratada: "Banca contratada", edital_publicado: "Edital publicado" };
// Família roxa do --tag; a força da cor indica o estágio (spec do Design, 23/12).
const ESTILO: Record<StatusCertame, string> = {
  autorizado: "border-line bg-transparent text-muted",
  banca_contratada: "border-transparent bg-tag-soft text-tag-text",
  edital_publicado: "border-transparent bg-tag text-white",
};

export function EtiquetaStatus({ cargo }: { cargo: ComStatus }) {
  const s = statusDe(cargo);
  // Exceção do Hugo (29/12): concurso sem autorização com simulados do último edital mostra o texto gravado no banco.
  if (cargo.etiqueta)
    return (
      <Badge variant="outline" className={`rounded-md text-xs font-medium whitespace-nowrap ${ESTILO.autorizado}`}>
        {cargo.etiqueta}
      </Badge>
    );
  return (
    <Badge variant="outline" className={`rounded-md text-xs font-medium whitespace-nowrap ${ESTILO[s]}`}>
      {ROTULO[s]}
    </Badge>
  );
}


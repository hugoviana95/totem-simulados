import Link from "next/link";
import { dataNoticia, type Noticia } from "@/lib/noticias";
import { Cartao, Etiqueta } from "./ui";

/** Cartão de notícia da lista e das relacionadas: órgão, título, resumo e data. */
export function CartaoNoticia({ n, titulo: Titulo = "h3" }: { n: Noticia; titulo?: "h2" | "h3" }) {
  return (
    <Cartao className="h-full transition-colors hover:bg-line/40">
      <Link href={`/noticias/${n.slug}`} className="flex h-full flex-col gap-3 p-6">
        <span className="flex flex-wrap items-center gap-2">
          <Etiqueta tom="accent">{n.orgaoCurto}</Etiqueta>
          {!n.publicada && <Etiqueta tom="warn">RASCUNHO</Etiqueta>}
        </span>
        <Titulo className="text-lg leading-snug font-semibold">{n.titulo}</Titulo>
        <p className="line-clamp-3 text-sm text-muted">{n.resumo}</p>
        <span className="mt-auto text-sm text-muted tabular-nums">
          {n.publicadaEm ? (
            <>
              Publicada em <time dateTime={n.publicadaEm}>{dataNoticia(n.publicadaEm)}</time>
            </>
          ) : (
            "Não publicada (só você vê)"
          )}
        </span>
      </Link>
    </Cartao>
  );
}

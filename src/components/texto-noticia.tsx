import type { ReactNode } from "react";

/**
 * Mostra o corpo de uma notícia, escrito num Markdown simples:
 * "## título", "### subtítulo", listas com "- ", parágrafos, **negrito**, *itálico* e [link](https://...).
 * Monta elementos React (nada de HTML cru), então o texto nunca injeta código na página.
 */

function inline(texto: string, chave: string): ReactNode[] {
  const partes: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(texto))) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index));
    const k = `${chave}-${i++}`;
    if (m[1] != null) partes.push(<strong key={k} className="font-semibold">{inline(m[1], k)}</strong>);
    else if (m[2] != null) partes.push(<em key={k}>{inline(m[2], k)}</em>);
    else
      partes.push(
        <a key={k} href={m[4]} target="_blank" rel="noopener noreferrer" className="font-medium text-grafico-texto underline">
          {m[3]}
        </a>,
      );
    ultimo = re.lastIndex;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return partes;
}

export function TextoNoticia({ markdown }: { markdown: string }) {
  const blocos: ReactNode[] = [];
  const linhas = markdown.replace(/\r/g, "").split("\n");
  let paragrafo: string[] = [];
  let lista: string[] = [];

  const fecharParagrafo = () => {
    if (!paragrafo.length) return;
    const k = `p${blocos.length}`;
    blocos.push(<p key={k}>{inline(paragrafo.join(" "), k)}</p>);
    paragrafo = [];
  };
  const fecharLista = () => {
    if (!lista.length) return;
    const k = `l${blocos.length}`;
    blocos.push(
      <ul key={k} className="flex list-disc flex-col gap-1.5 pl-5">
        {lista.map((item, i) => (
          <li key={i}>{inline(item, `${k}-${i}`)}</li>
        ))}
      </ul>,
    );
    lista = [];
  };

  for (const bruta of linhas) {
    const linha = bruta.trim();
    if (!linha) {
      fecharParagrafo();
      fecharLista();
    } else if (linha.startsWith("### ")) {
      fecharParagrafo();
      fecharLista();
      blocos.push(<h3 key={`h${blocos.length}`} className="pt-2 text-lg font-semibold">{linha.slice(4)}</h3>);
    } else if (linha.startsWith("## ")) {
      fecharParagrafo();
      fecharLista();
      blocos.push(<h2 key={`h${blocos.length}`} className="pt-4 text-xl leading-tight font-semibold sm:text-2xl">{linha.slice(3)}</h2>);
    } else if (linha.startsWith("- ")) {
      fecharParagrafo();
      lista.push(linha.slice(2));
    } else {
      fecharLista();
      paragrafo.push(linha);
    }
  }
  fecharParagrafo();
  fecharLista();
  return <div className="flex flex-col gap-4 text-base leading-relaxed">{blocos}</div>;
}

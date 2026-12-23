import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoLista } from "@/components/carregando";
import { Toaster } from "@/components/shadcn/sonner";
import { Cartao, Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { candidatas } from "./candidatas";
import { EditorReceita } from "./editor";
import type { ItemReceita } from "./regras";

export const metadata: Metadata = { title: "Montar simulados" };

async function Conteudo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await exigirAdmin();
  const sp = await searchParams;
  const db = criarClienteAdmin();
  if (!db) return <p className="text-sm text-warn">Falta a SUPABASE_SECRET_KEY no servidor.</p>;
  const cargoId = typeof sp.cargo === "string" ? sp.cargo : "";

  const { data: cargos } = await db.from("cargos").select("id, nome, concursos ( orgao_curto )").order("id");
  const lista = (cargos ?? []).map((c) => ({
    id: c.id as string,
    nome: `${(c.concursos as unknown as { orgao_curto: string } | null)?.orgao_curto ?? ""} · ${c.nome as string}`,
  }));

  if (!cargoId)
    return (
      <Cartao className="flex flex-col p-2">
        {lista.map((c) => (
          <Link key={c.id} href={`?cargo=${c.id}`} className="rounded-lg px-3 py-2.5 text-sm hover:bg-line">
            {c.nome}
          </Link>
        ))}
      </Cartao>
    );

  const [{ data: rec }, { data: disciplinas }, { data: sims }, todas] = await Promise.all([
    db.from("receitas").select("banca, uf, itens").eq("cargo_id", cargoId).maybeSingle(),
    db.from("disciplinas").select("id, nome").order("nome"),
    db.from("simulados").select("id, titulo, duracao_min, publicado").eq("cargo_id", cargoId).order("criado_em"),
    candidatas(db),
  ]);
  const cargo = lista.find((c) => c.id === cargoId);
  return (
    <>
      <div className="flex flex-col gap-1">
        <Link href="/admin/montagem" className="text-sm text-muted hover:underline">← Todos os cargos</Link>
        <h2 className="text-xl font-semibold">{cargo?.nome ?? cargoId}</h2>
        <p className="text-sm text-muted">
          Simulados deste cargo: {(sims ?? []).map((s) => `${s.titulo}${s.publicado ? "" : " (rascunho)"}`).join(", ") || "nenhum"} · {todas.length} questões aprovadas no banco.
        </p>
      </div>
      <EditorReceita
        receita={{ cargo_id: cargoId, banca: rec?.banca ?? "", uf: rec?.uf ?? "", itens: (rec?.itens as ItemReceita[]) ?? [] }}
        disciplinas={(disciplinas ?? []) as { id: string; nome: string }[]}
        candidatas={todas}
        duracaoPadrao={(sims ?? []).at(-1)?.duracao_min ?? 240}
      />
    </>
  );
}

export default function MontagemPage({ searchParams }: PageProps<"/admin/montagem">) {
  return (
    <main>
      <Toaster position="top-center" />
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[32px] font-bold tracking-tight">Montar simulados</h1>
          <p className="text-sm text-muted">
            Cada cargo tem uma receita: quantas questões de cada matéria e dificuldade. O simulado é montado com questões aprovadas do banco e fica igual para todos.
          </p>
          <p className="text-sm text-warn">
            Por enquanto, simulado montado fica em rascunho: o botão Publicar não funciona para ele até esta versão do site ir para a produção.
          </p>
        </div>
        <Suspense fallback={<EsqueletoLista />}>
          <Conteudo searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  );
}

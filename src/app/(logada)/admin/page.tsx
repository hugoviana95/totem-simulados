import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { EsqueletoLista } from "@/components/carregando";
import { UserRound } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { BuscaAluno } from "./busca-aluno";

export const metadata: Metadata = { title: "Administração" };

type Perfil = { id: string; nome: string | null; email: string | null; papel: string; criado_em: string };

const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

/** Tira da busca o que mexe com o filtro do PostgREST (vírgula, parênteses, curingas). */
function limparBusca(q: string) {
  return q
    .replace(/[,()*%\\:"]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

async function Conteudo({ busca }: { busca: Promise<string> }) {
  const admin = await exigirAdmin();
  const supabase = await criarClienteServidor();
  const q = limparBusca(await busca);
  let consulta = supabase
    .from("perfis")
    .select("id, nome, email, papel, criado_em", { count: "exact" })
    .order("criado_em", { ascending: false })
    .limit(50);
  if (q) consulta = consulta.or(`nome.ilike.*${q}*,email.ilike.*${q}*`);
  const { data: perfis, count } = await consulta;
  const lista = (perfis ?? []) as Perfil[];
  const { count: totalContas } = q ? await supabase.from("perfis").select("id", { count: "exact", head: true }) : { count };
  // Pedidos de simulado extra ("Quero mais um simulado deste concurso"), por cargo e fase.
  const { data: extras } = await supabase.from("pedidos_mais_simulados").select("cargo_id, fase");
  const demanda = [
    ...((extras ?? []) as { cargo_id: string; fase: string }[]).reduce((m, p) => {
      const k = `${p.cargo_id} · ${p.fase}`;
      return m.set(k, (m.get(k) ?? 0) + 1);
    }, new Map<string, number>()),
  ].sort((a, b) => b[1] - a[1]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Administração</span>
          <h1 className="text-[32px] font-bold tracking-tight">Olá, {admin.nome || admin.email}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <BotaoLink href="/admin/avaliacoes" variante="secundario">
            Avaliações, erros e pedidos
          </BotaoLink>
          <BotaoLink href="/admin/uso" variante="secundario">
            Uso da plataforma
          </BotaoLink>
          <BotaoLink href="/admin/questoes" variante="secundario">
            Banco de questões
          </BotaoLink>
          <BotaoLink href="/admin/montagem" variante="secundario">
            Montar simulados
          </BotaoLink>
          <BotaoLink href="/admin/simulados">Gerenciar simulados</BotaoLink>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <Cartao className="flex flex-col gap-1.5 p-5">
          <span className="text-sm text-muted">Contas criadas</span>
          <span className="text-3xl font-bold tabular-nums">{totalContas ?? lista.length}</span>
        </Cartao>
        <Cartao className="flex flex-col gap-1.5 p-5">
          <span className="text-sm text-muted">Administradores</span>
          <span className="text-3xl font-bold tabular-nums">{lista.filter((p) => p.papel === "admin").length}</span>
        </Cartao>
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="extras">
        <h2 id="extras" className="text-base font-semibold">
          Pedidos de simulado extra
        </h2>
        {demanda.length ? (
          <Cartao className="overflow-x-auto">
            <Table className="w-full text-left text-sm">
              <TableHeader className="border-b border-line text-muted">
                <TableRow>
                  <TableHead className="px-4 py-2 font-medium">Cargo e fase</TableHead>
                  <TableHead className="px-4 py-2 text-right font-medium">Alunos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {demanda.map(([k, n]) => (
                  <TableRow key={k} className="border-b border-line last:border-0">
                    <TableCell className="px-4 py-2">{k}</TableCell>
                    <TableCell className="px-4 py-2 text-right tabular-nums">{n}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Cartao>
        ) : (
          <p className="text-sm text-muted">
            Ninguém pediu ainda. O botão aparece no resultado para quem fez todos os simulados do pacote.
          </p>
        )}
      </section>

      <section id="alunos" className="flex flex-col gap-3" aria-labelledby="titulo-alunos">
        <h2 id="titulo-alunos" className="text-base font-semibold">
          Alunos
        </h2>
        <div className="max-w-[520px]">
          <BuscaAluno inicial={q} />
        </div>
        {lista.length ? (
          <Cartao className="overflow-x-auto">
            <Table className="w-full text-left text-sm">
              <TableHeader className="border-b border-line text-muted">
                <TableRow>
                  <TableHead className="px-4 py-2 font-medium">Nome</TableHead>
                  <TableHead className="px-4 py-2 font-medium">E-mail</TableHead>
                  <TableHead className="px-4 py-2 font-medium">Papel</TableHead>
                  <TableHead className="px-4 py-2 font-medium">Criada em</TableHead>
                  <TableHead className="px-4 py-2 text-right font-medium">
                    <span className="sr-only">Abrir</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.map((p) => (
                  <TableRow key={p.id} className="border-b border-line transition-colors last:border-0 hover:bg-accent-soft">
                    <TableCell className="px-4 py-2 whitespace-nowrap">{p.nome || "—"}</TableCell>
                    <TableCell className="px-4 py-2 whitespace-nowrap text-muted">{p.email}</TableCell>
                    <TableCell className="px-4 py-2">{p.papel === "admin" ? "Admin" : "Aluno"}</TableCell>
                    <TableCell className="px-4 py-2 whitespace-nowrap text-muted tabular-nums">
                      {data.format(new Date(p.criado_em))}
                    </TableCell>
                    <TableCell className="px-4 py-2 text-right">
                      <BotaoLink
                        href={`/admin/alunos/${p.id}`}
                        tamanho="sm"
                        variante="secundario"
                        icone={<UserRound className="h-4 w-4" />}
                      >
                        Ver aluno
                      </BotaoLink>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Cartao>
        ) : (
          <Cartao className="p-5 text-sm text-muted">
            Nenhuma conta com &ldquo;{q}&rdquo; no nome ou no e-mail. Confira a grafia ou busque só por uma parte (ex.: o primeiro
            nome).
          </Cartao>
        )}
        <p className="text-sm text-muted">
          {q
            ? `${lista.length} conta${lista.length === 1 ? "" : "s"} com “${q}”${lista.length === 50 ? " (mostrando as 50 mais recentes)" : ""}.`
            : "Mostrando as 50 contas mais recentes."}
        </p>
      </section>
    </>
  );
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  const busca = searchParams.then((p) => (typeof p.busca === "string" ? p.busca : ""));
  return (
    <>
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo busca={busca} />
          </Suspense>
        </Container>
      </main>
    </>
  );
}

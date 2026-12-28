import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoLista } from "@/components/carregando";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { BotaoLink, Cartao, Container, Etiqueta } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Uso da plataforma" };

type Aluno = {
  usuario_id: string;
  nome: string | null;
  email: string | null;
  criado_em: string;
  dias: number;
  ultima_visita: string | null;
  comecou: number;
  terminou: number;
  fez_gratis: boolean;
  voltou_depois_gratis: boolean;
  registro_desde: string | null;
};

const FUSO = "America/Sao_Paulo";
const dataCurta = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: FUSO,
});
const dataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: FUSO,
});
const DIA = 86_400_000;
const SUMIU_DIAS = 7;

/** Hora da requisição (a página é dinâmica: roda a cada acesso do admin). */
function agoraDaRequisicao() {
  return Date.now();
}

/** Dias inteiros entre a última visita e agora. */
function diasSem(ultima: string | null, agora: number) {
  return ultima ? Math.floor((agora - new Date(ultima).getTime()) / DIA) : Infinity;
}

function Numero({ titulo, valor, detalhe }: { titulo: string; valor: string | number; detalhe?: string }) {
  return (
    <Cartao className="flex flex-col gap-1.5 p-5">
      <span className="text-sm text-muted">{titulo}</span>
      <span className="text-3xl font-bold tabular-nums">{valor}</span>
      {detalhe && <span className="text-xs text-muted">{detalhe}</span>}
    </Cartao>
  );
}

async function Conteudo() {
  await exigirAdmin("/admin/uso");
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("uso_alunos");
  if (error) console.error("uso_alunos", error);
  const alunos = (data ?? []) as Aluno[];
  const agora = agoraDaRequisicao();
  const voltaram = alunos.filter((a) => a.dias >= 2).length;
  const sumiram = alunos.filter((a) => a.dias >= 1 && diasSem(a.ultima_visita, agora) > SUMIU_DIAS).length;
  const gratis = alunos.filter((a) => a.fez_gratis);
  const gratisVoltou = gratis.filter((a) => a.voltou_depois_gratis).length;
  const desde = alunos[0]?.registro_desde;
  const desdeTexto = desde ? dataCurta.format(new Date(`${desde}T12:00:00-03:00`)) : "hoje";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Administração</span>
          <h1 className="text-[32px] font-bold tracking-tight">Uso da plataforma</h1>
          <p className="max-w-[70ch] text-sm leading-relaxed text-muted">
            Dias em que cada aluno usou o site logado (contas de admin ficam fora). O registro diário começou em {desdeTexto};
            antes disso, os dias vêm só do cadastro e das provas feitas, então são parciais.
          </p>
        </div>
        <BotaoLink href="/admin" variante="secundario">
          Voltar à administração
        </BotaoLink>
      </div>

      {error ? (
        <Cartao className="p-5 text-sm text-warn">Não foi possível carregar os dados agora. Recarregue a página.</Cartao>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            <Numero titulo="Alunos" valor={alunos.length} />
            <Numero titulo="Voltaram" valor={voltaram} detalhe="Usaram o site em 2 dias ou mais" />
            <Numero titulo="Sumiram" valor={sumiram} detalhe={`Sem visita há mais de ${SUMIU_DIAS} dias`} />
            <Numero
              titulo="Fizeram o grátis e voltaram"
              valor={`${gratisVoltou} de ${gratis.length}`}
              detalhe="Entregaram o simulado grátis e voltaram em outro dia"
            />
          </div>

          {alunos.length ? (
            <>
              <Cartao className="overflow-x-auto">
                <Table className="w-full text-left text-sm">
                  <TableHeader className="border-b border-line text-muted">
                    <TableRow>
                      <TableHead className="px-4 py-2 font-medium">Aluno</TableHead>
                      <TableHead className="px-4 py-2 font-medium">Cadastro</TableHead>
                      <TableHead className="px-4 py-2 text-right font-medium">Dias de uso</TableHead>
                      <TableHead className="px-4 py-2 font-medium">Última visita</TableHead>
                      <TableHead className="px-4 py-2 text-right font-medium">Começou</TableHead>
                      <TableHead className="px-4 py-2 text-right font-medium">Terminou</TableHead>
                      <TableHead className="px-4 py-2 font-medium">Situação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {alunos.map((a) => {
                      const sem = diasSem(a.ultima_visita, agora);
                      return (
                        <TableRow key={a.usuario_id} className="border-b border-line last:border-0">
                          <TableCell className="px-4 py-2">
                            <span className="block font-medium whitespace-nowrap">{a.nome || "Sem nome"}</span>
                            <span className="block text-xs whitespace-nowrap text-muted">{a.email}</span>
                          </TableCell>
                          <TableCell className="px-4 py-2 whitespace-nowrap tabular-nums">
                            {dataCurta.format(new Date(a.criado_em))}
                          </TableCell>
                          <TableCell className="px-4 py-2 text-right tabular-nums">{a.dias}</TableCell>
                          <TableCell className="px-4 py-2 whitespace-nowrap tabular-nums">
                            {a.ultima_visita ? dataHora.format(new Date(a.ultima_visita)) : "Nunca"}
                          </TableCell>
                          <TableCell className="px-4 py-2 text-right tabular-nums">{a.comecou}</TableCell>
                          <TableCell className="px-4 py-2 text-right tabular-nums">{a.terminou}</TableCell>
                          <TableCell className="px-4 py-2 whitespace-nowrap">
                            {sem > SUMIU_DIAS ? (
                              <Etiqueta tom="warn">Sumiu há {sem === Infinity ? "muito" : `${sem} dias`}</Etiqueta>
                            ) : a.dias >= 2 ? (
                              <Etiqueta tom="ok">Voltou</Etiqueta>
                            ) : (
                              <Etiqueta>Só 1 dia</Etiqueta>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Cartao>
              <p className="max-w-[70ch] text-sm text-muted">
                Começou conta as provas abertas, entregues ou não, mas fica abaixo do real: sair da prova pelo botão apaga a
                tentativa. Terminou conta só as provas entregues.
              </p>
            </>
          ) : (
            <Cartao className="p-5 text-sm text-muted">Nenhum aluno cadastrado ainda.</Cartao>
          )}
        </>
      )}
    </>
  );
}

export default function UsoPage() {
  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <Suspense fallback={<EsqueletoLista />}>
          <Conteudo />
        </Suspense>
      </Container>
    </main>
  );
}

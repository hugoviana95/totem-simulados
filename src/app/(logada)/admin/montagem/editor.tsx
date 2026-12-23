"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/shadcn/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { Seletor } from "@/components/seletor";
import { Botao, Cartao } from "@/components/ui";
import { montarSimulado, salvarReceita } from "./acoes";
import { DIFS, NOME_DIF, servem, type Candidata, type ItemReceita, type Receita } from "./regras";

export function EditorReceita({
  receita: inicial,
  disciplinas,
  candidatas,
  duracaoPadrao,
}: {
  receita: Receita;
  disciplinas: { id: string; nome: string }[];
  candidatas: Candidata[];
  duracaoPadrao: number;
}) {
  const router = useRouter();
  const [r, setR] = useState(inicial);
  const [salvando, iniciarSalvar] = useTransition();
  const [montando, iniciarMontar] = useTransition();
  const [duracao, setDuracao] = useState(String(duracaoPadrao));
  const [fase, setFase] = useState<"pre-edital" | "pos-edital">("pos-edital");
  const alterado = JSON.stringify(r) !== JSON.stringify(inicial);

  const mudarItem = (i: number, campo: keyof ItemReceita, valor: string) =>
    setR({ ...r, itens: r.itens.map((it, k) => (k === i ? { ...it, [campo]: campo === "prova" || campo === "disciplina_id" ? valor : Number(valor) || 0 } : it)) });

  // Disponível por célula, sem contar a mesma questão duas vezes (ordem da receita).
  const usadas = new Set<string>();
  const disp = r.itens.map((it) =>
    Object.fromEntries(
      DIFS.map((d) => {
        const pool = candidatas.filter((c) => !usadas.has(c.id) && servem(c, it, d, r));
        pool.slice(0, it[d]).forEach((c) => usadas.add(c.id));
        return [d, pool.length];
      }),
    ) as Record<(typeof DIFS)[number], number>,
  );
  const total = r.itens.reduce((t, it) => t + it.facil + it.media + it.dificil, 0);
  const faltam = r.itens.reduce((t, it, i) => t + DIFS.reduce((s, d) => s + Math.max(0, it[d] - disp[i][d]), 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <Cartao className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted">Banca das questões (vazio = qualquer banca)</span>
            <Input value={r.banca} onChange={(e) => setR({ ...r, banca: e.target.value })} placeholder="ex.: Vunesp" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted">Estado (Legislação Estadual só deste estado)</span>
            <Input value={r.uf} onChange={(e) => setR({ ...r, uf: e.target.value.toUpperCase().slice(0, 2) })} placeholder="ex.: SP" />
          </label>
        </div>

        <div className="overflow-x-auto">
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Prova</TableHead>
                <TableHead>Matéria</TableHead>
                {DIFS.map((d) => (
                  <TableHead key={d} className="text-center">{NOME_DIF[d]}</TableHead>
                ))}
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {r.itens.map((it, i) => (
                <TableRow key={i}>
                  <TableCell className="w-20">
                    <Input value={it.prova} onChange={(e) => mudarItem(i, "prova", e.target.value)} aria-label="Prova" />
                  </TableCell>
                  <TableCell className="min-w-56">
                    <Seletor
                      rotulo="Matéria"
                      value={it.disciplina_id}
                      onChange={(v) => mudarItem(i, "disciplina_id", v)}
                      opcoes={[{ valor: "", rotulo: "Escolha" }, ...disciplinas.map((d) => ({ valor: d.id, rotulo: d.nome }))]}
                    />
                  </TableCell>
                  {DIFS.map((d) => {
                    const falta = it[d] - disp[i][d];
                    return (
                      <TableCell key={d} className="w-28 text-center">
                        <Input type="number" min={0} value={it[d]} onChange={(e) => mudarItem(i, d, e.target.value)} aria-label={NOME_DIF[d]} className="text-center tabular-nums" />
                        <span className={`mt-1 block text-xs tabular-nums ${falta > 0 ? "text-warn" : "text-muted"}`}>
                          {falta > 0 ? `faltam ${falta}` : `${disp[i][d]} aprovadas`}
                        </span>
                      </TableCell>
                    );
                  })}
                  <TableCell>
                    <Botao tamanho="sm" variante="fantasma" onClick={() => setR({ ...r, itens: r.itens.filter((_, k) => k !== i) })}>
                      Tirar
                    </Botao>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Botao
            tamanho="sm"
            variante="secundario"
            onClick={() => setR({ ...r, itens: [...r.itens, { prova: r.itens.at(-1)?.prova ?? "P1", disciplina_id: "", facil: 0, media: 0, dificil: 0 }] })}
          >
            Adicionar matéria
          </Botao>
          <span className="text-sm text-muted tabular-nums">
            {total} questões{faltam > 0 ? ` · faltam ${faltam} aprovadas` : ""}
          </span>
          <Botao
            carregando={salvando}
            disabled={!alterado}
            onClick={() =>
              iniciarSalvar(async () => {
                const x = await salvarReceita(r);
                if (x.erro) toast.error(x.erro);
                else toast.success("Receita salva.");
              })
            }
          >
            Salvar receita
          </Botao>
        </div>
      </Cartao>

      <Cartao className="flex flex-col gap-4 p-5 sm:p-6">
        <h2 className="text-base font-semibold">Montar simulado</h2>
        <p className="text-sm text-muted">
          Sorteia entre as questões aprovadas que ainda não estão em nenhum simulado deste cargo. O simulado nasce como rascunho, igual para todos os alunos; confira e publique em{" "}
          <Link href="/admin/simulados" className="underline">Gerenciar simulados</Link>.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted">Duração (minutos)</span>
            <Input type="number" min={10} value={duracao} onChange={(e) => setDuracao(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted">Fase</span>
            <Seletor
              rotulo="Fase"
              value={fase}
              onChange={(v) => setFase(v as "pre-edital" | "pos-edital")}
              opcoes={[
                { valor: "pre-edital", rotulo: "Pré-edital" },
                { valor: "pos-edital", rotulo: "Pós-edital" },
              ]}
            />
          </label>
        </div>
        <Botao
          className="self-start"
          carregando={montando}
          disabled={alterado || faltam > 0 || total === 0}
          title={alterado ? "Salve a receita primeiro" : faltam > 0 ? "Faltam questões aprovadas" : undefined}
          onClick={() =>
            iniciarMontar(async () => {
              const x = await montarSimulado(r.cargo_id, { duracaoMin: Number(duracao), fase });
              if (x.erro) toast.error(x.erro);
              else {
                toast.success(`Rascunho ${x.id} criado.`);
                router.push(`/simulados/${x.id}`);
              }
            })
          }
        >
          Montar simulado
        </Botao>
        {(alterado || faltam > 0) && (
          <p className="text-sm text-muted">{alterado ? "Salve a receita para montar." : `Aprove mais ${faltam} questões no banco para montar.`}</p>
        )}
      </Cartao>
    </div>
  );
}

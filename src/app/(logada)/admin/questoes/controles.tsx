"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/shadcn/alert-dialog";
import { Seletor } from "@/components/seletor";
import { Botao } from "@/components/ui";
import { curarQuestao, type Curadoria } from "./acoes";

/** Filtros: cada mudança vai para a URL (a página lê os searchParams no servidor). */
export function Filtros({ filtros }: { filtros: { nome: string; rotulo: string; opcoes: { valor: string; rotulo: string }[] }[] }) {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {filtros.map((f) => (
        <label key={f.nome} className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted">{f.rotulo}</span>
          <Seletor
            rotulo={f.rotulo}
            value={params.get(f.nome) ?? ""}
            opcoes={f.opcoes}
            onChange={(v) => {
              const p = new URLSearchParams(params);
              if (v) p.set(f.nome, v);
              else p.delete(f.nome);
              p.delete("pagina");
              router.push(`?${p.toString()}`);
            }}
          />
        </label>
      ))}
    </div>
  );
}

/** Aprovar / excluir / voltar a pendente. Excluir pede confirmação e avisa se a questão está em simulado publicado. */
export function AcoesQuestao({ id, status, publicada, conferida = true }: { id: string; status: Curadoria; publicada: boolean; conferida?: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [alvo, setAlvo] = useState<Curadoria | null>(null);
  const [confirmar, setConfirmar] = useState(false);

  function mudar(novo: Curadoria) {
    setAlvo(novo);
    iniciar(async () => {
      const r = await curarQuestao(id, novo);
      if (r.erro) toast.error(r.erro);
      else toast.success(novo === "aprovada" ? (conferida ? "Questão aprovada." : "Questão conferida.") : novo === "excluida" ? "Questão excluída do banco." : "Questão voltou para pendente.");
      setAlvo(null);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "aprovada" && !conferida && (
        <Botao tamanho="sm" carregando={pendente && alvo === "aprovada"} disabled={pendente} onClick={() => mudar("aprovada")}>
          Marcar como conferida
        </Botao>
      )}
      {status !== "aprovada" && (
        <Botao tamanho="sm" carregando={pendente && alvo === "aprovada"} disabled={pendente} onClick={() => mudar("aprovada")}>
          Aprovar
        </Botao>
      )}
      {status !== "excluida" && (
        <Botao tamanho="sm" variante="secundario" carregando={pendente && alvo === "excluida"} disabled={pendente} onClick={() => setConfirmar(true)}>
          Excluir
        </Botao>
      )}
      {status !== "pendente" && (
        <Botao tamanho="sm" variante="secundario" carregando={pendente && alvo === "pendente"} disabled={pendente} onClick={() => mudar("pendente")}>
          Voltar a pendente
        </Botao>
      )}
      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir esta questão do banco?</AlertDialogTitle>
            <AlertDialogDescription>
              Ela não entra mais em simulados novos. Dá para desfazer depois com &quot;Voltar a pendente&quot;.
              {publicada && " Atenção: ela está num simulado publicado e continua nele; para tirá-la de lá é preciso uma nova versão do simulado."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmar(false);
                mudar("excluida");
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

"use client";

import { Download, Share } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/shadcn/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/shadcn/drawer";
import { Switch } from "@/components/shadcn/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/shadcn/toggle-group";
import { Botao } from "@/components/ui";
import { ConteudoBotao } from "@/components/carregando";

/** Único botão preenchido da tela (como no painel). */
export const PRINCIPAL =
  "relative inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-fg px-5 py-2.5 text-center text-base font-semibold text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";

function useComputador() {
  const [computador, setComputador] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const ver = () => setComputador(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return computador;
}

/**
 * "Compartilhar no Instagram": prévia da imagem do Stories (gerada no servidor), chave "Mostrar minha nota"
 * e o botão que abre a folha de compartilhar do celular (com o arquivo) ou baixa o PNG no computador.
 */
export function CompartilharResultado({
  simuladoId,
  notaInicial,
  gatilho,
  texto,
}: {
  simuladoId: string;
  notaInicial: boolean;
  gatilho: "principal" | "botao" | "link";
  texto: string;
}) {
  const computador = useComputador();
  const [aberto, setAberto] = useState(false);
  const [nota, setNota] = useState(notaInicial);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tema, setTema] = useState<"escura" | "clara">("escura");
  const src = `/simulados/${simuladoId}/compartilhar?nota=${nota ? 1 : 0}${tema === "clara" ? "&tema=clara" : ""}`;

  function abrir() {
    setNota(notaInicial);
    // Abre no tema que o aluno usa no site; ele pode trocar na hora.
    setTema(document.documentElement.getAttribute("data-theme") === "light" ? "clara" : "escura");
    setErro(null);
    setAberto(true);
  }

  async function enviar() {
    setGerando(true);
    setErro(null);
    try {
      const r = await fetch(src, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const arquivo = new File([await r.blob()], "totem-resultado.png", { type: "image/png" });
      if (!computador && navigator.canShare?.({ files: [arquivo] })) {
        try {
          await navigator.share({ files: [arquivo] });
        } catch (e) {
          if ((e as Error).name !== "AbortError") throw e;
        }
      } else {
        const url = URL.createObjectURL(arquivo);
        const a = document.createElement("a");
        a.href = url;
        a.download = arquivo.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      setErro("Não conseguimos gerar a imagem agora. Tente de novo em instantes.");
    } finally {
      setGerando(false);
    }
  }

  const previa = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="Prévia da imagem para os Stories" className={`aspect-[9/16] h-[min(30dvh,300px)] w-auto lg:h-auto lg:w-full lg:max-w-[220px] rounded-xl border border-line ${tema === "clara" ? "bg-[#F0EEE6]" : "bg-[#141413]"}`} />
  );
  const controles = (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium">Fundo da imagem</span>
        <ToggleGroup
          type="single"
          value={tema}
          onValueChange={(v) => v && setTema(v as "escura" | "clara")}
          className="rounded-lg border border-line bg-surface p-0.5 shadow-none"
          aria-label="Fundo da imagem"
        >
          {(["escura", "clara"] as const).map((t) => (
            <ToggleGroupItem
              key={t}
              value={t}
              className="h-8 rounded-md! border-0 px-3 text-sm text-muted data-[state=on]:bg-fg data-[state=on]:text-bg"
            >
              {t === "escura" ? "Escura" : "Clara"}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <label className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface p-4">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">Mostrar minha nota</span>
          <span className="text-xs text-muted">Desligado, a imagem mostra só o tempo.</span>
        </span>
        <Switch checked={nota} onCheckedChange={setNota} aria-label="Mostrar minha nota" />
      </label>
      <button type="button" className={PRINCIPAL} onClick={enviar} disabled={gerando}>
        <ConteudoBotao carregando={gerando}>
          {computador ? <Download className="size-4" aria-hidden="true" /> : <Share className="size-4" aria-hidden="true" />}
          {computador ? "Baixar imagem" : "Compartilhar imagem"}
        </ConteudoBotao>
      </button>
      {erro && (
        <p role="alert" className="text-sm text-danger">
          {erro}
        </p>
      )}
    </div>
  );

  return (
    <>
      {gatilho === "principal" ? (
        <button type="button" className={PRINCIPAL} onClick={abrir}>
          <Share className="size-4" aria-hidden="true" />
          {texto}
        </button>
      ) : gatilho === "botao" ? (
        <Botao variante="secundario" tamanho="sm" onClick={abrir} icone={<Share className="size-4" />} title={texto}>
          {texto}
        </Botao>
      ) : (
        <button type="button" onClick={abrir} className="inline-flex items-center gap-1.5 text-sm text-muted underline underline-offset-4 hover:text-fg">
          <Share className="size-3.5" aria-hidden="true" />
          {texto}
        </button>
      )}

      {computador ? (
        <Dialog open={aberto} onOpenChange={setAberto}>
          <DialogContent className="sm:max-w-[680px]">
            <div className="grid grid-cols-[220px_minmax(0,1fr)] items-center gap-8">
              {previa}
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <DialogTitle>Compartilhar no Instagram</DialogTitle>
                  <DialogDescription>No computador, baixe a imagem e poste nos Stories pelo celular. Marque @totemsimulados.</DialogDescription>
                </div>
                {controles}
                <p className="text-xs text-muted">Quer postar pelo celular? Entre na sua conta e abra o resultado deste simulado.</p>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={aberto} onOpenChange={setAberto}>
          <DrawerContent>
            <div className="mx-auto flex w-full max-w-md flex-col gap-3 overflow-y-auto px-5 pb-5">
              <DrawerHeader className="px-0 pt-3 pb-1 text-left">
                <DrawerTitle>Compartilhar no Instagram</DrawerTitle>
                <DrawerDescription>Poste nos Stories e marque @totemsimulados.</DrawerDescription>
              </DrawerHeader>
              <div className="flex justify-center">{previa}</div>
              {controles}
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}


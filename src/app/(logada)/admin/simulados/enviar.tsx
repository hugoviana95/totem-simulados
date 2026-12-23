"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Botao, Cartao, Etiqueta, EtiquetaFase } from "@/components/ui";
import { conferirArquivo, lerJson } from "@/lib/simulado-arquivo";
import { conferirSimulado, importarSimulado, type Conferencia, type ResultadoImportacao } from "./acoes";

/** Envio de um simulado (JSON totem-simulado@2): prévia, conferência no banco e publicação. */
export function EnviarSimulado() {
  const entrada = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<{ nome: string; conteudo: string } | null>(null);
  const [conferencia, setConferencia] = useState<Conferencia | null>(null);
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null);
  const [conferindo, iniciarConferencia] = useTransition();
  const [gravando, iniciarGravacao] = useTransition();
  const [acao, setAcao] = useState<"publicar" | "rascunho" | null>(null);
  const [arrastando, setArrastando] = useState(false);

  async function abrir(f: File | undefined) {
    if (!f) return;
    const conteudo = await f.text();
    setArquivo({ nome: f.name, conteudo });
    setResultado(null);
    // Prévia imediata no navegador; o servidor confere de novo e olha o banco.
    const { json, erro } = lerJson(conteudo);
    setConferencia(erro ? { erros: [erro], avisos: [], resumo: null, banco: null } : { ...conferirArquivo(json), banco: null });
    if (!erro)
      iniciarConferencia(async () => {
        try {
          setConferencia(await conferirSimulado(conteudo));
        } catch {
          setConferencia((c) => c && { ...c, erros: [...c.erros, "Não deu para conferir no banco. Verifique a conexão e envie o arquivo de novo."] });
        }
      });
  }

  function gravar(publicar: boolean) {
    if (!arquivo) return;
    setAcao(publicar ? "publicar" : "rascunho");
    iniciarGravacao(async () => {
      try {
        const r = await importarSimulado(arquivo.conteudo, publicar);
        setResultado(r);
        if (r.ok) setConferencia(await conferirSimulado(arquivo.conteudo));
      } catch {
        setResultado({ ok: false, erro: "Não deu para falar com o servidor. Tente de novo." });
      }
    });
  }

  function limpar() {
    setArquivo(null);
    setConferencia(null);
    setResultado(null);
    if (entrada.current) entrada.current.value = "";
  }

  const r = conferencia?.resumo;
  const banco = conferencia?.banco;
  const temErro = (conferencia?.erros.length ?? 0) > 0;
  const podeGravar = Boolean(arquivo && r && !temErro && banco && !conferindo);

  return (
    <div className="flex flex-col gap-4">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastando(false);
          abrir(e.dataTransfer.files[0]);
        }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          arrastando ? "border-accent bg-accent/10" : "border-line hover:border-accent/60"
        }`}
      >
        <span className="text-base font-semibold">{arquivo ? arquivo.nome : "Escolha o arquivo do simulado"}</span>
        <span className="text-sm text-muted">
          {arquivo ? "Clique para trocar de arquivo." : "Arraste o .json para cá ou clique para procurar. Formato totem-simulado@2."}
        </span>
        <input ref={entrada} type="file" accept=".json,application/json" className="sr-only" onChange={(e) => abrir(e.target.files?.[0])} />
      </label>

      {conferencia && (
        <Cartao className="flex flex-col gap-5 p-6">
          {r && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">
                  {r.concurso} · {r.cargo} · {r.titulo}
                </h2>
                <EtiquetaFase fase={r.fase} />
                <Etiqueta tom={r.gratis ? "ok" : "neutro"}>{r.gratis ? "GRÁTIS" : "PAGO"}</Etiqueta>
                {r.exemplo && <Etiqueta tom="accent">EXEMPLO</Etiqueta>}
              </div>
              <p className="text-sm text-muted">
                <span className="tabular-nums">{r.id}</span> · {r.banca}
                {r.ano ? ` · ${r.ano}` : ""} · órgão {banco?.orgaoNome ?? r.orgaoId ?? "não informado"}
                {r.duracaoMin ? ` · ${r.duracaoMin} min` : ""}
              </p>
            </div>
          )}

          {r && (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              <Bloco titulo={`${r.questoes} questões`}>
                {r.porDisciplina.map((d) => (
                  <Linha key={d.nome} rotulo={d.nome} valor={d.questoes} />
                ))}
              </Bloco>
              <Bloco titulo="Gabarito por letra">
                {r.gabarito.map((g) => (
                  <Linha key={g.letra} rotulo={g.letra} valor={g.questoes} />
                ))}
              </Bloco>
              <Bloco titulo="Dificuldade">
                {r.dificuldade.map((d) => (
                  <Linha key={d.nivel} rotulo={d.nivel} valor={d.questoes} />
                ))}
                <Linha rotulo="textos-base" valor={r.textosBase} />
              </Bloco>
            </div>
          )}

          {conferindo && <p className="text-sm text-muted">Conferindo no banco...</p>}
          {banco && (
            <p className="text-sm">
              {banco.existe ? (
                <>
                  <strong>Já existe no banco</strong> ({banco.questoes} questões, {banco.publicado ? "publicado" : "rascunho"}). Importar
                  atualiza as questões pelo id; nada é apagado.{banco.publicado ? " Ele continua publicado." : ""}
                </>
              ) : (
                <>Simulado novo: ainda não existe no banco.</>
              )}
            </p>
          )}

          {temErro && (
            <Lista titulo="Corrija antes de importar" itens={conferencia.erros} cor="text-danger" />
          )}
          {conferencia.avisos.length > 0 && <Lista titulo="Avisos" itens={conferencia.avisos} cor="text-warn" />}

          {resultado && !resultado.ok && <p className="text-sm font-medium text-danger">{resultado.erro}</p>}
          {resultado?.ok && (
            <p className="text-sm font-medium text-ok">
              {resultado.publicado ? "Publicado" : "Salvo como rascunho"}: {resultado.id}.{" "}
              {resultado.publicado && (
                <Link href={`/simulados/${resultado.id}`} className="underline">
                  Abrir no site
                </Link>
              )}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Botao onClick={() => gravar(true)} disabled={!podeGravar || gravando} carregando={gravando && acao === "publicar"}>
              Publicar
            </Botao>
            {!banco?.publicado && (
              <Botao
                variante="secundario"
                onClick={() => gravar(false)}
                disabled={!podeGravar || gravando}
                carregando={gravando && acao === "rascunho"}
              >
                Salvar como rascunho
              </Botao>
            )}
            <Botao variante="fantasma" onClick={limpar} disabled={gravando}>
              Cancelar
            </Botao>
          </div>
        </Cartao>
      )}
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-4">
      <span className="mb-1 text-sm font-semibold">{titulo}</span>
      {children}
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <span className="flex justify-between gap-3 text-sm text-muted">
      <span>{rotulo}</span>
      <span className="text-fg tabular-nums">{valor}</span>
    </span>
  );
}

function Lista({ titulo, itens, cor }: { titulo: string; itens: string[]; cor: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={`text-sm font-semibold ${cor}`}>{titulo}</span>
      <ul className="list-disc pl-5 text-sm text-muted">
        {itens.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

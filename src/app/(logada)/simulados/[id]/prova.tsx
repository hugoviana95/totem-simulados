"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { entregouSimulado, iniciouSimulado, iniciouSimuladoGratis } from "@/lib/pixel";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconeAvancar, IconeVoltar } from "@/components/icones";
import { LogoMark } from "@/components/logo";
import { useSaida } from "@/components/painel-lateral";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/shadcn/alert-dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/shadcn/drawer";
import { useSidebar } from "@/components/shadcn/sidebar";
import { Toaster } from "@/components/shadcn/sonner";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/theme-toggle";
import { sair } from "@/app/entrar/acoes";
import { Botao } from "@/components/ui";
import type { Letra, Questao, Simulado } from "@/lib/dados";
import { anotacoesVazias, apagarAnotacoes, juntarTrecho, lerAnotacoes, salvarAnotacoes, type Anotacoes } from "@/lib/anotacoes";
import { apagarTentativa, apagarTentativasAntigas, lerTentativa, salvarTentativa, type Tentativa } from "@/lib/tentativa";
import { BarraFerramentas, CamadaCaneta, TextoGrifavel, trechosDaSelecao, type Ferramenta } from "./anotacoes";
import { descartarTentativa, entregarTentativa, salvarRespostas, type RespostaParaSalvar } from "./acoes";

const TAMANHOS = [0.85, 1, 1.15, 1.3, 1.5];
const TAMANHO_PADRAO = 1;
const CHAVE_TAMANHO = "totem:tamanho-texto";

type QuestaoProva = Pick<Questao, "id" | "numero" | "materia" | "enunciado" | "alternativas" | "textoBase" | "formato">;

/** Com banco: a tentativa vem do servidor e as respostas são salvas no Supabase. */
type ProvaBanco = { tentativaId: string; tentativa: Tentativa };

/** Intervalo entre os salvamentos automáticos no banco. */
const SALVAR_A_CADA_MS = 15000;

function formatarTempo(seg: number) {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = seg % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export type UsuarioMenu = { nome: string; email: string; admin: boolean };

export function Prova({
  simulado,
  questoes,
  banco,
  usuario,
  gratis = false,
}: {
  simulado: Simulado;
  questoes: QuestaoProva[];
  banco?: ProvaBanco;
  usuario?: UsuarioMenu;
  /** Acesso de graça (1º simulado da conta): conta como simulado grátis no pixel. */
  gratis?: boolean;
}) {
  const router = useRouter();
  const total = questoes.length;

  // Pixel: início do simulado grátis (o de exemplo ou o 1º grátis da conta), uma vez por tentativa
  // (recarregar a página retoma a tentativa e não conta de novo).
  const ehGratis = gratis || simulado.exemplo || simulado.status === "gratis";
  const chaveTentativa = banco?.tentativaId ?? simulado.id;
  useEffect(() => {
    if (!ehGratis) return;
    iniciouSimuladoGratis(chaveTentativa, { id: simulado.id, titulo: simulado.titulo });
  }, [ehGratis, chaveTentativa, simulado.id, simulado.titulo]);
  // Meta e Analytics: começou um simulado (grátis ou pago), uma vez por tentativa, só com cookies aceitos.
  useEffect(() => {
    iniciouSimulado(chaveTentativa, simulado.id, ehGratis);
  }, [ehGratis, chaveTentativa, simulado.id]);

  // Blocos de matérias na ordem da prova, para dividir o cartão-resposta.
  const materias = useMemo(() => {
    const lista: { nome: string; inicio: number; fim: number }[] = [];
    questoes.forEach((qq, i) => {
      const ultima = lista[lista.length - 1];
      if (ultima && ultima.nome === qq.materia) ultima.fim = i;
      else lista.push({ nome: qq.materia, inicio: i, fim: i });
    });
    return lista;
  }, [questoes]);

  const [tentativa, setTentativa] = useState<Tentativa | null>(null);
  const [entregando, setEntregando] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [erroEntrega, setErroEntrega] = useState<string | null>(null);
  // Cópia da tentativa para os salvamentos no banco (fora do ciclo de render).
  const tentativaRef = useRef<Tentativa | null>(null);
  const [atual, setAtual] = useState(0);
  const [agora, setAgora] = useState<number | null>(null);
  const [entregarAberto, setEntregarAberto] = useState(false);
  // Celular (< 960px): cartão-resposta numa folha de baixo e direção da troca de questão (animação só em CSS).
  const [cartaoAberto, setCartaoAberto] = useState(false);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  // Altura do cabeçalho fixo, para a barra de anotações grudar logo abaixo dele.
  const cabecalho = useRef<HTMLElement>(null);
  const [alturaCabecalho, setAlturaCabecalho] = useState(0);
  useEffect(() => {
    const el = cabecalho.current;
    if (!el) return;
    const obs = new ResizeObserver(() => setAlturaCabecalho(el.offsetHeight));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  // Confirmação de saída: voltar do navegador ou links para fora no meio da prova.
  const [sairAberto, setSairAberto] = useState(false);
  const destinoSaida = useRef<"voltar" | string>("voltar");
  const saidaLiberada = useRef(false);
  // Tentativa descartada ao sair: nada mais é salvo (nem no navegador, nem no banco).
  const descartada = useRef(false);
  const enunciadoRef = useRef<HTMLHeadingElement>(null);
  // Para o descarte ao fechar a página (o efeito do bloqueio roda uma vez só).
  const idSimulado = useRef(simulado.id);
  const tentativaBanco = useRef(banco?.tentativaId ?? null);
  // Cronometragem por questão: soma o tempo da questão na tela enquanto a aba está visível.
  const questaoNaTela = useRef(questoes[0].numero);
  /** Cópia da tentativa no navegador: com banco, uma por tentativa, para não perder nada ao recarregar ou sem internet. */
  const chaveLocal = banco ? `${simulado.id}:${banco.tentativaId}` : simulado.id;
  const atualRef = useRef(0);
  const ultimoRegistro = useRef<number | null>(null);
  // Anotações (grifos, alternativas riscadas e caneta): só no navegador, por tentativa.
  const [ferramenta, setFerramenta] = useState<Ferramenta>(null);
  // Com uma ferramenta de anotação ligada a rolagem fica travada: avisa num toast enquanto ela estiver ligada.
  useEffect(() => {
    if (ferramenta) toast.warning("Rolagem travada", {
        id: "rolagem",
        description: "Desligue a ferramenta para rolar a tela.",
        duration: Infinity,
        // X no canto superior direito (Hugo, 30/12): mostra que o aviso pode ser fechado; área de toque de 40px.
        closeButton: true,
        classNames: {
          toast: "pr-12!",
          closeButton:
            "top-1! right-1! left-auto! size-10! transform-none! rounded-lg! border-0! bg-transparent! text-muted! hover:bg-line! hover:text-fg! [&_svg]:size-4!",
        },
      });
    else toast.dismiss("rolagem");
    return () => {
      toast.dismiss("rolagem");
    };
  }, [ferramenta]);
  // Tamanho do texto da questão (texto-base, enunciado e alternativas), lembrado neste navegador.
  const [tamanho, setTamanho] = useState(TAMANHO_PADRAO);
  useEffect(() => {
    const salvo = Number(localStorage.getItem(CHAVE_TAMANHO));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência só existe no navegador
    if (Number.isInteger(salvo) && salvo >= 0 && salvo < TAMANHOS.length) setTamanho(salvo);
  }, []);
  const mudarTamanho = (passo: number) =>
    setTamanho((t) => {
      const novo = Math.min(TAMANHOS.length - 1, Math.max(0, t + passo));
      localStorage.setItem(CHAVE_TAMANHO, String(novo));
      return novo;
    });
  const [anotacoes, setAnotacoes] = useState<Anotacoes>(anotacoesVazias);
  const chaveAnotacoes = useRef<string | null>(null);
  const areaQuestao = useRef<HTMLDivElement>(null);

  const atualizar = useCallback(
    (fn: (t: Tentativa) => Tentativa) => {
      setTentativa((anterior) => {
        if (!anterior) return anterior;
        const nova = fn(anterior);
        if (!descartada.current) salvarTentativa(chaveLocal, { ...nova, atual: atualRef.current });
        tentativaRef.current = nova;
        return nova;
      });
    },
    [chaveLocal],
  );

  /** Monta a lista de respostas para o banco (todas as questões com resposta, revisão ou tempo). */
  const paraSalvar = useCallback((): RespostaParaSalvar[] => {
    const t = tentativaRef.current;
    if (!t) return [];
    return questoes
      .filter((q) => q.id && (t.respostas[q.numero] != null || t.revisar.includes(q.numero) || t.tempos?.[q.numero]))
      .map((q) => ({
        questao_id: q.id!,
        letra: t.respostas[q.numero] ?? null,
        revisar: t.revisar.includes(q.numero),
        tempo_seg: Math.round((t.tempos?.[q.numero] ?? 0) / 1000),
      }));
  }, [questoes]);

  /** Soma à questão na tela o tempo desde o último registro (nada enquanto a aba está oculta). */
  const registrarTempo = useCallback(() => {
    const agoraMs = Date.now();
    const desde = ultimoRegistro.current;
    ultimoRegistro.current = document.hidden ? null : agoraMs;
    if (desde == null || agoraMs <= desde) return;
    const numero = questaoNaTela.current;
    atualizar((t) => ({ ...t, tempos: { ...t.tempos, [numero]: (t.tempos?.[numero] ?? 0) + (agoraMs - desde) } }));
  }, [atualizar]);

  // Carrega (ou começa) a tentativa salva no navegador.
  useEffect(() => {
    let t: Tentativa;
    let local: Tentativa | null = null;
    if (banco) {
      // Recarregou no meio da prova: o servidor devolve a mesma tentativa (início pelo relógio do banco).
      // A cópia do navegador tem o que foi marcado até o último segundo, mesmo sem internet.
      apagarTentativasAntigas(simulado.id, chaveLocal);
      local = lerTentativa(chaveLocal);
      t = banco.tentativa;
      if (local && !local.entregueEm) {
        const tempos = { ...t.tempos };
        for (const [n, ms] of Object.entries(local.tempos ?? {})) tempos[Number(n)] = Math.max(tempos[Number(n)] ?? 0, ms);
        t = { ...t, respostas: local.respostas, revisar: local.revisar, tempos };
      }
      salvarTentativa(chaveLocal, { ...t, atual: local?.atual ?? 0 });
    } else {
      const salva = lerTentativa(simulado.id);
      t = salva && !salva.entregueEm ? salva : { inicio: Date.now(), respostas: {}, revisar: [] };
      salvarTentativa(simulado.id, t);
    }
    tentativaRef.current = t;
    chaveAnotacoes.current = banco ? banco.tentativaId : String(t.inicio);
    const volta = Math.min(questoes.length - 1, Math.max(0, local?.atual ?? 0));
    atualRef.current = volta;
    questaoNaTela.current = questoes[volta].numero;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- estado só existe no navegador
    setTentativa(t);
    setAtual(volta);
    setAnotacoes(lerAnotacoes(simulado.id, chaveAnotacoes.current));
    setAgora(Date.now());
    ultimoRegistro.current = document.hidden ? null : Date.now();
    const relogio = setInterval(() => {
      registrarTempo();
      setAgora(Date.now());
    }, 1000);
    // Com banco: salva de tempos em tempos e quando a aba fica oculta.
    const salvarNoBanco = () => {
      if (banco && !descartada.current) salvarRespostas(banco.tentativaId, paraSalvar()).catch(() => {});
    };
    salvarAgora.current = salvarNoBanco;
    if (local) salvarNoBanco(); // leva ao banco o que ficou só no navegador
    const autosave = banco ? setInterval(salvarNoBanco, SALVAR_A_CADA_MS) : undefined;
    window.addEventListener("online", salvarNoBanco);
    const aoMudarVisibilidade = () => {
      if (document.hidden) {
        registrarTempo();
        salvarNoBanco();
      } else ultimoRegistro.current = Date.now();
    };
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      clearInterval(relogio);
      clearInterval(autosave);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      window.removeEventListener("online", salvarNoBanco);
    };
  }, [simulado.id, registrarTempo, banco, paraSalvar, chaveLocal, questoes]);

  // Salva no banco logo depois de marcar (não espera o salvamento automático).
  const salvarAgora = useRef<() => void>(() => {});
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const salvarLogo = useCallback(() => {
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => salvarAgora.current(), 600);
  }, []);
  const paraSalvarRef = useRef(paraSalvar);
  useEffect(() => {
    paraSalvarRef.current = paraSalvar;
  }, [paraSalvar]);

  // Sem "puxar para atualizar" na tela da prova (celular).
  useEffect(() => {
    const html = document.documentElement;
    const antes = [html.style.overscrollBehaviorY, document.body.style.overscrollBehaviorY];
    html.style.overscrollBehaviorY = "contain";
    document.body.style.overscrollBehaviorY = "contain";
    return () => {
      html.style.overscrollBehaviorY = antes[0];
      document.body.style.overscrollBehaviorY = antes[1];
    };
  }, []);

  // Bloqueio contra sair sem querer: o botão Voltar abre a confirmação e fechar a aba pede confirmação do navegador.
  // Recarregar a página NÃO descarta: o endereço mantém ?iniciar=1 e a prova volta na mesma tentativa.
  useEffect(() => {
    // Entrada extra no histórico: o Voltar consome ela e fica na prova.
    window.history.pushState(null, "", window.location.href);
    const aoVoltar = () => {
      if (saidaLiberada.current) return;
      window.history.pushState(null, "", window.location.href);
      destinoSaida.current = "voltar";
      setSairAberto(true);
    };
    const aoFecharAba = (e: BeforeUnloadEvent) => {
      if (saidaLiberada.current) return;
      e.preventDefault();
    };
    // Página fechada ou recarregada: manda as respostas ao banco (o navegador já guardou uma cópia).
    const aoFecharPagina = () => {
      if (saidaLiberada.current || descartada.current || !tentativaBanco.current) return;
      const corpo = JSON.stringify({ tentativa: tentativaBanco.current, respostas: paraSalvarRef.current() });
      navigator.sendBeacon(`/simulados/${idSimulado.current}/salvar`, new Blob([corpo], { type: "application/json" }));
    };
    window.addEventListener("popstate", aoVoltar);
    window.addEventListener("beforeunload", aoFecharAba);
    window.addEventListener("pagehide", aoFecharPagina);
    return () => {
      window.removeEventListener("popstate", aoVoltar);
      window.removeEventListener("beforeunload", aoFecharAba);
      window.removeEventListener("pagehide", aoFecharPagina);
    };
  }, []);

  /** Link para fora da prova: pede confirmação antes de navegar. */
  function pedirSaida(e: React.MouseEvent, href: string) {
    e.preventDefault();
    destinoSaida.current = href;
    setSairAberto(true);
  }

  // O painel lateral fica no layout: durante a prova ele começa recolhido e pergunta antes de sair.
  const { definir } = useSaida();
  const painel = useSidebar();
  useEffect(() => {
    if (!usuario) return;
    definir(pedirSaida); // só usa refs: a primeira versão serve para a prova toda
    return () => definir(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario]);
  const recolher = useRef({ feito: false, antes: true });
  useEffect(() => {
    if (!usuario || recolher.current.feito) return;
    recolher.current = { feito: true, antes: painel.open };
    painel.setOpen(false);
    const r = recolher.current;
    return () => painel.setOpen(r.antes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario]);

  /** Sair no meio da prova descarta a tentativa: na volta, o simulado recomeça do zero. */
  async function confirmarSaida() {
    if (saindo) return;
    setSaindo(true);
    saidaLiberada.current = true;
    descartada.current = true;
    ultimoRegistro.current = null;
    apagarAnotacoes(simulado.id);
    apagarTentativa(chaveLocal);
    if (banco) {
      try {
        await descartarTentativa(banco.tentativaId);
      } catch {
        // Sem conexão: a tentativa fica aberta no banco e é retomada na volta; a saída segue mesmo assim.
      }
    }
    // Navegação completa (não pelo roteador do Next): a prova não fica guardada oculta na memória
    // e nenhuma atualização pendente da ação no servidor segura o aluno na página.
    // "Voltar" leva ao painel; replace tira a prova do histórico.
    if (destinoSaida.current === "sair") {
      await sair();
      return;
    }
    window.location.replace(destinoSaida.current === "voltar" ? "/painel" : destinoSaida.current);
  }

  const entregar = useCallback(async () => {
    registrarTempo();
    ultimoRegistro.current = null;
    if (banco) {
      // A correção é feita no servidor; só sai da prova se a entrega foi gravada.
      setEntregando(true);
      setErroEntrega(null);
      const r = await entregarTentativa(banco.tentativaId, paraSalvar());
      if ("erro" in r) {
        setEntregando(false);
        setErroEntrega("Não deu para entregar agora. Verifique sua conexão e tente de novo.");
        return;
      }
    }
    // Fecha o modal antes de sair: a página anterior fica guardada oculta e o diálogo aberto bloquearia cliques no resultado.
    // Meta e Analytics: entregou, com quantas respondeu e o total (sem nota).
    const respondidas = Object.values(tentativa?.respostas ?? {}).filter((r) => r != null).length;
    entregouSimulado(chaveTentativa, simulado.id, ehGratis, respondidas, total);
    saidaLiberada.current = true;
    apagarAnotacoes(simulado.id);
    if (banco) apagarTentativa(chaveLocal);
    setEntregarAberto(false);
    atualizar((t) => ({ ...t, entregueEm: Date.now() }));
    router.push(banco ? `/simulados/${simulado.id}/fim` : `/simulados/${simulado.id}/resultado`);
  }, [atualizar, registrarTempo, router, simulado.id, banco, paraSalvar, chaveLocal, chaveTentativa, ehGratis, tentativa, total]);

  // Cronômetro crescente: mede quanto o aluno levou no simulado inteiro.
  const decorrido = tentativa && agora ? Math.max(0, Math.round(((tentativa.entregueEm ?? agora) - tentativa.inicio) / 1000)) : 0;
  const passouDoTempo = decorrido > simulado.duracaoMin * 60;

  function irPara(i: number) {
    const destino = Math.min(total - 1, Math.max(0, i));
    setDirecao(destino >= atualRef.current ? 1 : -1);
    setCartaoAberto(false);
    registrarTempo();
    questaoNaTela.current = questoes[destino].numero;
    atualRef.current = destino;
    if (tentativaRef.current && !descartada.current) salvarTentativa(chaveLocal, { ...tentativaRef.current, atual: destino });
    setAtual(destino);
    enunciadoRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // A área da questão é remontada a cada troca (animação): devolve o foco ao enunciado novo.
  const questaoAnterior = useRef(atual);
  useEffect(() => {
    if (questaoAnterior.current === atual) return;
    questaoAnterior.current = atual;
    enunciadoRef.current?.focus({ preventScroll: true });
  }, [atual]);

  const respostas = tentativa?.respostas ?? {};
  const revisar = tentativa?.revisar ?? [];
  const q = questoes[atual];
  const marcada = respostas[q.numero];
  const certoErrado = q.formato === "certo_errado";
  const emRevisao = revisar.includes(q.numero);
  const respondidas = Object.keys(respostas).length;

  function responder(letra: Letra) {
    atualizar((t) => {
      const r = { ...t.respostas };
      if (r[q.numero] === letra) delete r[q.numero];
      else r[q.numero] = letra;
      return { ...t, respostas: r };
    });
    salvarLogo();
  }

  /** Altera as anotações e guarda no navegador. */
  const anotar = useCallback(
    (fn: (a: Anotacoes) => Anotacoes) => {
      setAnotacoes((anterior) => {
        const nova = fn(anterior);
        if (chaveAnotacoes.current && !descartada.current && !saidaLiberada.current) salvarAnotacoes(simulado.id, chaveAnotacoes.current, nova);
        return nova;
      });
    },
    [simulado.id],
  );

  /** Grifa o texto selecionado dentro da questão. Devolve true quando havia seleção. */
  const grifarSelecao = useCallback(() => {
    if (!areaQuestao.current) return false;
    const novos = trechosDaSelecao(areaQuestao.current);
    if (novos.length === 0) return false;
    anotar((a) => {
      const grifos = { ...a.grifos };
      for (const { bloco, trecho } of novos) grifos[bloco] = juntarTrecho(grifos[bloco] ?? [], trecho);
      return { ...a, grifos };
    });
    window.getSelection()?.removeAllRanges();
    return true;
  }, [anotar]);

  // Com o marca-texto ligado, grifa ao soltar o mouse/dedo. Esc desliga qualquer ferramenta.
  useEffect(() => {
    const aoSoltar = () => {
      // Depois do clique: assim o clique sobre uma alternativa vê a seleção e não marca a resposta.
      if (ferramenta === "grifar") setTimeout(grifarSelecao, 0);
    };
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ferramenta && !document.querySelector("dialog[open]")) setFerramenta(null);
    };
    document.addEventListener("pointerup", aoSoltar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("pointerup", aoSoltar);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [ferramenta, grifarSelecao]);

  // No celular, arrastar o dedo rolava a tela em vez de grifar/desenhar. Com uma ferramenta ligada,
  // a rolagem por toque fica travada (desligue a ferramenta para rolar) e o marca-texto passa a
  // selecionar o texto seguindo o dedo.
  useEffect(() => {
    if (!ferramenta) return;
    const html = document.documentElement;
    const antes = html.style.touchAction;
    const antesOverflow = document.body.style.overflow;
    html.style.touchAction = "none";
    document.body.style.overflow = "hidden";
    const travar = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    // Toque dentro da área de anotação: cancela o gesto nativo (rolagem e seleção do sistema),
    // menos em botões e campos, que precisam receber o toque.
    const travar2 = (e: TouchEvent) => {
      const alvo = e.target as Element | null;
      if (!alvo?.closest(".anotando") || alvo.closest("button, a, input, select, textarea, [role=radio], dialog, header")) return;
      if (ferramenta !== "grifar" && e.cancelable) e.preventDefault();
    };
    document.addEventListener("touchmove", travar, { passive: false, capture: true });
    document.addEventListener("touchstart", travar2, { passive: false, capture: true });

    let inicio: Range | null = null;
    const rangeNoPonto = (x: number, y: number): Range | null => {
      const d = document as Document & {
        caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
        caretRangeFromPoint?: (x: number, y: number) => Range | null;
      };
      if (d.caretPositionFromPoint) {
        const p = d.caretPositionFromPoint(x, y);
        if (!p) return null;
        const r = document.createRange();
        r.setStart(p.offsetNode, p.offset);
        return r;
      }
      return d.caretRangeFromPoint?.(x, y) ?? null;
    };
    const aoTocar = (e: PointerEvent) => {
      if (ferramenta !== "grifar" || e.pointerType === "mouse") return;
      if (!areaQuestao.current?.contains(e.target as Node)) return;
      inicio = rangeNoPonto(e.clientX, e.clientY);
    };
    const aoArrastar = (e: PointerEvent) => {
      if (!inicio || e.pointerType === "mouse") return;
      const fim = rangeNoPonto(e.clientX, e.clientY);
      const sel = window.getSelection();
      if (!fim || !sel) return;
      sel.removeAllRanges();
      sel.setBaseAndExtent(inicio.startContainer, inicio.startOffset, fim.startContainer, fim.startOffset);
    };
    const aoSoltarDedo = () => {
      inicio = null;
    };
    document.addEventListener("pointerdown", aoTocar);
    document.addEventListener("pointermove", aoArrastar);
    document.addEventListener("pointerup", aoSoltarDedo);
    document.addEventListener("pointercancel", aoSoltarDedo);
    return () => {
      html.style.touchAction = antes;
      document.body.style.overflow = antesOverflow;
      document.removeEventListener("touchmove", travar, { capture: true });
      document.removeEventListener("touchstart", travar2, { capture: true });
      document.removeEventListener("pointerdown", aoTocar);
      document.removeEventListener("pointermove", aoArrastar);
      document.removeEventListener("pointerup", aoSoltarDedo);
      document.removeEventListener("pointercancel", aoSoltarDedo);
    };
  }, [ferramenta]);

  const removerGrifo = (bloco: string) => (indice: number) =>
    anotar((a) => ({ ...a, grifos: { ...a.grifos, [bloco]: (a.grifos[bloco] ?? []).filter((_, i) => i !== indice) } }));
  const grifoRemovivel = ferramenta === "grifar" || ferramenta === "borracha";
  const grifavel = (bloco: string, texto: string) => (
    <TextoGrifavel id={bloco} texto={texto} trechos={anotacoes.grifos[bloco]} removivel={grifoRemovivel} aoRemover={removerGrifo(bloco)} />
  );

  const riscadas = anotacoes.riscadas[q.numero] ?? [];
  function alternarRisco(letra: Letra) {
    const riscar = !riscadas.includes(letra);
    anotar((a) => {
      const atuais = a.riscadas[q.numero] ?? [];
      return { ...a, riscadas: { ...a.riscadas, [q.numero]: riscar ? [...atuais, letra] : atuais.filter((l) => l !== letra) } };
    });
    // Riscar a alternativa marcada desmarca a resposta.
    if (riscar && marcada === letra) responder(letra);
  }

  /** Blocos de texto visíveis na questão atual (para "Limpar anotações"). */
  const blocosDaQuestao = [
    ...(q.textoBase ? q.textoBase.conteudo.split("\n\n").map((_, i) => `texto:${q.textoBase!.id}:${i}`) : []),
    `enunciado:${q.numero}`,
    ...q.alternativas.map((a) => `alt:${q.numero}:${a.letra}`),
  ];
  const temAnotacoes =
    riscadas.length > 0 || (anotacoes.tracos[q.numero]?.length ?? 0) > 0 || blocosDaQuestao.some((b) => (anotacoes.grifos[b]?.length ?? 0) > 0);
  function limparAnotacoes() {
    anotar((a) => {
      const grifos = { ...a.grifos };
      blocosDaQuestao.forEach((b) => delete grifos[b]);
      const riscadasN = { ...a.riscadas };
      delete riscadasN[q.numero];
      const tracos = { ...a.tracos };
      delete tracos[q.numero];
      return { grifos, riscadas: riscadasN, tracos };
    });
  }

  function alternarRevisao() {
    atualizar((t) => ({
      ...t,
      revisar: t.revisar.includes(q.numero) ? t.revisar.filter((n) => n !== q.numero) : [...t.revisar, q.numero],
    }));
    salvarLogo();
  }

  /** Grade do cartão-resposta por matéria: a mesma no painel do computador e na folha do celular (células de 44px). */
  const gradeCartao = (celular: boolean) =>
    materias.map((m) => (
      <div key={m.inicio} className="flex flex-col gap-1.5">
        <span className="text-xs text-muted">{m.nome}</span>
        <div className="grid grid-cols-6 gap-1.5">
          {questoes.slice(m.inicio, m.fim + 1).map((qq, j) => {
            const i = m.inicio + j;
            const feita = respostas[qq.numero] != null;
            const rev = revisar.includes(qq.numero);
            const cur = i === atual;
            return (
              <button
                key={qq.numero}
                type="button"
                onClick={() => irPara(i)}
                aria-label={`Questão ${qq.numero}${feita ? `, respondida ${respostas[qq.numero]}` : ""}${rev ? ", para revisar" : ""}`}
                aria-current={cur ? "step" : undefined}
                className={`relative ${celular ? "h-11 text-sm" : "h-9 text-xs"} cursor-pointer rounded-md border p-0 tabular-nums ${feita ? "border-grafico bg-grafico text-white" : "bg-surface text-muted"} ${cur ? "border-fg! ring-1 ring-fg" : feita ? "" : "border-line"}`}
              >
                {qq.numero}
                {rev && <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-warn-fill" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    ));
  const legendaCartao = (
    <div className="flex flex-wrap gap-3.5 text-xs text-muted">
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-grafico" />respondida</span>
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] border border-fg" />atual</span>
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-warn-fill" />revisar</span>
    </div>
  );

  const tela = (
    <div className={`flex min-h-screen flex-col ${ferramenta ? "anotando" : ""}`}>
      <Toaster position="top-center" />
      <header ref={cabecalho} className="sticky top-0 z-10 border-b border-line bg-bg">
        {/* Celular: uma linha só (sair, questão que abre o cartão-resposta, tempo e Entregar). */}
        <div className="flex h-[52px] items-center gap-1.5 px-2 min-[960px]:hidden">
          <button
            type="button"
            aria-label="Abandonar"
            title="Abandonar esta tentativa: respostas e tempo são apagados"
            onClick={() => {
              destinoSaida.current = "/painel";
              setSairAberto(true);
            }}
            className="flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-line hover:text-fg"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setCartaoAberto(true)}
            aria-label={`Questão ${atual + 1} de ${total}. Abrir o cartão-resposta`}
            className="flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg text-[15px] font-semibold tabular-nums hover:bg-line"
          >
            {atual + 1} de {total}
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <span
            className={`flex flex-none items-center gap-1.5 px-1 text-sm tabular-nums ${passouDoTempo ? "text-warn" : "text-fg"}`}
            aria-label={`Tempo de prova: ${formatarTempo(decorrido)}`}
            role="timer"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2M10 2h4" />
            </svg>
            {formatarTempo(decorrido)}
          </span>
          <Botao onClick={() => setEntregarAberto(true)} className="flex-none">Entregar</Botao>
        </div>
        <div className="mx-auto hidden w-full max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6 py-3.5 min-[960px]:flex">
          <div className="flex items-center gap-2.5">
            {!usuario && (
              <Link href="/painel" aria-label="Meu painel" onClick={(e) => pedirSaida(e, "/painel")}>
                <LogoMark size={26} />
              </Link>
            )}
            <h1 className="text-sm font-semibold">
              {simulado.concursoCurto} · {simulado.titulo}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-base tabular-nums ${passouDoTempo ? "border-warn-fill text-warn" : "border-line bg-surface text-fg"}`}
              aria-label={`Tempo de prova: ${formatarTempo(decorrido)}`}
              title={`Tempo da prova oficial: ${simulado.duracaoMin / 60}h`}
              role="timer"
            >
              <span aria-hidden="true" className="text-sm text-muted">⏱</span>
              {formatarTempo(decorrido)}
            </span>
            {!usuario && <ThemeToggle />}
            <Botao
              variante="secundario"
              title="Abandonar esta tentativa: respostas e tempo são apagados"
              aria-label="Abandonar"
              className="px-3 sm:px-4"
              onClick={() => {
                destinoSaida.current = "/painel";
                setSairAberto(true);
              }}
            >
              {/* No celular, só o ícone (porta de saída), para caber ao lado do cronômetro e do Entregar. */}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
              <span className="hidden sm:inline">Abandonar</span>
            </Botao>
            <Botao onClick={() => setEntregarAberto(true)}>Entregar</Botao>
          </div>
        </div>
        <div className="h-[2px] bg-line min-[960px]:h-[3px]" aria-hidden="true">
          <div className="h-full bg-accent transition-[width]" style={{ width: `${(respondidas / total) * 100}%` }} />
        </div>
      </header>

      {/* A caneta cobre a página toda abaixo do cabeçalho, inclusive as laterais. */}
      <div className="relative flex-1">
      <CamadaCaneta
        tracos={anotacoes.tracos[q.numero] ?? []}
        ferramenta={ferramenta}
        aoDesenhar={(t) => anotar((a) => ({ ...a, tracos: { ...a.tracos, [q.numero]: [...(a.tracos[q.numero] ?? []), t] } }))}
        aoApagar={(i) => anotar((a) => ({ ...a, tracos: { ...a.tracos, [q.numero]: (a.tracos[q.numero] ?? []).filter((_, j) => j !== i) } }))}
      />
      <main className="mx-auto flex w-full max-w-[1120px] flex-wrap items-start gap-8 px-4 pt-4 pb-[calc(80px+env(safe-area-inset-bottom))] min-[960px]:px-6 min-[960px]:pt-5 min-[960px]:pb-16">
        <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-2" aria-labelledby="enunciado">
          <div className="flex justify-between gap-3 text-xs text-muted tabular-nums min-[960px]:text-sm">
            <span className="max-[959px]:hidden">
              Questão {String(q.numero).padStart(2, "0")} de {total}
            </span>
            <span className="min-w-0 truncate">
              {q.materia}
              <span className="min-[960px]:hidden"> · {simulado.banca}</span>
            </span>
          </div>
          {/* Barra de anotações presa logo abaixo do cabeçalho: dá para ligar e desligar em qualquer ponto da questão. */}
          <div
            className="sticky z-[5] -mx-2 flex flex-col gap-2 bg-bg px-2 py-2"
            style={{ top: alturaCabecalho }}
          >
          <div className="flex flex-nowrap items-center justify-between gap-2">
            <BarraFerramentas
              ferramenta={ferramenta}
              aoEscolher={setFerramenta}
              aoGrifarSelecao={grifarSelecao}
              aoLimpar={limparAnotacoes}
              temAnotacoes={temAnotacoes}
            />
            <div role="group" aria-label="Tamanho do texto" className="flex items-center rounded-lg border border-line bg-surface">
              <button
                type="button"
                onClick={() => mudarTamanho(-1)}
                disabled={tamanho === 0}
                aria-label="Diminuir texto"
                title="Diminuir texto"
                className="px-3 py-2 text-sm font-semibold text-fg transition hover:text-accent-text disabled:opacity-40"
              >
                A−
              </button>
              <span className="w-12 border-x border-line text-center text-xs text-muted tabular-nums" aria-live="polite">
                {Math.round(TAMANHOS[tamanho] * 100)}%
              </span>
              <button
                type="button"
                onClick={() => mudarTamanho(1)}
                disabled={tamanho === TAMANHOS.length - 1}
                aria-label="Aumentar texto"
                title="Aumentar texto"
                className="px-3 py-2 text-xl font-semibold text-fg transition hover:text-accent-text disabled:opacity-40"
              >
                A+
              </button>
            </div>
          </div>
          </div>
          <div
            key={q.numero}
            ref={areaQuestao}
            style={{ zoom: TAMANHOS[tamanho] }}
            className={`flex flex-col gap-5 ${direcao === 1 ? "questao-entra-frente" : "questao-entra-tras"} ${ferramenta === "grifar" ? "modo-grifar" : ""}`}
          >
          {q.textoBase && (
            <details open className="rounded-xl border border-line bg-surface">
              <summary className="cursor-pointer px-5 py-3 text-base font-semibold">{q.textoBase.titulo}</summary>
              <div className="flex flex-col gap-3 border-t border-line px-5 py-4 text-base leading-[1.7] whitespace-pre-line">
                {q.textoBase.conteudo.split("\n\n").map((p, i) => (
                  <p key={i}>{grifavel(`texto:${q.textoBase!.id}:${i}`, p)}</p>
                ))}
                <p className="text-sm text-muted">{q.textoBase.fonte}</p>
              </div>
            </details>
          )}
          <h1 id="enunciado" ref={enunciadoRef} tabIndex={-1} className="text-[17px] leading-[1.6] font-normal whitespace-pre-line outline-none min-[960px]:text-xl min-[960px]:leading-[1.7]">
            {grifavel(`enunciado:${q.numero}`, q.enunciado)}
          </h1>

          {/* Certo ou Errado (Cebraspe): dois botões lado a lado, sem riscar; tocar de novo deixa em branco. */}
          <div role="radiogroup" aria-labelledby="enunciado" className={certoErrado ? "grid grid-cols-2 gap-2.5" : "flex flex-col gap-2.5"}>
            {q.alternativas.map((a) => {
              const on = marcada === a.letra;
              const riscada = !certoErrado && riscadas.includes(a.letra);
              if (certoErrado)
                return (
                  <div
                    key={a.letra}
                    role="radio"
                    aria-checked={on}
                    tabIndex={0}
                    onClick={() => responder(a.letra)}
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        responder(a.letra);
                      }
                    }}
                    className={`flex min-h-16 cursor-pointer items-center justify-center rounded-[10px] border text-base font-semibold min-[960px]:min-h-[52px] ${on ? "border-grafico bg-grafico/15 text-fg" : "border-line bg-surface text-fg hover:border-muted"}`}
                  >
                    {a.texto}
                  </div>
                );
              return (
                <div
                  key={a.letra}
                  className={`flex min-h-14 items-stretch rounded-[10px] border text-base text-fg min-[960px]:min-h-[52px] ${on ? "border-grafico bg-grafico/15" : "border-line bg-surface hover:border-muted"}`}
                >
                  {/* div em vez de botão: dentro de <button> o navegador não deixa selecionar texto para grifar. */}
                  <div
                    role="radio"
                    aria-checked={on}
                    tabIndex={0}
                    onClick={() => {
                      // Arrastar para selecionar texto não marca a resposta.
                      if (!window.getSelection()?.isCollapsed) return;
                      responder(a.letra);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        responder(a.letra);
                      }
                    }}
                    className={`flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-l-[10px] py-3 pl-4 text-left ${riscada ? "text-muted" : ""}`}
                  >
                    <span
                      className={`flex h-7 w-7 flex-none items-center justify-center rounded-md text-sm font-semibold ${on ? "bg-grafico text-white" : riscada ? "bg-line text-muted" : "bg-line text-fg"}`}
                    >
                      {a.letra}
                    </span>
                    <span className={riscada ? "line-through decoration-2" : ""}>{grifavel(`alt:${q.numero}:${a.letra}`, a.texto)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => alternarRisco(a.letra)}
                    aria-pressed={riscada}
                    aria-label={riscada ? `Desfazer risco da alternativa ${a.letra}` : `Riscar alternativa ${a.letra}`}
                    title={riscada ? "Desfazer risco" : "Riscar (eliminar) esta alternativa"}
                    className={`relative z-[2] flex w-12 flex-none cursor-pointer items-center justify-center rounded-r-[10px] border-l border-line min-[960px]:w-11 min-[960px]:border-l-0 ${riscada ? "text-warn" : "text-muted hover:text-fg"}`}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="6" cy="6" r="3" />
                      <circle cx="6" cy="18" r="3" />
                      <path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
          {certoErrado && (
            <p className="text-sm text-muted">Cada erro desconta 1 ponto e em branco vale zero. Toque de novo na opção marcada para deixar em branco.</p>
          )}
          </div>

          <div className="relative z-[2] flex items-center justify-between gap-3 max-[959px]:hidden">
            <Botao tamanho="lg" icone={<IconeVoltar />} onClick={() => irPara(atual - 1)} disabled={atual === 0}>
              Anterior
            </Botao>
            <button
              type="button"
              onClick={alternarRevisao}
              aria-pressed={emRevisao}
              className={`flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium sm:h-11 sm:flex-none sm:px-4 ${emRevisao ? "border-warn-fill/50 bg-warn-soft text-warn" : "border-botao-borda bg-botao text-fg hover:bg-botao-hover"}`}
            >
              <span aria-hidden="true" className={`h-2 w-2 flex-none rounded-full ${emRevisao ? "bg-warn-fill" : "border border-current"}`} />
              <span className="truncate">{emRevisao ? "Marcada para revisar" : "Marcar para revisar"}</span>
            </button>
            <Botao tamanho="lg" icone={<IconeAvancar />} onClick={() => irPara(atual + 1)} disabled={atual === total - 1}>
              Próxima
            </Botao>
          </div>
        </section>

        <aside className="relative z-[2] flex min-w-0 flex-[1_1_280px] flex-col gap-3.5 rounded-xl border border-line bg-surface p-5 max-[959px]:hidden lg:sticky lg:top-24" aria-label="Cartão-resposta">
          <div className="flex justify-between text-sm">
            <strong>Cartão-resposta</strong>
            <span className="text-muted tabular-nums">
              {respondidas}/{total}
            </span>
          </div>
          {gradeCartao(false)}
          {legendaCartao}
        </aside>
      </main>
      </div>

      {/* Celular: Anterior, revisar e Próxima presos embaixo, perto do polegar. */}
      <nav aria-label="Navegação entre questões" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] min-[960px]:hidden">
        <div className="flex h-[52px] items-center gap-2 px-3">
          <Botao variante="secundario" className="flex-1" onClick={() => irPara(atual - 1)} disabled={atual === 0}>
            <IconeVoltar />
            Anterior
          </Botao>
          <button
            type="button"
            onClick={alternarRevisao}
            aria-pressed={emRevisao}
            aria-label={emRevisao ? "Marcada para revisar" : "Marcar para revisar"}
            title={emRevisao ? "Marcada para revisar" : "Marcar para revisar"}
            className={`flex h-10 w-12 flex-none cursor-pointer items-center justify-center rounded-lg border ${emRevisao ? "border-warn-fill/50 bg-warn-soft text-warn" : "border-botao-borda bg-botao text-muted hover:bg-botao-hover"}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill={emRevisao ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 22V4a1 1 0 0 1 1-1h11l-2 4 2 4H5" />
            </svg>
          </button>
          <Botao variante="secundario" className="flex-1" onClick={() => irPara(atual + 1)} disabled={atual === total - 1}>
            Próxima
            <IconeAvancar />
          </Botao>
        </div>
      </nav>

      <Drawer open={cartaoAberto} onOpenChange={setCartaoAberto}>
        <DrawerContent className="max-h-[86vh] border-line bg-surface text-fg">
          <DrawerHeader className="flex-row items-baseline justify-between px-5 text-left">
            <DrawerTitle className="text-lg font-semibold">Cartão-resposta</DrawerTitle>
            <DrawerDescription className="text-sm text-muted tabular-nums">
              {respondidas} de {total} respondidas
            </DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-col gap-3.5 overflow-y-auto px-5 pb-2">
            {legendaCartao}
            {gradeCartao(true)}
          </div>
          <DrawerFooter className="border-t border-line px-5 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <Botao
              onClick={() => {
                setCartaoAberto(false);
                setEntregarAberto(true);
              }}
            >
              Entregar o simulado
            </Botao>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <AlertDialog open={entregarAberto} onOpenChange={(v) => !entregando && setEntregarAberto(v)}>
        <AlertDialogContent className="w-[min(440px,calc(100vw-48px))] gap-4 rounded-[14px] border-line bg-surface p-6 text-fg sm:max-w-[440px]">
          <AlertDialogTitle className="text-xl font-bold">Entregar o simulado?</AlertDialogTitle>
          <AlertDialogDescription className="text-base leading-relaxed text-muted">
            Você respondeu <strong className="text-fg">{respondidas} de {total}</strong> questões
            {total - respondidas > 0 && (
              <>
                {" "}e deixou <strong className="text-warn">{total - respondidas} em branco</strong>
              </>
            )}
            {revisar.length > 0 && <>, com {revisar.length} marcada(s) para revisar</>}. Depois de entregar, não dá para
            mudar as respostas.
          </AlertDialogDescription>
          {erroEntrega && (
            <p role="alert" className="text-sm text-danger">
              {erroEntrega}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2.5">
            <Botao variante="secundario" onClick={() => setEntregarAberto(false)}>Continuar a prova</Botao>
            <Botao onClick={entregar} carregando={entregando}>Entregar agora</Botao>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={sairAberto} onOpenChange={(v) => !saindo && setSairAberto(v)}>
        <AlertDialogContent className="w-[min(440px,calc(100vw-48px))] gap-4 rounded-[14px] border-line bg-surface p-6 text-fg sm:max-w-[440px]">
          <AlertDialogTitle className="text-xl font-bold">Abandonar a prova?</AlertDialogTitle>
          <AlertDialogDescription className="text-base leading-relaxed text-muted">
            Se você abandonar agora, <strong className="text-fg">tudo será perdido</strong>: as respostas e o tempo desta
            tentativa são apagados e o simulado recomeça do zero na próxima vez.
          </AlertDialogDescription>
          <div className="flex flex-wrap justify-end gap-2.5">
            <Botao variante="secundario" onClick={() => void confirmarSaida()} carregando={saindo}>Abandonar e perder tudo</Botao>
            <Botao onClick={() => setSairAberto(false)} disabled={saindo} autoFocus>Continuar a prova</Botao>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
  return tela;
}

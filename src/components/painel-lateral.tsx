"use client";

import Link from "next/link";
import { EtiquetaStatus } from "@/components/etiqueta-status";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import { ArrowLeft, BarChart3, Check, ChevronsUpDown, FileText, Home, LayoutGrid, LogOut, Mail, Moon, Newspaper, NotebookPen, Plus, Settings, Sun, UserRound } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/shadcn/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/shadcn/avatar";
import { useFormStatus } from "react-dom";
import { Girando } from "@/components/ui";
import { FormSair } from "@/components/form-sair";
import { definirConcurso } from "@/app/(logada)/painel/acoes";
import type { ConcursoMenu } from "@/lib/concurso-aluno";

export type UsuarioMenu = { nome: string; email: string; admin: boolean };

/** Na prova, sair da página descarta a tentativa: a prova confirma antes de navegar. */
type AoNavegar = (e: MouseEvent, href: string) => void;

const ESTUDO = [
  { href: "/painel", rotulo: "Meu painel", icone: Home },
  { href: "/painel/simulados", rotulo: "Meus simulados", icone: FileText },
  { href: "/caderno", rotulo: "Caderno de erros", icone: NotebookPen },
  { href: "/painel/desempenho", rotulo: "Desempenho", icone: BarChart3 },
  { href: "/simulados", rotulo: "Todas as carreiras", icone: LayoutGrid },
  { href: "/noticias", rotulo: "Notícias", icone: Newspaper },
];

/** Seletor do concurso: o aluno vê o concurso atual e troca por outro dele ou escolhe um novo. */
export function SeletorConcursoMenu({
  atual,
  lista,
  aoNavegar,
  largo = false,
}: {
  atual: ConcursoMenu | null;
  lista: ConcursoMenu[];
  aoNavegar?: AoNavegar;
  largo?: boolean;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function trocar(id: string) {
    if (id === atual?.id) return;
    setErro(null);
    iniciar(async () => {
      const r = await definirConcurso(id);
      if (r.erro) setErro(r.erro);
      else router.refresh();
    });
  }

  const gatilho = (
    <button
      type="button"
      aria-label={atual ? `Concurso: ${atual.titulo}. Trocar` : "Escolher concurso"}
      className="flex max-w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1 py-1 text-left outline-none hover:text-muted focus-visible:ring-2 focus-visible:ring-grafico"
    >
      <span className={`truncate font-semibold text-fg ${largo ? "text-sm" : "text-base"}`}>{atual ? atual.titulo : "Escolher concurso"}</span>
      {pendente ? <Girando /> : <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-muted" />}
    </button>
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={pendente}>
          {gatilho}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="bottom"
          align="start"
          className="min-w-64 border-line"
        >
          {lista.length > 0 && <DropdownMenuLabel className="text-xs text-muted">Meus concursos</DropdownMenuLabel>}
          {lista.map((c) => (
            <DropdownMenuItem
              key={c.id}
              onSelect={(e) => {
                if (aoNavegar && c.id !== atual?.id) {
                  // Na prova, trocar de concurso leva ao painel: passa pela confirmação de sair.
                  aoNavegar(e as unknown as MouseEvent, "/painel");
                  if (e.defaultPrevented) return;
                }
                trocar(c.id);
              }}
              className="gap-2.5"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-fg">{c.titulo}</span>
              </span>
              <EtiquetaStatus cargo={c} />
              {c.id === atual?.id && <Check aria-label="atual" className="size-4 text-fg" />}
            </DropdownMenuItem>
          ))}
          {lista.length > 0 && <DropdownMenuSeparator className="bg-line" />}
          <DropdownMenuItem asChild className="gap-2.5">
            <Link href="/simulados" onClick={(e) => aoNavegar?.(e, "/simulados")}>
              <Plus aria-hidden="true" className="size-4" />
              Adicionar concurso
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {erro && <p className="px-1 text-xs text-danger">{erro}</p>}
    </div>
  );
}

function BotaoTema() {
  function alternar() {
    const atual = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    const novo = atual === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", novo);
    try {
      localStorage.setItem("theme", novo);
    } catch {}
  }
  return (
    <SidebarMenuButton onClick={alternar} tooltip="Trocar tema">
      <Sun aria-hidden="true" className="icon-sun" />
      <Moon aria-hidden="true" className="icon-moon" />
      <span className="icon-sun">Tema claro</span>
      <span className="icon-moon">Tema escuro</span>
    </SidebarMenuButton>
  );
}

/** Painel lateral da área logada (Sidebar do shadcn): concurso no topo, navegação e conta no rodapé. */
export function PainelLateral({
  usuario,
  contato,
  sair,
  aoNavegar,
  revisoesHoje = 0,
}: {
  usuario: UsuarioMenu;
  contato: string;
  /** Questões do caderno de erros que vencem hoje (atrasadas incluídas): número no item do menu. */
  revisoesHoje?: number;
  /** Formulário de sair (servidor) ou, na prova, um botão que confirma antes. */
  sair: ReactNode;
  aoNavegar?: AoNavegar;
}) {
  const caminho = usePathname();
  const { setOpenMobile } = useSidebar();
  const { saida } = useSaida();
  const navegar = aoNavegar ?? saida ?? undefined;
  const ativo = (href: string) => caminho === href || (href !== "/painel" && caminho.startsWith(href + "/"));
  const conta = [
    { href: "/conta", rotulo: "Minha conta", icone: UserRound },
    ...(usuario.admin ? [{ href: "/admin", rotulo: "Administração", icone: Settings }] : []),
  ];
  const inicial = (usuario.nome || usuario.email || "?").trim().charAt(0).toUpperCase();

  const item = (i: { href: string; rotulo: string; icone: typeof Home }) => (
    <SidebarMenuItem key={i.href}>
      <SidebarMenuButton asChild isActive={ativo(i.href)} tooltip={i.rotulo}>
        <Link
          href={i.href}
          className="relative"
          aria-current={ativo(i.href) ? "page" : undefined}
          onClick={(e) => {
            navegar?.(e, i.href);
            if (!e.defaultPrevented) setOpenMobile(false);
          }}
        >
          <i.icone aria-hidden="true" />
          <span>{i.rotulo}</span>
          {i.href === "/caderno" && revisoesHoje > 0 && (
            <span aria-hidden="true" className="absolute top-1.5 right-1.5 hidden size-2 rounded-full bg-grafico group-data-[collapsible=icon]:block" />
          )}
        </Link>
      </SidebarMenuButton>
      {i.href === "/caderno" && revisoesHoje > 0 && (
        <SidebarMenuBadge className="bg-grafico text-white peer-hover/menu-button:text-white peer-data-[active=true]/menu-button:text-white" aria-label={`${revisoesHoje} para revisar hoje`}>
          {revisoesHoje}
        </SidebarMenuBadge>
      )}
    </SidebarMenuItem>
  );

  return (
    <Sidebar collapsible="icon" aria-label="Menu">
      <SidebarHeader className="flex-row items-center gap-1 p-2">
        <BotaoPainel />
        <span className="truncate text-sm font-medium text-muted group-data-[collapsible=icon]:hidden">{tituloDaPagina(caminho)}</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-muted">Estudo</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{ESTUDO.map(item)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarSeparator className="mx-4 w-auto bg-line" />
        <SidebarGroup>
          <SidebarGroupLabel className="text-muted">Conta</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{conta.map(item)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <BotaoTema />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Ajuda e contato">
              <a href={`mailto:${contato}`}>
                <Mail aria-hidden="true" />
                <span>Ajuda e contato</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" tooltip={usuario.nome || usuario.email} className="mt-1 border-t border-line pt-3 group-data-[collapsible=icon]:border-0">
                  <Avatar className="size-8 rounded-full">
                    <AvatarFallback className="rounded-full bg-grafico text-sm font-semibold text-white">{inicial}</AvatarFallback>
                  </Avatar>
                  <span className="grid min-w-0 flex-1 text-left leading-tight">
                    <span className="truncate text-sm font-medium">{usuario.nome || "Minha conta"}</span>
                    <span className="truncate text-xs text-muted">{usuario.email}</span>
                  </span>
                  <ChevronsUpDown aria-hidden="true" className="ml-auto size-4 text-muted" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56 border-line">
                <DropdownMenuLabel className="font-normal">
                  <span className="block truncate text-sm font-medium text-fg">{usuario.nome || "Minha conta"}</span>
                  <span className="block truncate text-xs text-muted">{usuario.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-line" />
                {[
                  ["/conta", "Minha conta"],
                  ["/termos", "Termos de uso"],
                  ["/privacidade", "Política de privacidade"],
                ].map(([href, rotulo]) => (
                  <DropdownMenuItem key={href} asChild>
                    <Link href={href} onClick={(e) => navegar?.(e, href)}>
                      {rotulo}
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator className="bg-line" />
                {sair}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

/** Ícone para esconder ou mostrar o painel (Ctrl/Cmd+B também funciona). */
export function BotaoPainel({ celular = false }: { celular?: boolean }) {
  const { state } = useSidebar();
  // Sem depender do tamanho da tela no rótulo: o servidor não sabe se é celular (evita erro de hidratação).
  const rotulo = celular ? "Abrir menu" : state === "expanded" ? "Esconder painel" : "Mostrar painel";
  return <SidebarTrigger aria-label={rotulo} title={rotulo} className="size-10 shrink-0 rounded-lg hover:bg-line" />;
}

function TextoSair() {
  const { pending } = useFormStatus();
  return (
    <>
      {pending ? <Girando /> : <LogOut aria-hidden="true" className="size-4" />}
      Sair
    </>
  );
}

/** Item "Sair" do menu do usuário: envia o formulário de sair e mostra o carregamento até terminar. */
export function ItemSair({ acao }: { acao: () => Promise<void> }) {
  const { saida } = useSaida();
  return (
    <FormSair acao={acao}>
      <DropdownMenuItem
        asChild
        onSelect={(e) => e.preventDefault()}
        onClick={(e) => {
          if (saida) saida(e, "sair"); // na prova: confirma antes (e a própria prova faz o sair)
        }}
      >
        <button type="submit" className="w-full cursor-pointer">
          <TextoSair />
        </button>
      </DropdownMenuItem>
    </FormSair>
  );
}

/** Subpáginas com link "Voltar" para a página de cima (o painel e as páginas do menu não precisam). */
function paginaDeCima(caminho: string): string | null {
  if (/^\/admin\/simulados\/acessos/.test(caminho)) return "/admin/simulados";
  if (/^\/admin\/.+/.test(caminho)) return "/admin";
  if (/^\/simulados\/[^/]+\/resultado/.test(caminho)) return "/painel/simulados";
  return null;
}

/** Linha no topo do conteúdo (computador): botão do painel, "Voltar" nas subpáginas e o título do painel. */
export function TopoConteudo({ seletor }: { seletor?: ReactNode }) {
  const caminho = usePathname();
  const cima = paginaDeCima(caminho);
  return (
    <div className="mx-auto hidden min-h-14 w-full max-w-[1120px] items-center gap-2 px-6 pt-4 md:flex">
      {cima && (
        <Link href={cima} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm text-muted hover:bg-line hover:text-fg">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar
        </Link>
      )}
      <div className="min-w-0">{seletor}</div>
    </div>
  );
}

/** Seletor do concurso no topo do conteúdo (pergunta antes de sair, na prova). */
export function SeletorTopo({ atual, lista }: { atual: ConcursoMenu | null; lista: ConcursoMenu[] }) {
  const { saida } = useSaida();
  return <SeletorConcursoMenu atual={atual} lista={lista} aoNavegar={saida ?? undefined} />;
}

const TITULOS: [RegExp, string][] = [
  [/^\/painel$/, "Meu painel"],
  [/^\/painel\/simulados/, "Meus simulados"],
  [/^\/painel\/desempenho/, "Desempenho"],
  [/^\/caderno/, "Caderno de erros"],
  [/^\/simulados\/[^/]+\/resultado/, "Resultado"],
  [/^\/simulados\/[^/]+$/, "Simulado"],
  [/^\/simulados/, "Todas as carreiras"],
  [/^\/noticias/, "Notícias"],
  [/^\/conta/, "Minha conta"],
  [/^\/admin/, "Administração"],
  [/^\/comprar/, "Comprar simulado"],
  [/^\/comecar/, "Escolher concurso"],
];
function tituloDaPagina(caminho: string) {
  return TITULOS.find(([r]) => r.test(caminho))?.[1] ?? "";
}

/** Barra do celular: botão do menu e o concurso em largura total (fixa no topo). */
export function BarraCelular({ atual, lista }: { atual: ConcursoMenu | null; lista: ConcursoMenu[] }) {
  return (
    <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-bg px-3 md:hidden">
      <BotaoPainel celular />
      <div className="min-w-0 flex-1">
        <SeletorCelular atual={atual} lista={lista} />
      </div>
    </div>
  );
}

function SeletorCelular({ atual, lista }: { atual: ConcursoMenu | null; lista: ConcursoMenu[] }) {
  const { saida } = useSaida();
  return <SeletorConcursoMenu atual={atual} lista={lista} aoNavegar={saida ?? undefined} largo />;
}

/** A prova registra aqui a confirmação de saída: o painel (que fica no layout) pergunta antes de navegar. */
const SaidaContexto = createContext<{ saida: AoNavegar | null; definir: (f: AoNavegar | null) => void }>({
  saida: null,
  definir: () => {},
});
export const useSaida = () => useContext(SaidaContexto);

/**
 * Moldura da área logada no navegador: o painel lateral (já renderizado no servidor) fica montado
 * entre as páginas e só o conteúdo troca. Visitante vê o cabeçalho e o rodapé do site.
 */
export function MolduraCliente({
  aluno,
  aberto,
  lateral,
  topo,
  rodape,
  seletor,
  children,
}: {
  seletor?: ReactNode;
  aluno: boolean;
  aberto: boolean;
  lateral?: ReactNode;
  topo?: ReactNode;
  rodape?: ReactNode;
  children: ReactNode;
}) {
  const caminho = usePathname();
  const [saida, setSaida] = useState<{ f: AoNavegar | null }>({ f: null });
  const contexto = { saida: saida.f, definir: (f: AoNavegar | null) => setSaida({ f }) };
  if (!aluno) {
    // A prova de quem não entrou (prévia) ocupa a tela toda, sem o cabeçalho do site.
    if (/^\/simulados\/[^/]+$/.test(caminho)) return <>{children}</>;
    return (
      <>
        {topo}
        {children}
        {rodape}
      </>
    );
  }
  return (
    <SaidaContexto.Provider value={contexto}>
      <SidebarProvider defaultOpen={aberto}>
        {lateral}
        <SidebarInset className="min-w-0 bg-bg pt-14 md:pt-0">
          {!/^\/simulados\/[^/]+$/.test(caminho) && <TopoConteudo seletor={seletor} />}
          {children}
        </SidebarInset>
      </SidebarProvider>
    </SaidaContexto.Provider>
  );
}

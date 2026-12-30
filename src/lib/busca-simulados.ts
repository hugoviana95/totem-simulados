import "server-only";
import { getUsuario } from "./auth";
import { cliente } from "./banco";
import { catalogo } from "./catalogo";
import { SIMULADOS, type Carreira, type Simulado } from "./dados";

/** Situação de um simulado para o aluno logado. */
export type EstadoSimulado = "feito" | "liberado" | "gratis" | "pago";

export type ItemBusca = {
  /** id do cargo (concurso + cargo) */
  id: string;
  orgao: string;
  orgaoCurto: string;
  /** Órgão do edital (menu de carreiras). */
  orgaoId?: string;
  cargo: string;
  banca: string;
  uf: string;
  situacao: "aberto" | "previsto" | "encerrado";
  status?: import("./dados").StatusCertame;
  /** Etiqueta própria (concursos.etiqueta), no lugar do status. */
  etiqueta?: string;
  vagas?: number;
  dataProva: string;
  simulados: { id: string; titulo: string; estado: EstadoSimulado; nota?: number; preco?: number; fase?: Simulado["fase"]; avaliacao?: Simulado["avaliacao"] }[];
};

/**
 * Todos os concursos/cargos do catálogo, com os simulados de cada um e a situação
 * de cada simulado para o aluno (feito, liberado, grátis ou pago).
 * Sem banco (prévia): dados de exemplo.
 */
export async function buscaDeSimulados(): Promise<{
  itens: ItemBusca[];
  carreiras: Carreira[];
  exemplo: boolean;
  /** Simulado de exemplo grátis (fora dos concursos) e se o aluno já o fez. */
  simuladoExemplo: { simulado: Simulado; feito: boolean } | null;
}> {
  const db = await cliente();
  if (!db) return { itens: exemplo(), carreiras: CARREIRAS_EXEMPLO, exemplo: true, simuladoExemplo: null };
  // A página é pública: sem login, mostra só o catálogo (nada de questões), sem o estado de cada simulado.
  const usuario = await getUsuario();
  const vazio = Promise.resolve({ data: [] as { simulado_id: string; entregue_em?: string | null; nota?: number }[] });

  const [{ editais, simulados, carreiras, exemplo: doExemplo }, { data: tentativas }, { data: acessos }] = await Promise.all([
    catalogo(),
    usuario
      ? db.from("tentativas").select("simulado_id, entregue_em, nota").eq("usuario_id", usuario.id).order("iniciada_em")
      : vazio,
    usuario ? db.from("acessos").select("simulado_id").eq("usuario_id", usuario.id) : vazio,
  ]);

  // O 1º simulado de cada cargo é o grátis da conta (resgatar_primeiro_gratis): aparece como grátis para
  // visitante e para quem ainda não usou o seu.
  const gratisLivre = usuario ? Boolean((await db.rpc("gratis_disponivel")).data) : true;
  const porId = new Map(simulados.map((s) => [s.id, s]));
  const liberados = new Set((acessos ?? []).map((a) => a.simulado_id as string));
  const ultimaNota = new Map<string, number>();
  (tentativas ?? []).filter((t) => t.entregue_em).forEach((t) => ultimaNota.set(t.simulado_id as string, Math.round(Number(t.nota))));

  return {
    exemplo: false,
    simuladoExemplo: doExemplo ? { simulado: doExemplo, feito: ultimaNota.has(doExemplo.id) } : null,
    carreiras,
    itens: editais.map((e) => ({
      id: e.id,
      orgao: e.orgao,
      orgaoCurto: e.orgaoCurto,
      orgaoId: e.orgaoId,
      cargo: e.cargo,
      banca: e.banca,
      uf: e.uf,
      situacao: e.situacao,
      status: e.status,
      etiqueta: e.etiqueta,
      vagas: e.vagas,
      dataProva: e.dataProva,
      simulados: e.simulados
        .map((id) => porId.get(id))
        .filter((s) => s != null)
        .map((s) => {
          // Tentativa aberta não conta: sair da prova no meio descarta a tentativa.
          const estado: EstadoSimulado = ultimaNota.has(s.id)
            ? "feito"
            : liberados.has(s.id)
              ? "liberado"
              : s.status === "gratis" || (gratisLivre && s.id === e.simulados[0])
                ? "gratis"
                : "pago";
          return { id: s.id, titulo: s.titulo, estado, nota: ultimaNota.get(s.id), preco: s.preco, fase: s.fase, avaliacao: s.avaliacao };
        }),
    })),
  };
}

function exemplo(): ItemBusca[] {
  const s = (i: number) => SIMULADOS[i];
  return [
    {
      id: "pcpe-2026-agente",
      orgao: "Polícia Civil de Pernambuco",
      orgaoCurto: "PC PE",
      orgaoId: "pcpe",
      cargo: "Agente de Polícia",
      banca: "Cebraspe",
      uf: "PE",
      situacao: "aberto",
      dataProva: "a definir",
      simulados: [{ id: s(0).id, titulo: s(0).titulo, fase: s(0).fase, estado: "feito", nota: 68 }],
    },
    {
      id: "gm-campinas",
      orgao: "Guarda Municipal de Campinas",
      orgaoCurto: "GM Campinas",
      cargo: "Guarda Municipal",
      banca: "Vunesp",
      uf: "SP",
      situacao: "aberto",
      dataProva: "21/03/2027",
      simulados: [
        { id: s(1).id, titulo: s(1).titulo, fase: s(1).fase, estado: "gratis" },
        { id: s(2).id, titulo: s(2).titulo, fase: s(2).fase, estado: "pago", preco: s(2).preco },
      ],
    },
    {
      id: "pm-sp",
      orgao: "Polícia Militar de SP",
      orgaoCurto: "PM SP",
      orgaoId: "pmesp",
      cargo: "Soldado",
      banca: "Vunesp",
      uf: "SP",
      situacao: "previsto",
      dataProva: "28/02/2027",
      simulados: [],
    },
  ];
}

const CARREIRAS_EXEMPLO: Carreira[] = [
  {
    id: "pm",
    nome: "Polícia Militar",
    orgaos: [
      { id: "pmba", sigla: "PMBA", nome: "Polícia Militar da Bahia", uf: "BA" },
      { id: "pmerj", sigla: "PMERJ", nome: "Polícia Militar do Estado do Rio de Janeiro", uf: "RJ" },
      { id: "pmesp", sigla: "PMESP", nome: "Polícia Militar do Estado de São Paulo", uf: "SP" },
    ],
  },
  {
    id: "pc",
    nome: "Polícia Civil",
    orgaos: [
      { id: "pcba", sigla: "PCBA", nome: "Polícia Civil da Bahia", uf: "BA" },
      { id: "pcpa", sigla: "PCPA", nome: "Polícia Civil do Pará", uf: "PA" },
      { id: "pcpe", sigla: "PCPE", nome: "Polícia Civil de Pernambuco", uf: "PE" },
      { id: "pcsp", sigla: "PCSP", nome: "Polícia Civil do Estado de São Paulo", uf: "SP" },
    ],
  },
  { id: "pf", nome: "Polícia Federal", orgaos: [{ id: "pf", sigla: "PF", nome: "Polícia Federal", uf: "" }] },
];

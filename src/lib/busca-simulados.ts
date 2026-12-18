import "server-only";
import { exigirUsuario } from "./auth";
import { cliente } from "./banco";
import { catalogo } from "./catalogo";
import { SIMULADOS } from "./dados";

/** Situação de um simulado para o aluno logado. */
export type EstadoSimulado = "andamento" | "feito" | "liberado" | "gratis" | "pago";

export type ItemBusca = {
  /** id do cargo (concurso + cargo) */
  id: string;
  orgao: string;
  orgaoCurto: string;
  cargo: string;
  banca: string;
  uf: string;
  situacao: "aberto" | "previsto" | "encerrado";
  dataProva: string;
  simulados: { id: string; titulo: string; estado: EstadoSimulado; nota?: number; preco?: number }[];
};

/**
 * Todos os concursos/cargos do catálogo, com os simulados de cada um e a situação
 * de cada simulado para o aluno (em andamento, feito, liberado, grátis ou pago).
 * Sem banco (prévia): dados de exemplo.
 */
export async function buscaDeSimulados(): Promise<{ itens: ItemBusca[]; exemplo: boolean }> {
  const db = await cliente();
  if (!db) return { itens: exemplo(), exemplo: true };
  const usuario = await exigirUsuario("/simulados");

  const [{ editais, simulados }, { data: tentativas }, { data: acessos }] = await Promise.all([
    catalogo(),
    db.from("tentativas").select("simulado_id, entregue_em, nota").eq("usuario_id", usuario.id).order("iniciada_em"),
    db.from("acessos").select("simulado_id").eq("usuario_id", usuario.id),
  ]);

  const porId = new Map(simulados.map((s) => [s.id, s]));
  const liberados = new Set((acessos ?? []).map((a) => a.simulado_id as string));
  const andamento = new Set((tentativas ?? []).filter((t) => !t.entregue_em).map((t) => t.simulado_id as string));
  const ultimaNota = new Map<string, number>();
  (tentativas ?? []).filter((t) => t.entregue_em).forEach((t) => ultimaNota.set(t.simulado_id as string, Math.round(Number(t.nota))));

  return {
    exemplo: false,
    itens: editais.map((e) => ({
      id: e.id,
      orgao: e.orgao,
      orgaoCurto: e.orgaoCurto,
      cargo: e.cargo,
      banca: e.banca,
      uf: e.uf,
      situacao: e.situacao,
      dataProva: e.dataProva,
      simulados: e.simulados
        .map((id) => porId.get(id))
        .filter((s) => s != null)
        .map((s) => {
          const estado: EstadoSimulado = andamento.has(s.id)
            ? "andamento"
            : ultimaNota.has(s.id)
              ? "feito"
              : liberados.has(s.id)
                ? "liberado"
                : s.status === "gratis"
                  ? "gratis"
                  : "pago";
          return { id: s.id, titulo: s.titulo, estado, nota: ultimaNota.get(s.id), preco: s.preco };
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
      cargo: "Agente de Polícia",
      banca: "Cebraspe",
      uf: "PE",
      situacao: "aberto",
      dataProva: "a definir",
      simulados: [{ id: s(0).id, titulo: s(0).titulo, estado: "feito", nota: 68 }],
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
        { id: s(1).id, titulo: s(1).titulo, estado: "gratis" },
        { id: s(2).id, titulo: s(2).titulo, estado: "pago", preco: s(2).preco },
      ],
    },
    {
      id: "pm-sp",
      orgao: "Polícia Militar de SP",
      orgaoCurto: "PM SP",
      cargo: "Soldado",
      banca: "Vunesp",
      uf: "SP",
      situacao: "previsto",
      dataProva: "28/02/2027",
      simulados: [],
    },
  ];
}

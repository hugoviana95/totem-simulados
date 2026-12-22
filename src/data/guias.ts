/**
 * Informações do edital de cada cargo, para a página pública /concursos/<cargo>.
 * Só dados conferidos no edital oficial (link em `edital`). Cargo sem guia mostra só o que está no banco.
 */
export type Guia = {
  resumo: string;
  vagas?: string;
  salario?: string;
  escolaridade?: string;
  taxa?: string;
  requisitos?: string[];
  etapas?: string[];
  /** Edital de referência do guia, mostrado no topo da página para não confundir com outros editais do mesmo órgão. */
  edital: { nome: string; data: string; url?: string; /** Cópia do PDF em public/editais/. */ pdf?: string };
};

export const GUIAS: Record<string, Guia> = {
  "pc-ac-2026-investigador": {
    resumo:
      "Concurso da Polícia Civil do Acre para Oficial Investigador de Polícia, organizado pelo IDECAN. O mesmo edital tem 139 vagas para seis cargos, e as vagas de Investigador são distribuídas por município.",
    vagas: "74",
    salario: "R$ 6.342,07",
    escolaridade: "Nível superior em qualquer área",
    taxa: "R$ 105,00",
    requisitos: ["Diploma de curso superior reconhecido pelo MEC", "CNH categoria AB", "Ter 18 anos na posse"],
    etapas: [
      "Provas objetiva (100 questões) e discursiva em 28/02/2027 (data retificada)",
      "Prova de títulos",
      "Prova de aptidão física",
      "Exame psicotécnico",
      "Exame médico e toxicológico",
      "Investigação criminal e social",
    ],
    edital: { nome: "Edital nº 001 SEAD/PCAC (IDECAN)", data: "05/11/2026", pdf: "/editais/pc-ac-2026.pdf" },
  },
  "pmerj-cfo-2027-oficial-cfo": {
    resumo:
      "Concurso da Polícia Militar do Rio de Janeiro para o Curso de Formação de Oficiais (CFO), organizado pela Fundação Cesgranrio. Quem passa entra como Cadete PM e sai do curso como Aspirante a Oficial.",
    vagas: "100 (70 ampla, 20 negros e indígenas, 10 hipossuficientes)",
    salario: "R$ 4.604,13 como Cadete; R$ 10.389,61 como Aspirante; R$ 11.544,00 como 2º Tenente",
    escolaridade: "Bacharel em Direito",
    taxa: "R$ 173,89",
    requisitos: [
      "Bacharel em Direito",
      "Ter de 18 a 32 anos",
      "Altura mínima de 1,60 m (homens) e 1,55 m (mulheres)",
      "Nacionalidade brasileira ou portuguesa",
    ],
    etapas: [
      "Prova objetiva (80 questões, mínimo de 60% e sem zerar matéria) em 20/02/2027",
      "Prova discursiva",
      "Verificação de requisitos (FIC)",
      "Exame de saúde",
      "Exame de requisitos físicos",
      "Avaliação psicológica",
      "Exame social e toxicológico",
      "Avaliação documental",
    ],
    edital: { nome: "Edital de Abertura nº 001/2026 – CFO/PMERJ (Fundação Cesgranrio)", data: "16/12/2026", url: "https://www.cesgranrio.org.br", pdf: "/editais/pmerj-cfo-2027.pdf" },
  },
  "pcpe-2026-agente-de-policia": {
    resumo:
      "Concurso da Polícia Civil de Pernambuco para Agente de Polícia, organizado pelo Cebraspe. O mesmo edital tem 1.315 vagas para Agente, Escrivão e Delegado.",
    vagas: "1.200",
    salario: "R$ 5.667,92",
    escolaridade: "Nível superior em qualquer área",
    taxa: "R$ 250,00",
    requisitos: ["Diploma de curso superior reconhecido pelo MEC", "CNH categoria B ou superior", "Ter 18 anos completos na posse", "Nacionalidade brasileira ou portuguesa"],
    etapas: [
      "Provas objetivas e discursiva em 07/03/2027, à tarde",
      "Exames médicos",
      "Prova de capacidade física",
      "Avaliação psicológica",
      "Investigação social",
      "Curso de formação profissional",
    ],
    edital: { nome: "Edital nº 1 – PC PE 2026 (Portaria Conjunta SAD/SDS nº 306, Cebraspe)", data: "02/10/2026", url: "https://cdn.cebraspe.org.br/concursos/PC_PE_26/arquivos/19E649EFD47D414D072E0EBB585FDBE3E315F1A3D8F6C94626FB29E70ECB66FB.pdf", pdf: "/editais/pc-pe-2026.pdf" },
  },
  "pcpe-2026-escrivao-de-policia": {
    resumo:
      "Concurso da Polícia Civil de Pernambuco para Escrivão de Polícia, organizado pelo Cebraspe. O mesmo edital tem 1.315 vagas para Agente, Escrivão e Delegado.",
    vagas: "70",
    salario: "R$ 5.667,92",
    escolaridade: "Nível superior em qualquer área",
    taxa: "R$ 250,00",
    requisitos: ["Diploma de curso superior reconhecido pelo MEC", "CNH categoria B ou superior", "Ter 18 anos completos na posse", "Nacionalidade brasileira ou portuguesa"],
    etapas: [
      "Provas objetivas e discursiva em 07/03/2027, pela manhã",
      "Exames médicos",
      "Prova de capacidade física",
      "Prova prática de digitação",
      "Avaliação psicológica",
      "Investigação social",
      "Curso de formação profissional",
    ],
    edital: { nome: "Edital nº 1 – PC PE 2026 (Portaria Conjunta SAD/SDS nº 306, Cebraspe)", data: "02/10/2026", url: "https://cdn.cebraspe.org.br/concursos/PC_PE_26/arquivos/19E649EFD47D414D072E0EBB585FDBE3E315F1A3D8F6C94626FB29E70ECB66FB.pdf", pdf: "/editais/pc-pe-2026.pdf" },
  },
  "pm-sp-2027-aluno-soldado": {
    resumo:
      "Concurso da Polícia Militar do Estado de São Paulo para Aluno-Soldado PM, organizado pela Vunesp. O Corpo de Bombeiros de SP faz parte da PM, então o mesmo concurso vale para quem quer ser bombeiro.",
    vagas: "2.000",
    salario: "R$ 5.482,51 (remuneração inicial)",
    escolaridade: "Ensino médio completo",
    taxa: "R$ 110,00",
    requisitos: [
      "Ser brasileiro",
      "Ter de 17 a 30 anos",
      "Altura mínima de 1,60 m (homens) e 1,55 m (mulheres)",
      "Ensino médio completo",
    ],
    etapas: [
      "Prova objetiva (60 questões) e redação",
      "Exames de aptidão física",
      "Exames de saúde",
      "Exames psicológicos",
      "Análise de documentos e investigação social",
    ],
    edital: { nome: "Edital DP-4/321/26 – Aluno-Soldado PM (Vunesp)", data: "novembro de 2026", url: "https://dhg1h5j42swfq.cloudfront.net/2026/11/05092636/edital-pm-sp-soldado-2026.pdf", pdf: "/editais/pm-sp-2026.pdf" },
  },
  "ppen-pe-2026-policial-penal": {
    resumo:
      "Concurso da Secretaria de Administração Penitenciária e Ressocialização de Pernambuco (SEAP) para Policial Penal, organizado pelo Cebraspe.",
    vagas: "700",
    salario: "R$ 5.667,92 (vencimento-base mais gratificação de risco)",
    escolaridade: "Nível superior em qualquer área",
    taxa: "R$ 250,00",
    requisitos: ["Diploma de curso superior reconhecido pelo MEC", "CNH categoria B ou superior", "Nacionalidade brasileira ou portuguesa"],
    etapas: [
      "Provas objetivas e discursiva (Cebraspe)",
      "Exames médicos",
      "Exame de aptidão física",
      "Avaliação psicológica",
      "Investigação social",
      "Curso de formação profissional",
    ],
    edital: { nome: "Edital do concurso de Policial Penal de PE (Portaria Conjunta SAD/SEAP nº 320, Cebraspe)", data: "03/11/2026", pdf: "/editais/policia-penal-pe-2026.pdf" },
  },
  "cbmpe-2026-soldado": {
    resumo:
      "Concurso do Corpo de Bombeiros Militar de Pernambuco para Soldado, organizado pelo Instituto AOCP. O edital é o mesmo da PM PE, mas a prova dos bombeiros é outra, em data própria.",
    vagas: "510",
    salario: "R$ 5.617,92 (soldo inicial)",
    escolaridade: "Ensino médio completo",
    taxa: "R$ 180,00",
    requisitos: ["Ter de 18 a 30 anos", "Altura mínima de 1,65 m (homens) e 1,60 m (mulheres)", "Ensino médio completo"],
    etapas: [
      "Prova objetiva (60 questões, mínimo de 30% por bloco) e redação",
      "Exames médicos",
      "Exame de aptidão física",
      "Avaliação psicológica",
      "Investigação social",
      "Curso de formação profissional",
    ],
    edital: { nome: "Edital do concurso PM PE e CBM PE 2026 (Instituto AOCP)", data: "29/09/2026", pdf: "/editais/pm-cbm-pe-2026.pdf" },
  },
};

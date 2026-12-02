export const KPI_PESSOAS_CRITERIOS = [
  {
    criterio: "PRODUTIVIDADE",
    nome: "Produtividade",
    pilar: "RESULTADO",
    pilarLabel: "Resultado",
    peso: 20,
    descricao:
      "Entrega das atividades programadas e capacidade de execução.",
  },
  {
    criterio: "QUALIDADE",
    nome: "Qualidade",
    pilar: "RESULTADO",
    pilarLabel: "Resultado",
    peso: 20,
    descricao:
      "Qualidade da execução, consistência e prevenção de retrabalho.",
  },
  {
    criterio: "COMPROMETIMENTO",
    nome: "Comprometimento",
    pilar: "COMPORTAMENTO",
    pilarLabel: "Comportamento",
    peso: 10,
    descricao:
      "Pontualidade, responsabilidade e cumprimento dos combinados.",
  },
  {
    criterio: "SEGURANCA",
    nome: "Segurança",
    pilar: "COMPORTAMENTO",
    pilarLabel: "Comportamento",
    peso: 10,
    descricao:
      "Cumprimento das normas, procedimentos e boas práticas.",
  },
  {
    criterio: "TRABALHO_EQUIPE",
    nome: "Trabalho em equipe",
    pilar: "COMPORTAMENTO",
    pilarLabel: "Comportamento",
    peso: 10,
    descricao:
      "Cooperação, comunicação e apoio aos colegas.",
  },
  {
    criterio: "ORGANIZACAO",
    nome: "Organização",
    pilar: "COMPORTAMENTO",
    pilarLabel: "Comportamento",
    peso: 5,
    descricao:
      "Cuidado com ferramentas, ambiente e organização do trabalho.",
  },
  {
    criterio: "CONHECIMENTO_TECNICO",
    nome: "Conhecimento técnico",
    pilar: "EVOLUCAO",
    pilarLabel: "Evolução",
    peso: 10,
    descricao:
      "Capacidade de diagnosticar, compreender e resolver problemas.",
  },
  {
    criterio: "INICIATIVA",
    nome: "Iniciativa",
    pilar: "EVOLUCAO",
    pilarLabel: "Evolução",
    peso: 8,
    descricao:
      "Capacidade de identificar problemas e propor melhorias.",
  },
  {
    criterio: "DESENVOLVIMENTO",
    nome: "Desenvolvimento",
    pilar: "EVOLUCAO",
    pilarLabel: "Evolução",
    peso: 7,
    descricao:
      "Interesse em aprender, evoluir e compartilhar conhecimento.",
  },
] as const;

export type CriterioKpiPessoas =
  (typeof KPI_PESSOAS_CRITERIOS)[number]["criterio"];

export type PilarKpiPessoas =
  (typeof KPI_PESSOAS_CRITERIOS)[number]["pilar"];

export type ItemNotaKpiPessoas = {
  criterio: string;
  nota: number;
};

export function normalizarCompetenciaKpi(
  valor: string | undefined | null
) {
  if (
    valor &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(valor)
  ) {
    return valor;
  }

  const agora = new Date();

  const partes =
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
    }).formatToParts(agora);

  const ano =
    partes.find(
      (item) => item.type === "year"
    )?.value ?? "";

  const mes =
    partes.find(
      (item) => item.type === "month"
    )?.value ?? "";

  return `${ano}-${mes}`;
}

export function rotuloCompetenciaKpi(
  competencia: string
) {
  const [ano, mes] =
    competencia
      .split("-")
      .map(Number);

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(
    new Date(
      Date.UTC(
        ano,
        mes - 1,
        1
      )
    )
  );
}

export function calcularNotasKpiPessoas(
  itens: ItemNotaKpiPessoas[]
) {
  const mapa =
    new Map(
      itens.map(
        (item) => [
          item.criterio,
          item.nota,
        ]
      )
    );

  const calcularPilar = (
    pilar: PilarKpiPessoas
  ) => {
    const criterios =
      KPI_PESSOAS_CRITERIOS.filter(
        (item) =>
          item.pilar === pilar
      );

    const somaPesos =
      criterios.reduce(
        (total, item) =>
          total + item.peso,
        0
      );

    const pontos =
      criterios.reduce(
        (total, item) =>
          total +
          (mapa.get(item.criterio) ??
            0) *
            item.peso,
        0
      );

    return somaPesos > 0
      ? pontos / somaPesos
      : 0;
  };

  const notaFinal =
    KPI_PESSOAS_CRITERIOS.reduce(
      (total, item) =>
        total +
        (mapa.get(item.criterio) ??
          0) *
          item.peso,
      0
    ) / 100;

  return {
    notaResultado:
      calcularPilar("RESULTADO"),
    notaComportamento:
      calcularPilar(
        "COMPORTAMENTO"
      ),
    notaEvolucao:
      calcularPilar("EVOLUCAO"),
    notaFinal,
  };
}

export function classificarNotaKpi(
  nota: number
) {
  if (nota >= 9) {
    return {
      label: "Excelente",
      tone: "green" as const,
    };
  }

  if (nota >= 8) {
    return {
      label: "Muito bom",
      tone: "cyan" as const,
    };
  }

  if (nota >= 7) {
    return {
      label: "Bom",
      tone: "blue" as const,
    };
  }

  if (nota >= 6) {
    return {
      label: "Precisa melhorar",
      tone: "orange" as const,
    };
  }

  return {
    label:
      "Necessita acompanhamento",
    tone: "red" as const,
  };
}

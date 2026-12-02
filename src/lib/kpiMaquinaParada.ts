import {
  obterDataTerminoRelatorio,
} from "@/src/lib/kpiColaborador";

export type OrdemComParada = {
  dataParada:
    | Date
    | string
    | null
    | undefined;
  status: string;
  registroFinal:
    | string
    | null
    | undefined;
};

export type ResumoParadas = {
  registradas: number;
  emAberto: number;
  concluidasComDuracao: number;
  concluidasSemFimTecnico: number;
  totalMinutos: number;
  mediaMinutos: number;
  maiorMinutos: number;
  coberturaTecnica: number;
};

function paraData(
  value:
    | Date
    | string
    | null
    | undefined
) {
  if (!value) {
    return null;
  }

  const data =
    value instanceof Date
      ? new Date(
          value.getTime()
        )
      : new Date(value);

  return Number.isNaN(
    data.getTime()
  )
    ? null
    : data;
}

export function temParadaRegistrada(
  os: OrdemComParada
) {
  return Boolean(
    paraData(
      os.dataParada
    )
  );
}

export function paradaEstaEmAberto(
  os: OrdemComParada
) {
  return (
    temParadaRegistrada(
      os
    ) &&
    (os.status ===
      "NAO_INICIADA" ||
      os.status ===
        "EM_ANDAMENTO")
  );
}

export function obterInicioParada(
  os: OrdemComParada
) {
  return paraData(
    os.dataParada
  );
}

/**
 * Fim técnico da parada.
 *
 * Para uma parada encerrada, usamos exclusivamente a
 * Data/Hora de término informada no relatório técnico.
 *
 * NÃO usamos:
 * - dataConclusao;
 * - updatedAt;
 * - momento administrativo em que alguém clicou em concluir.
 */
export function obterFimTecnicoParada(
  os: OrdemComParada
) {
  const inicio =
    obterInicioParada(os);

  if (!inicio) {
    return null;
  }

  const termino =
    obterDataTerminoRelatorio(
      os.registroFinal
    );

  if (
    !termino ||
    termino.getTime() <=
      inicio.getTime()
  ) {
    return null;
  }

  return termino;
}

/**
 * Duração da parada.
 *
 * - OS aberta: dataParada -> agora;
 * - OS concluída: dataParada -> término real do relatório;
 * - cancelada/sem término técnico: null.
 */
export function obterDuracaoParadaMinutos(
  os: OrdemComParada,
  agora = new Date()
) {
  const inicio =
    obterInicioParada(os);

  if (!inicio) {
    return null;
  }

  let fim: Date | null =
    null;

  if (
    os.status ===
      "NAO_INICIADA" ||
    os.status ===
      "EM_ANDAMENTO"
  ) {
    fim = agora;
  } else if (
    os.status ===
    "CONCLUIDA"
  ) {
    fim =
      obterFimTecnicoParada(
        os
      );
  }

  if (!fim) {
    return null;
  }

  const minutos =
    Math.round(
      (fim.getTime() -
        inicio.getTime()) /
        60000
    );

  return minutos > 0
    ? minutos
    : null;
}

export function formatarDuracaoParada(
  minutos:
    | number
    | null
    | undefined
) {
  if (
    !minutos ||
    minutos <= 0
  ) {
    return "—";
  }

  if (minutos < 60) {
    return `${minutos}min`;
  }

  const horas =
    Math.floor(
      minutos / 60
    );

  const restante =
    minutos % 60;

  if (horas < 24) {
    return restante
      ? `${horas}h ${restante}min`
      : `${horas}h`;
  }

  const dias =
    Math.floor(
      horas / 24
    );

  const horasRestantes =
    horas % 24;

  return horasRestantes
    ? `${dias}d ${horasRestantes}h`
    : `${dias}d`;
}

export function resumirParadas(
  ordens:
    OrdemComParada[],
  agora = new Date()
): ResumoParadas {
  const registradas =
    ordens.filter(
      temParadaRegistrada
    );

  const emAberto =
    registradas.filter(
      paradaEstaEmAberto
    );

  const concluidas =
    registradas.filter(
      (os) =>
        os.status ===
        "CONCLUIDA"
    );

  const duracoesConcluidas =
    concluidas
      .map((os) =>
        obterDuracaoParadaMinutos(
          os,
          agora
        )
      )
      .filter(
        (
          duracao
        ): duracao is number =>
          typeof duracao ===
            "number" &&
          duracao > 0
      );

  const totalMinutos =
    duracoesConcluidas.reduce(
      (
        total,
        duracao
      ) =>
        total +
        duracao,
      0
    );

  const mediaMinutos =
    duracoesConcluidas.length
      ? Math.round(
          totalMinutos /
            duracoesConcluidas.length
        )
      : 0;

  const maiorMinutos =
    duracoesConcluidas.length
      ? Math.max(
          ...duracoesConcluidas
        )
      : 0;

  const coberturaTecnica =
    concluidas.length > 0
      ? Math.round(
          (duracoesConcluidas.length /
            concluidas.length) *
            100
        )
      : 0;

  return {
    registradas:
      registradas.length,
    emAberto:
      emAberto.length,
    concluidasComDuracao:
      duracoesConcluidas.length,
    concluidasSemFimTecnico:
      Math.max(
        0,
        concluidas.length -
          duracoesConcluidas.length
      ),
    totalMinutos,
    mediaMinutos,
    maiorMinutos,
    coberturaTecnica,
  };
}

import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Cpu,
  Gauge,
  Search,
  Timer,
  XCircle,
} from "lucide-react";
import { prisma } from "@/src/lib/prisma";
import {
  formatarDuracaoMinutos,
  obterDataTerminoRelatorio,
  obterDuracaoRelatorioMinutos,
} from "@/src/lib/kpiColaborador";
import {
  formatarDuracaoParada,
  obterDuracaoParadaMinutos,
  obterFimTecnicoParada,
  paradaEstaEmAberto,
  resumirParadas,
} from "@/src/lib/kpiMaquinaParada";
import BotaoPDFMaquina from "@/components/BotaoPDFMaquina";
import BotaoExcelMaquina from "./BotaoExcelMaquina";
import GraficosMaquina from "./GraficosMaquina";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = {
  params: Promise<{
    id: string;
  }>;

  searchParams?: Promise<{
    dataInicio?: string;
    dataFim?: string;
  }>;
};

function formatDate(date: Date | string | null | undefined) {
  if (!date) return "-";

  return new Intl.DateTimeFormat("pt-BR").format(new Date(date));
}

function formatDateTime(date: Date | string | null | undefined) {
  if (!date) return "-";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date));
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    NAO_INICIADA: "Não iniciada",
    EM_ANDAMENTO: "Em andamento",
    CONCLUIDA: "Concluída",
    CANCELADA: "Cancelada",
  };

  return labels[status] ?? status;
}

function prioridadeLabel(prioridade: string) {
  const labels: Record<string, string> = {
    BAIXA: "Baixa",
    MEDIA: "Média",
    ALTA: "Alta",
    URGENTE: "Urgente",
  };

  return labels[prioridade] ?? prioridade;
}

function formatarHoras(valor: number) {
  if (!Number.isFinite(valor) || valor <= 0) return "0h";

  const horas = Math.floor(valor);
  const minutos = Math.round((valor - horas) * 60);

  if (horas === 0) return `${minutos}min`;
  if (minutos === 0) return `${horas}h`;

  return `${horas}h ${minutos}min`;
}

function dateToInput(date: Date) {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, "0");
  const dia = String(date.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function criarHrefPeriodo(id: string, dias: number | "ano") {
  const fim = new Date();
  const inicio = new Date();

  if (dias === "ano") {
    inicio.setMonth(0, 1);
  } else {
    inicio.setDate(inicio.getDate() - (dias - 1));
  }

  return `/admin/maquinas/${id}?dataInicio=${dateToInput(
    inicio
  )}&dataFim=${dateToInput(fim)}`;
}

export default async function DashboardMaquinaPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const filtros = await searchParams;

  const dataInicioFiltro = String(filtros?.dataInicio ?? "").trim();
  const dataFimFiltro = String(filtros?.dataFim ?? "").trim();

  const dataInicio = dataInicioFiltro
    ? new Date(`${dataInicioFiltro}T00:00:00`)
    : null;

  const dataFim = dataFimFiltro
    ? new Date(`${dataFimFiltro}T23:59:59`)
    : null;

  const maquina = await prisma.maquina.findUnique({
    where: {
      id,
    },
    include: {
      setor: true,
      ordens: {
        where:
          dataInicio || dataFim
            ? {
                createdAt: {
                  ...(dataInicio ? { gte: dataInicio } : {}),
                  ...(dataFim ? { lte: dataFim } : {}),
                },
              }
            : {},
        include: {
          responsaveis: {
            include: {
              user: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!maquina) {
    notFound();
  }

  /*
   * A análise de indisponibilidade usa a data REAL em que
   * a máquina parou como referência do período, e não createdAt.
   *
   * Assim, uma máquina que parou antes da OS ser aberta continua
   * aparecendo no mês/dia correto do histórico de paradas.
   */
  const ordensParadaPeriodo =
    await prisma.ordemServico.findMany({
      where: {
        maquinaId: maquina.id,

        dataParada: {
          not: null,

          ...(dataInicio
            ? {
                gte:
                  dataInicio,
              }
            : {}),

          ...(dataFim
            ? {
                lte:
                  dataFim,
              }
            : {}),
        },
      },

      select: {
        id: true,
        numero: true,
        descricao: true,
        status: true,
        prioridade: true,
        dataParada: true,
        registroFinal: true,
      },

      orderBy: {
        dataParada: "desc",
      },
    });

  const ordens = maquina.ordens;
  const total = ordens.length;

  const naoIniciadas = ordens.filter(
    (os) => os.status === "NAO_INICIADA"
  ).length;

  const emAndamento = ordens.filter(
    (os) => os.status === "EM_ANDAMENTO"
  ).length;

  const concluidas = ordens.filter(
    (os) => os.status === "CONCLUIDA"
  ).length;

  const canceladas = ordens.filter(
    (os) => os.status === "CANCELADA"
  ).length;

  const abertas = naoIniciadas + emAndamento;

  const baseTaxaResolucao =
    Math.max(
      0,
      total - canceladas
    );

  const taxaResolucao =
    baseTaxaResolucao > 0
      ? Math.round(
          (concluidas /
            baseTaxaResolucao) *
            100
        )
      : 0;

  const ordensConcluidas = ordens.filter(
    (os) => os.status === "CONCLUIDA"
  );

  /*
   * ==========================================================
   * HISTÓRICO DE MÁQUINA PARADA
   * ==========================================================
   *
   * Início: dataParada informada na abertura da OS.
   * Fim: Data/Hora real de término do relatório técnico.
   *
   * Para OS ainda abertas, a duração é calculada até agora.
   * Para OS canceladas sem término técnico, não inventamos
   * duração usando updatedAt.
   */
  const agoraParadas =
    new Date();

  const resumoParadas =
    resumirParadas(
      ordensParadaPeriodo,
      agoraParadas
    );

  const historicoParadas =
    ordensParadaPeriodo
      .map((os) => {
        const fimTecnico =
          obterFimTecnicoParada(
            os
          );

        const duracaoMinutos =
          obterDuracaoParadaMinutos(
            os,
            agoraParadas
          );

        const emAberto =
          paradaEstaEmAberto(
            os
          );

        return {
          id: os.id,
          numero: os.numero,
          descricao:
            os.descricao,
          status: os.status,
          prioridade:
            os.prioridade,
          inicio:
            os.dataParada!,
          fimTecnico,
          duracaoMinutos,
          emAberto,
        };
      })
      .sort(
        (a, b) =>
          new Date(
            b.inicio
          ).getTime() -
          new Date(
            a.inicio
          ).getTime()
      );

  const paradaAtual =
    historicoParadas.find(
      (item) =>
        item.emAberto
    ) ?? null;

  /*
   * ==========================================================
   * 1. TEMPO MÉDIO EM MANUTENÇÃO
   * ==========================================================
   *
   * Mede somente o tempo em que o manutentor esteve atendendo
   * a máquina:
   *
   * Data/Hora de início do relatório
   *                até
   * Data/Hora de término do relatório
   *
   * Exemplo:
   * 08:00 -> 09:00 = 1h de manutenção
   * ==========================================================
   */
  const duracoesManutencaoMinutos =
    ordensConcluidas
      .map((os) =>
        obterDuracaoRelatorioMinutos(
          os.registroFinal
        )
      )
      .filter(
        (duracao): duracao is number =>
          typeof duracao === "number" &&
          duracao > 0
      );

  const totalMinutosManutencao =
    duracoesManutencaoMinutos.reduce(
      (acumulado, duracao) =>
        acumulado + duracao,
      0
    );

  const tempoMedioManutencaoMinutos =
    duracoesManutencaoMinutos.length > 0
      ? Math.round(
          totalMinutosManutencao /
            duracoesManutencaoMinutos.length
        )
      : 0;

  /*
   * ==========================================================
   * 2. TEMPO MÉDIO TOTAL
   * ==========================================================
   *
   * Mede o tempo total de atendimento da OS:
   *
   * createdAt (abertura da OS)
   *                até
   * Data/Hora real de término informada no relatório
   *
   * NÃO utiliza dataConclusao nem updatedAt, pois esses campos
   * representam a baixa administrativa no sistema e podem ser
   * preenchidos dias depois do serviço ter sido executado.
   *
   * Exemplo:
   * OS aberta:              01/11/2026 08:00
   * Serviço concluído:      01/11/2026 10:00 (relatório)
   * Baixa no sistema:       04/11/2026
   *
   * Tempo médio total dessa OS = 2h, e não 3 dias.
   * ==========================================================
   */
  const duracoesTotaisMinutos =
    ordensConcluidas
      .map((os) => {
        const terminoReal =
          obterDataTerminoRelatorio(
            os.registroFinal
          );

        if (!terminoReal) {
          return null;
        }

        const abertura =
          new Date(
            os.createdAt
          );

        if (
          Number.isNaN(
            abertura.getTime()
          )
        ) {
          return null;
        }

        const diferenca =
          Math.round(
            (terminoReal.getTime() -
              abertura.getTime()) /
              60000
          );

        return diferenca > 0
          ? diferenca
          : null;
      })
      .filter(
        (duracao): duracao is number =>
          typeof duracao === "number" &&
          duracao > 0
      );

  const totalMinutosTotais =
    duracoesTotaisMinutos.reduce(
      (acumulado, duracao) =>
        acumulado + duracao,
      0
    );

  const tempoMedioTotalMinutos =
    duracoesTotaisMinutos.length > 0
      ? Math.round(
          totalMinutosTotais /
            duracoesTotaisMinutos.length
        )
      : 0;

  /*
   * O PDF e o Excel atuais recebem o tempo médio em horas.
   * Esse valor agora representa corretamente o TEMPO MÉDIO TOTAL:
   * abertura da OS -> término real informado no relatório.
   */
  const tempoMedioHoras =
    tempoMedioTotalMinutos / 60;

  const agora = new Date();
  const inicioMesAtual = new Date(
    agora.getFullYear(),
    agora.getMonth(),
    1
  );
  const inicioMesAnterior = new Date(
    agora.getFullYear(),
    agora.getMonth() - 1,
    1
  );
  const fimMesAnterior = new Date(
    agora.getFullYear(),
    agora.getMonth(),
    0,
    23,
    59,
    59
  );

  const totalMesAtual = ordens.filter((os) => {
    const criadaEm = new Date(os.createdAt);
    return criadaEm >= inicioMesAtual;
  }).length;

  const totalMesAnterior = ordens.filter((os) => {
    const criadaEm = new Date(os.createdAt);

    return (
      criadaEm >= inicioMesAnterior &&
      criadaEm <= fimMesAnterior
    );
  }).length;

  const variacaoMensal =
    totalMesAnterior > 0
      ? Math.round(
          ((totalMesAtual - totalMesAnterior) / totalMesAnterior) * 100
        )
      : totalMesAtual > 0
        ? 100
        : 0;

  const dadosMensais = Array.from({ length: 12 }).map((_, index) => {
    const data = new Date();
    data.setDate(1);
    data.setMonth(data.getMonth() - (11 - index));

    const mes = data.getMonth();
    const ano = data.getFullYear();

    const ordensMes = ordens.filter((os) => {
      const criadaEm = new Date(os.createdAt);

      return (
        criadaEm.getMonth() === mes &&
        criadaEm.getFullYear() === ano
      );
    });

    return {
      label: new Intl.DateTimeFormat("pt-BR", {
        month: "short",
      })
        .format(data)
        .replace(".", ""),
      ano: String(ano).slice(-2),
      quantidade: ordensMes.length,
      concluidas: ordensMes.filter(
        (os) => os.status === "CONCLUIDA"
      ).length,
      abertas: ordensMes.filter(
        (os) =>
          os.status === "NAO_INICIADA" ||
          os.status === "EM_ANDAMENTO"
      ).length,
    };
  });

  const dadosPrioridade = [
    {
      label: "Urgente",
      valor: ordens.filter((os) => os.prioridade === "URGENTE").length,
      cor: "#f87171",
    },
    {
      label: "Alta",
      valor: ordens.filter((os) => os.prioridade === "ALTA").length,
      cor: "#fb923c",
    },
    {
      label: "Média",
      valor: ordens.filter((os) => os.prioridade === "MEDIA").length,
      cor: "#facc15",
    },
    {
      label: "Baixa",
      valor: ordens.filter((os) => os.prioridade === "BAIXA").length,
      cor: "#34d399",
    },
  ];

  const diasSemana = [
    { indice: 1, label: "Seg" },
    { indice: 2, label: "Ter" },
    { indice: 3, label: "Qua" },
    { indice: 4, label: "Qui" },
    { indice: 5, label: "Sex" },
    { indice: 6, label: "Sáb" },
    { indice: 0, label: "Dom" },
  ];

  const dadosSemana = diasSemana.map((dia) => ({
    label: dia.label,
    valor: ordens.filter(
      (os) => new Date(os.createdAt).getDay() === dia.indice
    ).length,
  }));

  const dadosExcel = ordens.map((os) => {
    const fimTecnico =
      os.status ===
        "CONCLUIDA"
        ? obterDataTerminoRelatorio(
            os.registroFinal
          )
        : null;

    const duracaoParada =
      obterDuracaoParadaMinutos(
        os,
        agoraParadas
      );

    return {
      numero: os.numero,
      setor:
        maquina.setor.nome,
      maquina:
        maquina.nome,
      descricao:
        os.descricao,
      status:
        statusLabel(
          os.status
        ),
      prioridade:
        prioridadeLabel(
          os.prioridade
        ),
      criadaEm:
        formatDateTime(
          os.createdAt
        ),
      concluidaEm:
        fimTecnico
          ? formatDateTime(
              fimTecnico
            )
          : "-",
      maquinaParada:
        os.dataParada
          ? "Sim"
          : "Não",
      paradaDesde:
        os.dataParada
          ? formatDateTime(
              os.dataParada
            )
          : "-",
      fimParada:
        os.dataParada &&
        fimTecnico
          ? formatDateTime(
              fimTecnico
            )
          : paradaEstaEmAberto(
                os
              )
            ? "Em andamento"
            : "-",
      tempoParado:
        os.dataParada
          ? formatarDuracaoParada(
              duracaoParada
            )
          : "-",
      responsavel:
        os.responsaveis.length
          ? os.responsaveis
              .map(
                (
                  responsavel
                ) =>
                  responsavel
                    .user.nome
              )
              .join(", ")
          : "-",
    };
  });

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#050816] px-3 py-6 text-white sm:px-4 md:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-[1600px] space-y-6">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 shadow-lg shadow-cyan-950/30">
              <Cpu size={27} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-cyan-300">
                Dashboard da máquina
              </p>

              <h1 className="break-words text-3xl font-black sm:text-4xl">
                {maquina.nome}
              </h1>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-400">
                <span>Setor: {maquina.setor.nome}</span>

                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-black ${
                    maquina.ativo
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-red-500/15 text-red-300"
                  }`}
                >
                  {maquina.ativo ? "Máquina ativa" : "Máquina inativa"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid w-full gap-3 sm:grid-cols-3 lg:flex lg:w-auto">
            <BotaoPDFMaquina
              maquina={maquina.nome}
              setor={maquina.setor.nome}
              dataInicio={dataInicioFiltro}
              dataFim={dataFimFiltro}
              total={total}
              naoIniciadas={naoIniciadas}
              emAndamento={emAndamento}
              concluidas={concluidas}
              canceladas={canceladas}
              taxaResolucao={taxaResolucao}
              tempoMedioHoras={tempoMedioHoras}
              resumoParadas={
                resumoParadas
              }
              paradas={historicoParadas.map(
                (item) => ({
                  numero:
                    item.numero,
                  descricao:
                    item.descricao,
                  inicio:
                    formatDateTime(
                      item.inicio
                    ),
                  fim:
                    item.emAberto
                      ? "Em andamento"
                      : item.fimTecnico
                        ? formatDateTime(
                            item.fimTecnico
                          )
                        : "Sem término técnico",
                  duracao:
                    formatarDuracaoParada(
                      item.duracaoMinutos
                    ),
                  situacao:
                    item.emAberto
                      ? "PARADA ATUAL"
                      : statusLabel(
                          item.status
                        ),
                })
              )}
              ordens={ordens.map((os) => {
                const terminoReal =
                  os.status ===
                    "CONCLUIDA"
                    ? obterDataTerminoRelatorio(
                        os.registroFinal
                      )
                    : null;

                return {
                  numero:
                    os.numero,
                  descricao:
                    os.descricao,
                  status:
                    statusLabel(
                      os.status
                    ),
                  prioridade:
                    prioridadeLabel(
                      os.prioridade
                    ),
                  criadaEm:
                    formatDate(
                      os.createdAt
                    ),
                  concluidaEm:
                    terminoReal
                      ? formatDate(
                          terminoReal
                        )
                      : "-",
                  responsavel:
                    os.responsaveis.length
                      ? os.responsaveis
                          .map(
                            (
                              responsavel
                            ) =>
                              responsavel
                                .user
                                .nome
                          )
                          .join(
                            ", "
                          )
                      : "-",
                };
              })}
            />

            <BotaoExcelMaquina
              maquina={maquina.nome}
              setor={maquina.setor.nome}
              periodoInicio={dataInicioFiltro}
              periodoFim={dataFimFiltro}
              total={total}
              naoIniciadas={naoIniciadas}
              emAndamento={emAndamento}
              concluidas={concluidas}
              canceladas={canceladas}
              taxaResolucao={taxaResolucao}
              tempoMedio={formatarHoras(tempoMedioHoras)}
              resumoParadas={
                resumoParadas
              }
              paradas={historicoParadas.map(
                (item) => ({
                  numero:
                    item.numero,
                  descricao:
                    item.descricao,
                  inicio:
                    formatDateTime(
                      item.inicio
                    ),
                  fim:
                    item.emAberto
                      ? "Em andamento"
                      : item.fimTecnico
                        ? formatDateTime(
                            item.fimTecnico
                          )
                        : "Sem término técnico",
                  duracao:
                    formatarDuracaoParada(
                      item.duracaoMinutos
                    ),
                  situacao:
                    item.emAberto
                      ? "PARADA ATUAL"
                      : statusLabel(
                          item.status
                        ),
                })
              )}
              ordens={dadosExcel}
            />

            <Link
              href="/admin/setores"
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white px-5 text-sm font-black text-slate-950 transition hover:bg-cyan-50 lg:w-auto"
            >
              <ArrowLeft size={17} />
              Voltar
            </Link>
          </div>
        </header>

        <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-2xl shadow-black/30 backdrop-blur sm:p-6">
          <form className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_160px_140px]">
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-400">
                <CalendarDays size={16} />
                Data inicial
              </label>

              <input
                name="dataInicio"
                defaultValue={dataInicioFiltro}
                type="date"
                className="h-14 w-full rounded-2xl border border-white/10 bg-[#050816] px-4 text-sm font-semibold text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-400">
                <CalendarDays size={16} />
                Data final
              </label>

              <input
                name="dataFim"
                defaultValue={dataFimFiltro}
                type="date"
                className="h-14 w-full rounded-2xl border border-white/10 bg-[#050816] px-4 text-sm font-semibold text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 px-5 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300"
              >
                <Search size={17} />
                Filtrar
              </button>
            </div>

            <div className="flex items-end">
              <Link
                href={`/admin/maquinas/${maquina.id}`}
                className="inline-flex h-14 w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-black text-white transition hover:bg-white/10"
              >
                Limpar
              </Link>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <span className="mr-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Períodos rápidos
            </span>

            <Link
              href={criarHrefPeriodo(maquina.id, 7)}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
            >
              7 dias
            </Link>

            <Link
              href={criarHrefPeriodo(maquina.id, 30)}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
            >
              30 dias
            </Link>

            <Link
              href={criarHrefPeriodo(maquina.id, 90)}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
            >
              90 dias
            </Link>

            <Link
              href={criarHrefPeriodo(maquina.id, "ano")}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
            >
              Este ano
            </Link>

            <span className="ml-auto text-xs font-semibold text-slate-500">
              {dataInicioFiltro || dataFimFiltro
                ? `Filtro: ${dataInicioFiltro || "início"} até ${
                    dataFimFiltro || "hoje"
                  }`
                : "Exibindo todos os registros"}
            </span>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ResumoCard
            titulo="Total de OS"
            valor={total}
            descricao={`${totalMesAtual} criada(s) neste mês`}
            detalhe={
              variacaoMensal === 0
                ? "Sem variação"
                : `${variacaoMensal > 0 ? "+" : ""}${variacaoMensal}% vs. mês anterior`
            }
            icon={<BarChart3 size={21} />}
            estilo="cyan"
          />

          <ResumoCard
            titulo="Não iniciadas"
            valor={naoIniciadas}
            descricao="Aguardando início"
            progresso={total > 0 ? (naoIniciadas / total) * 100 : 0}
            icon={<AlertTriangle size={21} />}
            estilo="yellow"
          />

          <ResumoCard
            titulo="Em andamento"
            valor={emAndamento}
            descricao="Em execução agora"
            progresso={total > 0 ? (emAndamento / total) * 100 : 0}
            icon={<Activity size={21} />}
            estilo="orange"
          />

          <ResumoCard
            titulo="Concluídas"
            valor={concluidas}
            descricao={`${taxaResolucao}% das OS válidas`}
            progresso={taxaResolucao}
            icon={<CheckCircle2 size={21} />}
            estilo="green"
          />

          <ResumoCard
            titulo="Canceladas"
            valor={canceladas}
            descricao="Encerradas sem conclusão"
            progresso={total > 0 ? (canceladas / total) * 100 : 0}
            icon={<XCircle size={21} />}
            estilo="red"
          />

          <ResumoCard
            titulo="OS abertas"
            valor={abertas}
            descricao="Backlog atual da máquina"
            progresso={total > 0 ? (abertas / total) * 100 : 0}
            icon={<AlertTriangle size={21} />}
            estilo="orange"
          />

          <ResumoCard
            titulo="Taxa de resolução"
            valor={`${taxaResolucao}%`}
            descricao="Canceladas fora do cálculo"
            progresso={taxaResolucao}
            icon={<Gauge size={21} />}
            estilo="green"
          />

          <ResumoCard
            titulo="Tempo médio total"
            valor={formatarDuracaoMinutos(
              tempoMedioTotalMinutos
            )}
            descricao="Da abertura até o término real"
            detalhe={
              duracoesTotaisMinutos.length > 0
                ? `Baseado em ${duracoesTotaisMinutos.length} OS com término válido no relatório`
                : "Nenhuma OS concluída com término válido no relatório"
            }
            icon={<Clock3 size={21} />}
            estilo="cyan"
          />

          <ResumoCard
            titulo="Tempo médio em manutenção"
            valor={formatarDuracaoMinutos(
              tempoMedioManutencaoMinutos
            )}
            descricao="Tempo efetivo de atendimento"
            detalhe={
              duracoesManutencaoMinutos.length > 0
                ? `Baseado em ${duracoesManutencaoMinutos.length} relatório(s) com início e término válidos`
                : "Nenhum relatório com início e término válidos"
            }
            icon={<Timer size={21} />}
            estilo="green"
          />
        </section>

        <section className="overflow-hidden rounded-3xl border border-red-400/10 bg-[linear-gradient(120deg,rgba(239,68,68,.035),rgba(255,255,255,.02)_45%,rgba(255,255,255,.02))] shadow-2xl shadow-black/20">
          <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.13em] text-red-300">
                <Clock3 size={16} />
                Histórico de indisponibilidade
              </div>

              <h2 className="mt-2 text-2xl font-black tracking-[-0.03em] text-white">
                Máquina parada
              </h2>

              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">
                O início vem do campo “Data e horário em que a máquina parou”.
                O fim utiliza exclusivamente o término real informado no relatório técnico.
              </p>
            </div>

            {paradaAtual ? (
              <div className="rounded-2xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3">
                <p className="text-[9px] font-black uppercase tracking-[0.1em] text-red-300">
                  Parada atual
                </p>

                <p className="mt-1 text-sm font-black text-white">
                  OS #{paradaAtual.numero} • desde {formatDateTime(paradaAtual.inicio)}
                </p>

                <p className="mt-1 text-xs font-bold text-red-200/75">
                  {formatarDuracaoParada(paradaAtual.duracaoMinutos)} de indisponibilidade até agora
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.04] px-4 py-3">
                <p className="text-[9px] font-black uppercase tracking-[0.1em] text-emerald-300">
                  Situação atual
                </p>

                <p className="mt-1 text-sm font-black text-white">
                  Sem parada aberta
                </p>
              </div>
            )}
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5 sm:p-6">
            <ParadaMetric
              label="Paradas registradas"
              value={String(resumoParadas.registradas)}
              helper="OS com data/hora de parada"
              tone="red"
            />

            <ParadaMetric
              label="Paradas agora"
              value={String(resumoParadas.emAberto)}
              helper="Indisponibilidades ainda abertas"
              tone={resumoParadas.emAberto > 0 ? "red" : "green"}
            />

            <ParadaMetric
              label="Tempo total parado"
              value={formatarDuracaoParada(resumoParadas.totalMinutos)}
              helper={`${resumoParadas.concluidasComDuracao} parada(s) concluída(s) com duração válida`}
              tone="orange"
            />

            <ParadaMetric
              label="Média por parada"
              value={formatarDuracaoParada(resumoParadas.mediaMinutos)}
              helper="Somente paradas concluídas tecnicamente"
              tone="cyan"
            />

            <ParadaMetric
              label="Maior parada"
              value={formatarDuracaoParada(resumoParadas.maiorMinutos)}
              helper={`${resumoParadas.coberturaTecnica}% de cobertura técnica`}
              tone="violet"
            />
          </div>

          <div className="border-t border-white/10 p-5 sm:p-6">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-lg font-black text-white">
                  Histórico das paradas
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Paradas abertas mostram duração até o momento atual.
                </p>
              </div>

              <span className="w-fit rounded-xl border border-white/10 bg-[#050816] px-3 py-2 text-xs font-bold text-slate-400">
                {historicoParadas.length} ocorrência(s)
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full min-w-[980px] border-collapse text-sm">
                <thead className="bg-[#080d1f]">
                  <tr className="text-left text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
                    <th className="px-4 py-3">OS</th>
                    <th className="px-4 py-3">Início da parada</th>
                    <th className="px-4 py-3">Fim técnico</th>
                    <th className="px-4 py-3">Tempo parado</th>
                    <th className="px-4 py-3">Situação</th>
                    <th className="px-4 py-3">Descrição</th>
                  </tr>
                </thead>

                <tbody>
                  {historicoParadas.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-sm text-slate-500"
                      >
                        Nenhuma OS desta máquina registrou data/hora de parada no período.
                      </td>
                    </tr>
                  ) : (
                    historicoParadas.map((item, index) => (
                      <tr
                        key={item.id}
                        className={`border-t border-white/[0.07] ${
                          index % 2 === 0 ? "bg-[#060b18]" : "bg-[#040817]"
                        }`}
                      >
                        <td className="px-4 py-3 font-black text-cyan-300">
                          #{item.numero}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-300">
                          {formatDateTime(item.inicio)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                          {item.emAberto
                            ? "Em andamento"
                            : item.fimTecnico
                              ? formatDateTime(item.fimTecnico)
                              : "Sem término técnico"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 font-black text-white">
                          {formatarDuracaoParada(item.duracaoMinutos)}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.07em] ${
                              item.emAberto
                                ? "border-red-400/20 bg-red-400/[0.07] text-red-300"
                                : item.fimTecnico
                                  ? "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300"
                                  : "border-amber-400/20 bg-amber-400/[0.07] text-amber-300"
                            }`}
                          >
                            {item.emAberto
                              ? "Parada atual"
                              : item.fimTecnico
                                ? "Encerrada"
                                : "Sem fim técnico"}
                          </span>
                        </td>

                        <td className="max-w-[360px] px-4 py-3 text-slate-400">
                          <p className="line-clamp-2">
                            {item.descricao}
                          </p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <GraficosMaquina
          status={{
            naoIniciadas,
            emAndamento,
            concluidas,
            canceladas,
          }}
          taxaResolucao={taxaResolucao}
          dadosMensais={dadosMensais}
          dadosPrioridade={dadosPrioridade}
          dadosSemana={dadosSemana}
        />

        <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-2xl shadow-black/30 sm:p-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-black">
                Histórico de ordens de serviço
              </h2>

              <p className="text-sm text-slate-400">
                Todas as OS da máquina no período selecionado.
              </p>
            </div>

            <span className="rounded-xl border border-white/10 bg-[#050816] px-3 py-2 text-xs font-bold text-slate-400">
              {ordens.length} registro(s)
            </span>
          </div>

          <div className="w-full overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[1290px] border-collapse text-sm">
              <thead className="bg-cyan-400 text-slate-950">
                <tr>
                  <th className="px-4 py-3 text-left">Nº</th>
                  <th className="px-4 py-3 text-left">Descrição</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Prioridade</th>
                  <th className="px-4 py-3 text-left">Criada em</th>
                  <th className="px-4 py-3 text-left">Concluída em</th>
                  <th className="px-4 py-3 text-left">Máquina parada</th>
                  <th className="px-4 py-3 text-left">Responsável</th>
                  <th className="px-4 py-3 text-left">Ação</th>
                </tr>
              </thead>

              <tbody>
                {ordens.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-12 text-center text-slate-400"
                    >
                      Nenhuma OS encontrada para esta máquina.
                    </td>
                  </tr>
                ) : (
                  ordens.map((os, index) => (
                    <tr
                      key={os.id}
                      className={`border-t border-white/10 transition hover:bg-cyan-400/[0.05] ${
                        index % 2 === 0
                          ? "bg-[#080d1f]"
                          : "bg-[#060a18]"
                      }`}
                    >
                      <td className="px-4 py-4 font-black text-cyan-300">
                        #{os.numero}
                      </td>

                      <td className="max-w-[380px] px-4 py-4">
                        <p className="line-clamp-2 font-semibold text-slate-200">
                          {os.descricao}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={os.status} />
                      </td>

                      <td className="px-4 py-4">
                        <PrioridadeBadge prioridade={os.prioridade} />
                      </td>

                      <td className="px-4 py-4 text-slate-300">
                        {formatDate(os.createdAt)}
                      </td>

                      <td className="px-4 py-4 text-slate-300">
                        {os.status === "CONCLUIDA"
                          ? formatDate(
                              obterDataTerminoRelatorio(
                                os.registroFinal
                              )
                            )
                          : "-"}
                      </td>

                      <td className="px-4 py-4">
                        {os.dataParada ? (
                          <div>
                            <span
                              className={`inline-flex rounded-full border px-2 py-1 text-[9px] font-black uppercase ${
                                paradaEstaEmAberto(os)
                                  ? "border-red-400/20 bg-red-400/[0.07] text-red-300"
                                  : "border-orange-400/20 bg-orange-400/[0.06] text-orange-300"
                              }`}
                            >
                              {paradaEstaEmAberto(os)
                                ? "Parada agora"
                                : "Registrada"}
                            </span>

                            <p className="mt-1 text-[10px] font-semibold text-slate-500">
                              {formatDateTime(
                                os.dataParada
                              )}
                              {" • "}
                              {formatarDuracaoParada(
                                obterDuracaoParadaMinutos(
                                  os,
                                  agoraParadas
                                )
                              )}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-700">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4 text-slate-300">
                        {os.responsaveis.length
                          ? os.responsaveis
                              .map(
                                (responsavel) =>
                                  responsavel.user.nome
                              )
                              .join(", ")
                          : "-"}
                      </td>

                      <td className="px-4 py-4">
                        <Link
                          href={`/admin/os/${os.id}`}
                          className="inline-flex rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-cyan-300"
                        >
                          Ver OS
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

function ParadaMetric({
  label,
  value,
  helper,
  tone,
}: {
  label: string;
  value: string;
  helper: string;
  tone:
    | "red"
    | "orange"
    | "cyan"
    | "violet"
    | "green";
}) {
  const styles = {
    red:
      "border-red-400/15 bg-red-400/[0.035] text-red-300",
    orange:
      "border-orange-400/15 bg-orange-400/[0.035] text-orange-300",
    cyan:
      "border-cyan-400/15 bg-cyan-400/[0.035] text-cyan-300",
    violet:
      "border-violet-400/15 bg-violet-400/[0.035] text-violet-300",
    green:
      "border-emerald-400/15 bg-emerald-400/[0.035] text-emerald-300",
  };

  return (
    <div
      className={`rounded-2xl border p-4 ${styles[tone]}`}
    >
      <p className="text-[9px] font-black uppercase tracking-[0.09em] text-slate-500">
        {label}
      </p>

      <p className="mt-2 text-2xl font-black tracking-[-0.035em] text-white">
        {value}
      </p>

      <p className="mt-1 text-[10px] leading-5 text-slate-600">
        {helper}
      </p>
    </div>
  );
}

function ResumoCard({
  titulo,
  valor,
  descricao,
  detalhe,
  progresso,
  icon,
  estilo,
}: {
  titulo: string;
  valor: number | string;
  descricao: string;
  detalhe?: string;
  progresso?: number;
  icon: ReactNode;
  estilo: "cyan" | "yellow" | "orange" | "green" | "red";
}) {
  const estilos = {
    cyan: {
      container:
        "border-cyan-400/20 bg-gradient-to-br from-cyan-500/15 to-cyan-500/[0.04] text-cyan-300",
      barra: "bg-cyan-400",
    },
    yellow: {
      container:
        "border-yellow-400/20 bg-gradient-to-br from-yellow-500/15 to-yellow-500/[0.04] text-yellow-300",
      barra: "bg-yellow-400",
    },
    orange: {
      container:
        "border-orange-400/20 bg-gradient-to-br from-orange-500/15 to-orange-500/[0.04] text-orange-300",
      barra: "bg-orange-400",
    },
    green: {
      container:
        "border-emerald-400/20 bg-gradient-to-br from-emerald-500/15 to-emerald-500/[0.04] text-emerald-300",
      barra: "bg-emerald-400",
    },
    red: {
      container:
        "border-red-400/20 bg-gradient-to-br from-red-500/15 to-red-500/[0.04] text-red-300",
      barra: "bg-red-400",
    },
  };

  return (
    <div
      className={`rounded-3xl border p-5 shadow-xl shadow-black/10 ${estilos[estilo].container}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-bold opacity-80">{titulo}</p>
          <p className="mt-2 break-words text-3xl font-black">{valor}</p>
          <p className="mt-1 text-xs font-semibold text-slate-400">
            {descricao}
          </p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/20">
          {icon}
        </div>
      </div>

      {typeof progresso === "number" && (
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full ${estilos[estilo].barra}`}
            style={{
              width: `${Math.min(100, Math.max(0, progresso))}%`,
            }}
          />
        </div>
      )}

      {detalhe && (
        <p className="mt-3 border-t border-white/10 pt-3 text-xs font-bold text-slate-400">
          {detalhe}
        </p>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const estilos: Record<string, string> = {
    NAO_INICIADA:
      "border-yellow-400/25 bg-yellow-500/10 text-yellow-300",
    EM_ANDAMENTO:
      "border-cyan-400/25 bg-cyan-500/10 text-cyan-300",
    CONCLUIDA:
      "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
    CANCELADA:
      "border-red-400/25 bg-red-500/10 text-red-300",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-black ${
        estilos[status] ??
        "border-white/10 bg-white/5 text-slate-300"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

function PrioridadeBadge({ prioridade }: { prioridade: string }) {
  const estilos: Record<string, string> = {
    BAIXA:
      "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
    MEDIA:
      "border-yellow-400/25 bg-yellow-500/10 text-yellow-300",
    ALTA:
      "border-orange-400/25 bg-orange-500/10 text-orange-300",
    URGENTE:
      "border-red-400/25 bg-red-500/10 text-red-300",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-black ${
        estilos[prioridade] ??
        "border-white/10 bg-white/5 text-slate-300"
      }`}
    >
      {prioridadeLabel(prioridade)}
    </span>
  );
}
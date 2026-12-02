import Link from "next/link";

import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  CircleGauge,
  ClipboardList,
  Cog,
  History,
  Layers3, 
  Package,
  PackagePlus,
  RefreshCcw,
  ShieldCheck,
  Warehouse,
  Wrench,
} from "lucide-react";

import { prisma } from "@/src/lib/prisma";

type PecasPageProps = {
  searchParams: Promise<{
    setor?: string;
    maquina?: string;
  }>;
};

const SETORES_PERMITIDOS = ["GARYTOS", "MILHO", "TRIGO", "TACO"] as const;

const ORDEM_SETORES = new Map<string, number>(
  SETORES_PERMITIDOS.map((nome, index) => [nome, index])
);

function formatarData(data: Date | null | undefined) {
  if (!data) return "—";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(data);
}

function textoCriticidade(criticidade: string) {
  switch (criticidade) {
    case "CRITICA":
      return "Crítica";
    case "ALTA":
      return "Alta";
    case "MEDIA":
      return "Média";
    case "BAIXA":
      return "Baixa";
    default:
      return criticidade;
  }
}

function classeCriticidade(criticidade: string) {
  switch (criticidade) {
    case "CRITICA":
      return "border-red-400/20 bg-red-400/[0.08] text-red-300";
    case "ALTA":
      return "border-orange-400/20 bg-orange-400/[0.08] text-orange-300";
    case "MEDIA":
      return "border-amber-400/20 bg-amber-400/[0.08] text-amber-300";
    default:
      return "border-slate-400/20 bg-slate-400/[0.08] text-slate-300";
  }
}

function situacaoEstoque(
  quantidadeAtual: number,
  estoqueMinimo: number
): {
  texto: string;
  classe: string;
} {
  if (quantidadeAtual <= 0) {
    return {
      texto: "Sem estoque",
      classe: "border-red-400/20 bg-red-400/[0.08] text-red-300",
    };
  }

  if (estoqueMinimo > 0 && quantidadeAtual <= estoqueMinimo) {
    return {
      texto: "Estoque crítico",
      classe: "border-amber-400/20 bg-amber-400/[0.08] text-amber-300",
    };
  }

  return {
    texto: "Estoque OK",
    classe: "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
  };
}

export default async function PecasPage({
  searchParams,
}: PecasPageProps) {
  const params = await searchParams;

  const inicioUltimos30Dias = new Date();
  inicioUltimos30Dias.setDate(inicioUltimos30Dias.getDate() - 30);

  const [
    totalPecas,
    totalAplicacoes,
    estoques,
    movimentacoes30Dias,
    setoresBrutos,
  ] = await Promise.all([
    prisma.peca.count({
      where: {
        ativo: true,
      },
    }),

    prisma.maquinaPeca.count({
      where: {
        ativo: true,
        maquina: {
          setor: {
            nome: {
              in: [...SETORES_PERMITIDOS],
              mode: "insensitive",
            },
          },
        },
      },
    }),

    prisma.estoquePeca.findMany({
      select: {
        quantidadeAtual: true,
        estoqueMinimo: true,
      },
    }),

    prisma.movimentacaoPeca.count({
      where: {
        dataMovimentacao: {
          gte: inicioUltimos30Dias,
        },
        OR: [
          {
            maquinaId: null,
          },
          {
            maquina: {
              setor: {
                nome: {
                  in: [...SETORES_PERMITIDOS],
                  mode: "insensitive",
                },
              },
            },
          },
        ],
      },
    }),

    prisma.setor.findMany({
      where: {
        ativo: true,
        nome: {
          in: [...SETORES_PERMITIDOS],
          mode: "insensitive",
        },
        maquinas: {
          some: {
            ativo: true,
          },
        },
      },
      select: {
        id: true,
        nome: true,
        empresa: {
          select: {
            nome: true,
          },
        },
        maquinas: {
          where: {
            ativo: true,
          },
          orderBy: {
            nome: "asc",
          },
          select: {
            id: true,
            nome: true,
            _count: {
              select: {
                pecas: true,
                ordens: true,
                planosPreventivos: true,
                preventivas: true,
                movimentacoesPeca: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const setores = [...setoresBrutos].sort((a, b) => {
    const aNome = a.nome.toUpperCase();
    const bNome = b.nome.toUpperCase();

    return (
      (ORDEM_SETORES.get(aNome) ?? 999) -
      (ORDEM_SETORES.get(bNome) ?? 999)
    );
  });

  let maquinaSelecionada = null;

  if (params.maquina) {
    maquinaSelecionada = await prisma.maquina.findFirst({
      where: {
        id: params.maquina,
        ativo: true,
        setor: {
          nome: {
            in: [...SETORES_PERMITIDOS],
            mode: "insensitive",
          },
        },
      },
      select: {
        id: true,
        nome: true,
        setorId: true,
        setor: {
          select: {
            id: true,
            nome: true,
            empresa: {
              select: {
                nome: true,
              },
            },
          },
        },
        _count: {
          select: {
            ordens: true,
            preventivas: true,
            planosPreventivos: true,
            movimentacoesPeca: true,
          },
        },
        pecas: {
          where: {
            ativo: true,
          },
          orderBy: {
            peca: {
              nome: "asc",
            },
          },
          select: {
            id: true,
            quantidadeInstalada: true,
            criticidade: true,
            localAplicacao: true,
            observacoes: true,
            peca: {
              select: {
                id: true,
                codigo: true,
                nome: true,
                fabricante: true,
                modelo: true,
                partNumber: true,
                categoria: true,
                unidade: true,
                estoque: {
                  select: {
                    quantidadeAtual: true,
                    estoqueMinimo: true,
                    estoqueMaximo: true,
                    localizacao: true,
                  },
                },
                movimentacoes: {
                  where: {
                    maquinaId: params.maquina,
                  },
                  orderBy: {
                    dataMovimentacao: "desc",
                  },
                  take: 1,
                  select: {
                    dataMovimentacao: true,
                    tipo: true,
                    origem: true,
                    tipoIntervencao: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  const setorSelecionado =
    (maquinaSelecionada
      ? setores.find((setor) => setor.id === maquinaSelecionada?.setorId)
      : setores.find((setor) => setor.id === params.setor)) ??
    setores[0] ??
    null;

  const estoqueTotal = estoques.reduce(
    (total, item) => total + item.quantidadeAtual,
    0
  );

  const estoquesCriticos = estoques.filter(
    (item) =>
      item.quantidadeAtual <= 0 ||
      (item.estoqueMinimo > 0 &&
        item.quantidadeAtual <= item.estoqueMinimo)
  ).length;

  const totalMaquinas = setores.reduce(
    (total, setor) => total + setor.maquinas.length,
    0
  );

  const pecasCriticasDaMaquina =
    maquinaSelecionada?.pecas.filter(
      (item) =>
        item.criticidade === "CRITICA" || item.criticidade === "ALTA"
    ).length ?? 0;

  const estoquesEmAtencaoDaMaquina =
    maquinaSelecionada?.pecas.filter((item) => {
      const atual = item.peca.estoque?.quantidadeAtual ?? 0;
      const minimo = item.peca.estoque?.estoqueMinimo ?? 0;

      return atual <= 0 || (minimo > 0 && atual <= minimo);
    }).length ?? 0;

  return (
    <main className="min-h-screen bg-[#050816] font-sans text-white">
      {/* HEADER */}
      <header className="border-b border-white/[0.06] bg-[#070b15]/95">
        <div className="mx-auto flex w-full max-w-[1640px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/admin"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-400 transition hover:border-cyan-400/20 hover:bg-cyan-400/[0.05] hover:text-cyan-300"
              aria-label="Voltar"
            >
              <ArrowLeft size={19} />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                <span>Sistema OS</span>
                <ChevronRight size={12} />
                <span className="text-cyan-300">Peças & Componentes</span>
              </div>

              <p className="mt-1.5 truncate text-[13px] font-medium text-slate-400">
                Gestão técnica dos componentes das máquinas
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="hidden items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-2.5 text-[13px] font-bold text-slate-300 transition hover:border-cyan-400/20 hover:bg-cyan-400/[0.05] hover:text-white sm:flex"
          >
            <ArrowLeft size={16} />
            Página principal
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1640px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        {/* CABEÇALHO */}
        <section className="flex flex-col gap-5 border-b border-white/[0.07] pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.17em] text-cyan-300">
              <CircleGauge size={14} />
              Gestão técnica de ativos
            </div>

            <h1 className="mt-3 text-[36px] font-black leading-tight tracking-[-0.035em] text-white sm:text-[42px] lg:text-[46px]">
              Peças & Componentes
            </h1>

            <p className="mt-3 max-w-3xl text-[15px] font-medium leading-7 text-slate-400">
              Consulte as peças por setor e máquina, acompanhe reservas,
              criticidade e histórico de manutenção.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.03] px-4 py-3.5">
              <ShieldCheck size={18} className="shrink-0 text-emerald-300" />

              <div>
                <p className="text-[13px] font-bold text-slate-200">
                  Controle independente
                </p>

                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  OS e preventiva são vínculos de rastreabilidade
                </p>
              </div>
            </div>

            <Link
              href={`/admin/pecas/nova${setorSelecionado ? `?setor=${setorSelecionado.id}${maquinaSelecionada ? `&maquina=${maquinaSelecionada.id}` : ""}` : ""}`}
              className="inline-flex h-[50px] items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 text-[13px] font-black text-[#031019] transition hover:bg-cyan-300"
            >
              <PackagePlus size={17} />
              Cadastrar peça
            </Link>
          </div>
        </section>

        {/* INDICADORES */}
        <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Indicador
            titulo="Peças cadastradas"
            valor={totalPecas}
            descricao="Itens ativos no catálogo"
            icon={<Package size={19} />}
          />

          <Indicador
            titulo="Máquinas produtivas"
            valor={totalMaquinas}
            descricao={`${totalAplicacoes} vínculo(s) peça × máquina`}
            icon={<Cog size={19} />}
          />

          <Indicador
            titulo="Reserva disponível"
            valor={estoqueTotal}
            descricao={
              estoquesCriticos > 0
                ? `${estoquesCriticos} item(ns) exigem atenção`
                : "Nenhum item crítico"
            }
            icon={<Warehouse size={19} />}
            alerta={estoquesCriticos > 0}
          />

          <Indicador
            titulo="Movimentações"
            valor={movimentacoes30Dias}
            descricao="Registradas nos últimos 30 dias"
            icon={<RefreshCcw size={19} />}
          />
        </section>

        {/* PASSO 1 */}
        <section className="mt-8">
          <div className="mb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/[0.09] text-[11px] font-black text-cyan-300">
                01
              </span>

              <h2 className="text-[17px] font-extrabold tracking-[-0.01em] text-white">
                Escolha o setor
              </h2>
            </div>

            <p className="mt-2 pl-10 text-[12px] font-medium text-slate-500">
              Apenas os quatro setores produtivos com máquinas
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {setores.map((setor) => {
              const ativo = setorSelecionado?.id === setor.id;

              const pecasNoSetor = setor.maquinas.reduce(
                (total, maquina) => total + maquina._count.pecas,
                0
              );

              return (
                <Link
                  key={setor.id}
                  href={`/admin/pecas?setor=${setor.id}`}
                  className={[
                    "group rounded-2xl border p-5 transition duration-200",
                    ativo
                      ? "border-cyan-400/25 bg-cyan-400/[0.055] shadow-[inset_0_-2px_0_rgba(34,211,238,0.75)]"
                      : "border-white/[0.065] bg-[#080c18] hover:border-white/[0.12] hover:bg-[#0a0f1d]",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <div
                        className={[
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                          ativo
                            ? "border-cyan-400/15 bg-cyan-400/[0.07] text-cyan-300"
                            : "border-white/[0.06] bg-white/[0.02] text-slate-500",
                        ].join(" ")}
                      >
                        <Layers3 size={19} />
                      </div>

                      <div className="min-w-0">
                        <p
                          className={[
                            "truncate text-[16px] font-extrabold tracking-[-0.01em]",
                            ativo ? "text-white" : "text-slate-200",
                          ].join(" ")}
                        >
                          {setor.nome}
                        </p>

                        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                          {setor.maquinas.length} máquina(s)
                          <span className="mx-1.5">•</span>
                          {pecasNoSetor} peça(s)
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      size={17}
                      className={ativo ? "text-cyan-300" : "text-slate-600"}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* PASSO 2 */}
        {setorSelecionado && (
          <section className="mt-8">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/[0.09] text-[11px] font-black text-cyan-300">
                02
              </span>

              <h2 className="text-[17px] font-extrabold tracking-[-0.01em] text-white">
                Escolha a máquina
              </h2>
            </div>

            <details
              className="group overflow-hidden rounded-2xl border border-white/[0.07] bg-[#080c18]"
              open={!maquinaSelecionada}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 marker:hidden">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.025] text-cyan-300">
                    <Cog size={19} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-cyan-300">
                      {setorSelecionado.nome}
                    </p>

                    <p className="mt-1.5 truncate text-[15px] font-bold text-slate-200">
                      {maquinaSelecionada
                        ? maquinaSelecionada.nome
                        : "Selecione uma máquina"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden text-[12px] font-semibold text-slate-500 sm:block">
                    {setorSelecionado.maquinas.length} máquina(s)
                  </span>

                  <ChevronDown
                    size={19}
                    className="text-slate-500 transition group-open:rotate-180"
                  />
                </div>
              </summary>

              <div className="border-t border-white/[0.06] p-4 sm:p-5">
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {setorSelecionado.maquinas.map((maquina) => {
                    const ativa = maquinaSelecionada?.id === maquina.id;

                    return (
                      <Link
                        key={maquina.id}
                        href={`/admin/pecas?setor=${setorSelecionado.id}&maquina=${maquina.id}`}
                        className={[
                          "group/machine rounded-xl border px-4 py-4 transition duration-200",
                          ativa
                            ? "border-cyan-400/25 bg-cyan-400/[0.06]"
                            : "border-white/[0.055] bg-[#0a0f1d] hover:border-white/[0.12] hover:bg-[#0d1322]",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p
                              className={[
                                "truncate text-[14px] font-extrabold tracking-[-0.005em]",
                                ativa ? "text-white" : "text-slate-200",
                              ].join(" ")}
                            >
                              {maquina.nome}
                            </p>

                            <div className="mt-2.5 flex flex-wrap gap-x-2 gap-y-1 text-[10px] font-semibold text-slate-500">
                              <span>{maquina._count.pecas} peça(s)</span>
                              <span>•</span>
                              <span>{maquina._count.ordens} OS</span>
                              <span>•</span>
                              <span>
                                {maquina._count.planosPreventivos +
                                  maquina._count.preventivas}{" "}
                                prev.
                              </span>
                            </div>
                          </div>

                          <ChevronRight
                            size={15}
                            className={[
                              "mt-0.5 shrink-0 transition group-hover/machine:translate-x-0.5",
                              ativa ? "text-cyan-300" : "text-slate-600",
                            ].join(" ")}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </details>
          </section>
        )}

        {/* PASSO 3 */}
        <section className="mt-8">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/[0.09] text-[11px] font-black text-cyan-300">
              03
            </span>

            <h2 className="text-[17px] font-extrabold tracking-[-0.01em] text-white">
              Dossiê da máquina
            </h2>
          </div>

          {!maquinaSelecionada ? (
            <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-dashed border-white/[0.08] bg-[#080c18] px-6">
              <div className="max-w-md text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02] text-slate-500">
                  <Wrench size={23} />
                </div>

                <h3 className="mt-4 text-[16px] font-extrabold text-slate-200">
                  Nenhuma máquina selecionada
                </h3>

                <p className="mt-2 text-[12px] font-medium leading-5 text-slate-500">
                  Escolha um setor e depois uma máquina para visualizar os
                  componentes, reserva e histórico técnico.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/[0.07] bg-[#080c18] p-5 sm:p-6">
                <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-cyan-400/15 bg-cyan-400/[0.05] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-cyan-300">
                        {maquinaSelecionada.setor.nome}
                      </span>

                      {maquinaSelecionada.setor.empresa?.nome && (
                        <span className="text-[12px] font-semibold text-slate-500">
                          {maquinaSelecionada.setor.empresa.nome}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-[34px] font-black leading-tight tracking-[-0.035em] text-white sm:text-[38px]">
                      {maquinaSelecionada.nome}
                    </h3>

                    <p className="mt-2 text-[13px] font-medium text-slate-400">
                      Componentes, manutenção e movimentações deste equipamento.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:min-w-[580px]">
                    <MiniIndicador
                      titulo="Peças"
                      valor={maquinaSelecionada.pecas.length}
                      icon={<Package size={15} />}
                    />

                    <MiniIndicador
                      titulo="OS"
                      valor={maquinaSelecionada._count.ordens}
                      icon={<ClipboardList size={15} />}
                    />

                    <MiniIndicador
                      titulo="Preventivas"
                      valor={
                        maquinaSelecionada._count.planosPreventivos +
                        maquinaSelecionada._count.preventivas
                      }
                      icon={<Wrench size={15} />}
                    />

                    <MiniIndicador
                      titulo="Movimentações"
                      valor={maquinaSelecionada._count.movimentacoesPeca}
                      icon={<History size={15} />}
                    />
                  </div>
                </div>
              </div>

              {(pecasCriticasDaMaquina > 0 ||
                estoquesEmAtencaoDaMaquina > 0) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {pecasCriticasDaMaquina > 0 && (
                    <AlertaTecnico
                      titulo="Componentes críticos"
                      valor={pecasCriticasDaMaquina}
                      descricao="Peças classificadas com criticidade alta ou crítica."
                    />
                  )}

                  {estoquesEmAtencaoDaMaquina > 0 && (
                    <AlertaTecnico
                      titulo="Reserva em atenção"
                      valor={estoquesEmAtencaoDaMaquina}
                      descricao="Componentes sem estoque ou próximos do mínimo."
                    />
                  )}
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#080c18]">
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-5 py-4.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/10 bg-cyan-400/[0.04] text-cyan-300">
                      <Package size={18} />
                    </div>

                    <div>
                      <h4 className="text-[15px] font-extrabold text-white">
                        Peças da máquina
                      </h4>

                      <p className="mt-1 text-[11px] font-medium text-slate-500">
                        Componentes instalados e estoque reserva
                      </p>
                    </div>
                  </div>

                  <span className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                    {maquinaSelecionada.pecas.length} item(ns)
                  </span>
                </div>

                {maquinaSelecionada.pecas.length === 0 ? (
                  <div className="p-5 sm:p-6">
                    <div className="flex min-h-[230px] items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-[#0a0f1d] px-6">
                      <div className="max-w-md text-center">
                        <Package size={25} className="mx-auto text-slate-600" />

                        <h5 className="mt-4 text-[15px] font-extrabold text-slate-200">
                          Nenhuma peça vinculada
                        </h5>

                        <p className="mt-2 text-[12px] font-medium leading-5 text-slate-500">
                          Esta máquina ainda não possui componentes cadastrados.
                          Quando adicionarmos as primeiras peças, toda a
                          estrutura técnica aparecerá aqui.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.045]">
                    {maquinaSelecionada.pecas.map((aplicacao) => {
                      const estoque = aplicacao.peca.estoque;
                      const quantidadeAtual = estoque?.quantidadeAtual ?? 0;
                      const estoqueMinimo = estoque?.estoqueMinimo ?? 0;

                      const situacao = situacaoEstoque(
                        quantidadeAtual,
                        estoqueMinimo
                      );

                      const ultimaMovimentacao =
                        aplicacao.peca.movimentacoes[0];

                      return (
                        <div
                          key={aplicacao.id}
                          className="grid gap-4 px-5 py-4.5 transition hover:bg-white/[0.012] lg:grid-cols-[minmax(260px,1.4fr)_minmax(160px,0.8fr)_100px_100px_130px_160px]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-extrabold text-slate-100">
                              {aplicacao.peca.nome}
                            </p>

                            <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[10px] font-semibold text-slate-500">
                              <span>{aplicacao.peca.codigo}</span>

                              {aplicacao.peca.fabricante && (
                                <>
                                  <span>•</span>
                                  <span>{aplicacao.peca.fabricante}</span>
                                </>
                              )}

                              {aplicacao.peca.partNumber && (
                                <>
                                  <span>•</span>
                                  <span>PN {aplicacao.peca.partNumber}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <InfoPeca
                            label="Aplicação"
                            value={aplicacao.localAplicacao || "—"}
                          />

                          <InfoPeca
                            label="Instaladas"
                            value={String(aplicacao.quantidadeInstalada)}
                            destaque
                          />

                          <InfoPeca
                            label="Reserva"
                            value={String(quantidadeAtual)}
                            destaque
                          />

                          <div>
                            <p className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-600">
                              Criticidade
                            </p>

                            <span
                              className={[
                                "inline-flex rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em]",
                                classeCriticidade(aplicacao.criticidade),
                              ].join(" ")}
                            >
                              {textoCriticidade(aplicacao.criticidade)}
                            </span>
                          </div>

                          <div>
                            <p className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-600">
                              Situação
                            </p>

                            <span
                              className={[
                                "inline-flex rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em]",
                                situacao.classe,
                              ].join(" ")}
                            >
                              {situacao.texto}
                            </span>

                            <p className="mt-2 text-[10px] font-medium text-slate-600">
                              {ultimaMovimentacao
                                ? `Última mov. ${formatarData(
                                    ultimaMovimentacao.dataMovimentacao
                                  )}`
                                : "Sem movimentações"}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Indicador({
  titulo,
  valor,
  descricao,
  icon,
  alerta = false,
}: {
  titulo: string;
  valor: number;
  descricao: string;
  icon: React.ReactNode;
  alerta?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.065] bg-[#080c18] px-5 py-4.5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
            {titulo}
          </p>

          <p className="mt-2.5 text-[30px] font-black leading-none tracking-[-0.035em] text-white">
            {valor}
          </p>

          <p className="mt-2 text-[11px] font-medium leading-4 text-slate-500">
            {descricao}
          </p>
        </div>

        <div
          className={[
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
            alerta
              ? "border-amber-400/15 bg-amber-400/[0.05] text-amber-300"
              : "border-cyan-400/12 bg-cyan-400/[0.04] text-cyan-300",
          ].join(" ")}
        >
          {alerta ? <AlertTriangle size={18} /> : icon}
        </div>
      </div>
    </div>
  );
}

function MiniIndicador({
  titulo,
  valor,
  icon,
}: {
  titulo: string;
  valor: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0a0f1d] px-3 py-3.5">
      <div className="flex items-center justify-center gap-1.5 text-slate-500">
        {icon}

        <span className="text-[9px] font-extrabold uppercase tracking-[0.1em]">
          {titulo}
        </span>
      </div>

      <p className="mt-2 text-center text-[23px] font-black leading-none tracking-[-0.03em] text-white">
        {valor}
      </p>
    </div>
  );
}

function AlertaTecnico({
  titulo,
  valor,
  descricao,
}: {
  titulo: string;
  valor: number;
  descricao: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-amber-400/12 bg-amber-400/[0.035] px-4 py-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/[0.07] text-amber-300">
        <AlertTriangle size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-extrabold text-slate-200">
            {titulo}
          </p>

          <span className="rounded-md bg-amber-400/[0.08] px-2 py-0.5 text-[10px] font-black text-amber-300">
            {valor}
          </span>
        </div>

        <p className="mt-1 text-[11px] font-medium text-slate-500">
          {descricao}
        </p>
      </div>
    </div>
  );
}

function InfoPeca({
  label,
  value,
  destaque = false,
}: {
  label: string;
  value: string;
  destaque?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-600">
        {label}
      </p>

      <p
        className={[
          "mt-1.5 truncate",
          destaque
            ? "text-[15px] font-black text-white"
            : "text-[13px] font-semibold text-slate-300",
        ].join(" ")}
      >
        {value}
      </p>
    </div>
  );
}

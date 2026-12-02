import Link from "next/link";
import {
  ArrowLeft,
  CalendarRange,
  History,
  UserRound,
} from "lucide-react";
import {
  getServerSession,
} from "next-auth";
import {
  cookies,
} from "next/headers";
import {
  redirect,
  notFound,
} from "next/navigation";
import {
  Prisma,
} from "@prisma/client";

import {
  authOptions,
} from "@/src/lib/auth";
import {
  prisma,
} from "@/src/lib/prisma";
import {
  KPI_PESSOAS_COOKIE,
  validarTokenKpiPessoas,
} from "@/src/lib/kpiPessoasAccess";
import {
  classificarNotaKpi,
  normalizarCompetenciaKpi,
  rotuloCompetenciaKpi,
} from "@/src/lib/kpiPessoas";
import AvaliacaoPessoasForm from "@/components/AvaliacaoPessoasForm";

export const dynamic =
  "force-dynamic";

export const revalidate = 0;

type PageProps = {
  params: Promise<{
    colaboradorId: string;
  }>;
  searchParams?: Promise<{
    competencia?: string;
  }>;
};

type AvaliacaoRow = {
  id: string;
  colaboradorId: string;
  avaliadorId: string;
  competencia: string;
  notaResultado: number;
  notaComportamento: number;
  notaEvolucao: number;
  notaFinal: number;
  observacaoGeral:
    | string
    | null;
  updatedAt: Date;
};

type ItemRow = {
  criterio: string;
  nota: number;
  observacao:
    | string
    | null;
};

export default async function AvaliacaoColaboradorPage({
  params,
  searchParams,
}: PageProps) {
  const session =
    await getServerSession(
      authOptions
    );

  if (!session) {
    redirect("/login");
  }

  const userId =
    String(
      (
        session.user as
          | {
              id?: string;
            }
          | undefined
      )?.id ?? ""
    ).trim();

  if (!userId) {
    redirect("/login");
  }

  const usuario =
    await prisma.user.findUnique({
      where: {
        id: userId,
      },

      select: {
        id: true,
        ativo: true,
        perfil: true,
      },
    });

  if (
    !usuario?.ativo ||
    usuario.perfil !==
      "ADMIN"
  ) {
    redirect(
      "/admin/dashboard-colaboradores"
    );
  }

  const cookieStore =
    await cookies();

  const token =
    cookieStore.get(
      KPI_PESSOAS_COOKIE
    )?.value;

  if (
    !validarTokenKpiPessoas(
      token,
      usuario.id
    )
  ) {
    redirect(
      "/admin/dashboard-colaboradores/kpi-gerencial/acesso"
    );
  }

  const {
    colaboradorId,
  } = await params;

  const query =
    await searchParams;

  const competencia =
    normalizarCompetenciaKpi(
      query?.competencia
    );

  const colaborador =
    await prisma.user.findFirst({
      where: {
        id: colaboradorId,
        ativo: true,
        ordensResponsavel: {
          some: {},
        },
      },

      select: {
        id: true,
        nome: true,
        email: true,

        setor: {
          select: {
            nome: true,
          },
        },

        funcao: {
          select: {
            nome: true,
          },
        },
      },
    });

  if (!colaborador) {
    notFound();
  }

  let avaliacao:
    | AvaliacaoRow
    | null = null;

  let itens:
    ItemRow[] = [];

  let historico:
    AvaliacaoRow[] = [];

  try {
    const avaliacoes =
      await prisma.$queryRaw<
        AvaliacaoRow[]
      >(
        Prisma.sql`
          SELECT
            "id",
            "colaboradorId",
            "avaliadorId",
            "competencia",
            "notaResultado",
            "notaComportamento",
            "notaEvolucao",
            "notaFinal",
            "observacaoGeral",
            "updatedAt"
          FROM "AvaliacaoDesempenho"
          WHERE "colaboradorId" = ${colaboradorId}
            AND "competencia" = ${competencia}
          LIMIT 1
        `
      );

    avaliacao =
      avaliacoes[0] ??
      null;

    if (avaliacao) {
      itens =
        await prisma.$queryRaw<
          ItemRow[]
        >(
          Prisma.sql`
            SELECT
              "criterio",
              "nota",
              "observacao"
            FROM "ItemAvaliacaoDesempenho"
            WHERE "avaliacaoId" = ${avaliacao.id}
            ORDER BY "createdAt" ASC
          `
        );
    }

    historico =
      await prisma.$queryRaw<
        AvaliacaoRow[]
      >(
        Prisma.sql`
          SELECT
            "id",
            "colaboradorId",
            "avaliadorId",
            "competencia",
            "notaResultado",
            "notaComportamento",
            "notaEvolucao",
            "notaFinal",
            "observacaoGeral",
            "updatedAt"
          FROM "AvaliacaoDesempenho"
          WHERE "colaboradorId" = ${colaboradorId}
          ORDER BY "competencia" DESC
          LIMIT 12
        `
      );
  } catch {
    /*
     * Antes do SQL ser aplicado, a página continua abrindo.
     * O formulário só conseguirá salvar depois da criação das tabelas.
     */
  }

  const classificacao =
    avaliacao
      ? classificarNotaKpi(
          Number(
            avaliacao.notaFinal
          )
        )
      : null;

  const iniciais =
    colaborador.nome
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map(
        (parte) =>
          parte[0]?.toUpperCase()
      )
      .join("");

  return (
    <main className="min-h-screen bg-[#020617] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1500px] space-y-5">
        <header className="relative overflow-hidden rounded-[26px] border border-cyan-400/15 bg-[linear-gradient(120deg,#07101f_0%,#071827_58%,#06101d_100%)] p-5 sm:p-6">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Link
                href={`/admin/dashboard-colaboradores/kpi-gerencial?competencia=${competencia}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-400 transition hover:text-cyan-300"
              >
                <ArrowLeft
                  size={18}
                />
              </Link>

              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.06] text-sm font-black text-cyan-200">
                {iniciais ||
                  "US"}
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.15em] text-cyan-300">
                  Avaliação individual
                </p>

                <h1 className="mt-1 truncate text-2xl font-black tracking-[-0.035em] text-white sm:text-3xl">
                  {
                    colaborador.nome
                  }
                </h1>

                <p className="mt-1 text-xs text-slate-500">
                  {colaborador.funcao?.nome ??
                    "Função não definida"}
                  <span className="mx-2">
                    •
                  </span>
                  {colaborador.setor?.nome ??
                    "Setor não definido"}
                </p>
              </div>
            </div>

            <form className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label>
                <span className="mb-1.5 flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.08em] text-slate-500">
                  <CalendarRange
                    size={13}
                  />
                  Competência
                </span>

                <input
                  type="month"
                  name="competencia"
                  defaultValue={
                    competencia
                  }
                  className="h-11 rounded-xl border border-white/[0.08] bg-[#030817] px-4 text-sm font-bold text-white outline-none focus:border-cyan-400/40"
                />
              </label>

              <button
                type="submit"
                className="h-11 rounded-xl bg-white px-4 text-sm font-black text-slate-950 transition hover:bg-cyan-50"
              >
                Consultar
              </button>
            </form>
          </div>
        </header>

        <section className="grid gap-3 md:grid-cols-[1fr_340px]">
          <div className="rounded-[20px] border border-white/[0.07] bg-[#070c1b] p-4">
            <div className="flex items-center gap-3">
              <UserRound
                size={18}
                className="text-cyan-300"
              />

              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.09em] text-slate-600">
                  Competência
                </p>

                <p className="mt-0.5 text-sm font-black capitalize text-white">
                  {rotuloCompetenciaKpi(
                    competencia
                  )}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              A nota final é calculada automaticamente pelos pesos dos nove critérios. Use as observações como evidência da avaliação, não apenas como comentário genérico.
            </p>
          </div>

          <div className="rounded-[20px] border border-white/[0.07] bg-[#070c1b] p-4">
            <p className="text-[9px] font-black uppercase tracking-[0.09em] text-slate-600">
              Situação do mês
            </p>

            {avaliacao ? (
              <>
                <div className="mt-2 flex items-end justify-between gap-3">
                  <p className="text-3xl font-black text-white">
                    {Number(
                      avaliacao.notaFinal
                    ).toFixed(2)}
                  </p>

                  <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.05] px-2.5 py-1 text-[10px] font-black text-emerald-300">
                    {classificacao?.label}
                  </span>
                </div>

                <p className="mt-1 text-[10px] text-slate-600">
                  Avaliação já registrada. Salvar novamente atualiza a mesma competência.
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm font-black text-amber-300">
                Avaliação pendente
              </p>
            )}
          </div>
        </section>

        <AvaliacaoPessoasForm
          colaboradorId={
            colaborador.id
          }
          competencia={
            competencia
          }
          itensIniciais={
            itens.map(
              (item) => ({
                criterio:
                  item.criterio,
                nota:
                  Number(
                    item.nota
                  ),
                observacao:
                  item.observacao,
              })
            )
          }
          observacaoGeralInicial={
            avaliacao?.observacaoGeral ??
            null
          }
        />

        <section className="rounded-[24px] border border-white/[0.07] bg-[#070c1b] p-5">
          <div className="flex items-center gap-3">
            <History
              size={18}
              className="text-violet-300"
            />

            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.1em] text-violet-300">
                Histórico
              </p>

              <h2 className="mt-0.5 text-lg font-black text-white">
                Últimas competências
              </h2>
            </div>
          </div>

          {historico.length ===
          0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-white/[0.08] bg-[#030817] p-5 text-sm text-slate-600">
              Ainda não existem avaliações salvas para este colaborador.
            </div>
          ) : (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
              {historico.map(
                (item) => {
                  const info =
                    classificarNotaKpi(
                      Number(
                        item.notaFinal
                      )
                    );

                  return (
                    <Link
                      key={
                        item.id
                      }
                      href={`/admin/dashboard-colaboradores/kpi-gerencial/${colaborador.id}?competencia=${item.competencia}`}
                      className="rounded-xl border border-white/[0.06] bg-[#030817] p-3.5 transition hover:border-cyan-400/20"
                    >
                      <p className="text-[9px] font-black uppercase tracking-[0.08em] text-slate-600">
                        {rotuloCompetenciaKpi(
                          item.competencia
                        )}
                      </p>

                      <p className="mt-2 text-2xl font-black text-white">
                        {Number(
                          item.notaFinal
                        ).toFixed(2)}
                      </p>

                      <p className="mt-1 text-[10px] font-bold text-cyan-300">
                        {info.label}
                      </p>
                    </Link>
                  );
                }
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

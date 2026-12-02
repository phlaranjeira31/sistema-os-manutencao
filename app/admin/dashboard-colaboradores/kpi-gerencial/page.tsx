import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Handshake,
  Lightbulb,
  LockKeyhole,
  LogOut,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import {
  getServerSession,
} from "next-auth";
import {
  cookies,
} from "next/headers";
import {
  redirect,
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
} from "@/src/lib/kpiPessoas";
export const dynamic =
  "force-dynamic";

export const revalidate = 0;

type PageProps = {
  searchParams?: Promise<{
    competencia?: string;
  }>;
};

type AvaliacaoResumoRow = {
  colaboradorId: string;
  notaResultado: number;
  notaComportamento: number;
  notaEvolucao: number;
  notaFinal: number;
  updatedAt: Date;
};

const CRITERIOS = [
  {
    pilar: "Resultado",
    nome: "Produtividade",
    peso: 20,
    descricao:
      "Entrega das atividades programadas e capacidade de execução.",
  },
  {
    pilar: "Resultado",
    nome: "Qualidade",
    peso: 20,
    descricao:
      "Qualidade da execução, consistência e prevenção de retrabalho.",
  },
  {
    pilar: "Comportamento",
    nome: "Comprometimento",
    peso: 10,
    descricao:
      "Pontualidade, responsabilidade e cumprimento dos combinados.",
  },
  {
    pilar: "Comportamento",
    nome: "Segurança",
    peso: 10,
    descricao:
      "Cumprimento das normas, procedimentos e boas práticas.",
  },
  {
    pilar: "Comportamento",
    nome: "Trabalho em equipe",
    peso: 10,
    descricao:
      "Cooperação, comunicação e apoio aos colegas.",
  },
  {
    pilar: "Comportamento",
    nome: "Organização",
    peso: 5,
    descricao:
      "Cuidado com ferramentas, ambiente e organização do trabalho.",
  },
  {
    pilar: "Evolução",
    nome: "Conhecimento técnico",
    peso: 10,
    descricao:
      "Capacidade de diagnosticar, compreender e resolver problemas.",
  },
  {
    pilar: "Evolução",
    nome: "Iniciativa",
    peso: 8,
    descricao:
      "Capacidade de identificar problemas e propor melhorias.",
  },
  {
    pilar: "Evolução",
    nome: "Desenvolvimento",
    peso: 7,
    descricao:
      "Interesse em aprender, evoluir e compartilhar conhecimento.",
  },
] as const;

function competenciaAtual() {
  const now =
    new Date();

  const formatter =
    new Intl.DateTimeFormat(
      "en-CA",
      {
        timeZone:
          "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
      }
    );

  const parts =
    formatter.formatToParts(
      now
    );

  const year =
    parts.find(
      (item) =>
        item.type === "year"
    )?.value;

  const month =
    parts.find(
      (item) =>
        item.type === "month"
    )?.value;

  return `${year}-${month}`;
}

function normalizarCompetencia(
  valor:
    | string
    | undefined
) {
  if (
    valor &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(
      valor
    )
  ) {
    return valor;
  }

  return competenciaAtual();
}

function rotuloCompetencia(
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

export default async function KpiGerencialPage({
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
        perfil: true,
        ativo: true,
      },
    });

  if (
    !usuario?.ativo ||
    usuario.perfil !== "ADMIN"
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

  const params =
    await searchParams;

  const competencia =
    normalizarCompetencia(
      params?.competencia
    );

  const colaboradores =
    await prisma.user.findMany({
      where: {
        ativo: true,
        ordensResponsavel: {
          some: {},
        },
      },

      orderBy: {
        nome: "asc",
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

  let avaliacoes:
    AvaliacaoResumoRow[] = [];

  try {
    avaliacoes =
      await prisma.$queryRaw<
        AvaliacaoResumoRow[]
      >(
        Prisma.sql`
          SELECT
            "colaboradorId",
            "notaResultado",
            "notaComportamento",
            "notaEvolucao",
            "notaFinal",
            "updatedAt"
          FROM "AvaliacaoDesempenho"
          WHERE "competencia" = ${competencia}
        `
      );
  } catch {
    /*
     * Mantém a tela funcional antes da criação
     * das tabelas do KPI Gerencial.
     */
  }

  const avaliacoesPorColaborador =
    new Map(
      avaliacoes.map(
        (avaliacao) => [
          avaliacao.colaboradorId,
          avaliacao,
        ]
      )
    );

  const media = (
    campo:
      | "notaResultado"
      | "notaComportamento"
      | "notaEvolucao"
      | "notaFinal"
  ) => {
    if (
      avaliacoes.length === 0
    ) {
      return null;
    }

    return (
      avaliacoes.reduce(
        (total, item) =>
          total +
          Number(
            item[campo]
          ),
        0
      ) /
      avaliacoes.length
    );
  };

  const mediaFinal =
    media("notaFinal");

  const mediaResultado =
    media(
      "notaResultado"
    );

  const mediaComportamento =
    media(
      "notaComportamento"
    );

  const mediaEvolucao =
    media(
      "notaEvolucao"
    );

  const classificacaoEquipe =
    mediaFinal !== null
      ? classificarNotaKpi(
          mediaFinal
        )
      : null;

  return (
    <main className="min-h-screen bg-[#020617] text-white">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#020617]/95 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/admin/dashboard-colaboradores"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-200"
              aria-label="Voltar"
            >
              <ArrowLeft size={18} />
            </Link>

            <div className="flex h-11 w-[68px] shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03]">
              <Image
                src="/logo.sequoia.png"
                alt="Sequoia"
                width={58}
                height={34}
                priority
                className="h-auto w-auto max-h-9"
              />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">
                Gestão protegida
              </p>

              <h1 className="truncate text-[17px] font-black tracking-[-0.02em] text-white sm:text-[19px]">
                KPI Gerencial de Pessoas
              </h1>
            </div>
          </div>

          <form
            action="/api/admin/kpi-pessoas/bloquear"
            method="POST"
          >
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-400/15 bg-red-400/[0.05] px-4 text-xs font-black text-red-300 transition hover:bg-red-400/[0.1]"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">
                Bloquear KPI
              </span>
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1680px] space-y-5 px-4 py-7 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[28px] border border-cyan-400/15 bg-[linear-gradient(120deg,#07101f_0%,#071827_58%,#06101d_100%)] p-6 sm:p-7 lg:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-400/[0.07] blur-3xl" />

          <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-cyan-300">
                <LockKeyhole size={15} />
                Avaliação gerencial
              </div>

              <h2 className="mt-3 text-3xl font-black tracking-[-0.045em] text-white sm:text-4xl">
                Desempenho de Pessoas
              </h2>

              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                Resultado, comportamento e evolução profissional avaliados de forma estruturada, sem transformar a manutenção em uma competição por quantidade de OS.
              </p>
            </div>

            <form className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label>
                <span className="mb-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
                  <CalendarRange size={14} />
                  Competência
                </span>

                <input
                  type="month"
                  name="competencia"
                  defaultValue={competencia}
                  className="h-11 rounded-xl border border-white/[0.08] bg-[#030817] px-4 text-sm font-bold text-white outline-none focus:border-cyan-400/40"
                />
              </label>

              <button
                type="submit"
                className="h-11 rounded-xl bg-cyan-400 px-5 text-sm font-black text-slate-950 transition hover:bg-cyan-300"
              >
                Consultar
              </button>
            </form>
          </div>
        </section>

        <section className="grid gap-3 md:grid-cols-3">
          <PilarCard
            title="Resultado"
            weight="40%"
            description="O que a pessoa entrega."
            icon={<Target size={20} />}
            tone="cyan"
          />

          <PilarCard
            title="Comportamento"
            weight="35%"
            description="Como trabalha e se relaciona."
            icon={<Handshake size={20} />}
            tone="violet"
          />

          <PilarCard
            title="Evolução"
            weight="25%"
            description="Quanto aprende e melhora."
            icon={<GraduationCap size={20} />}
            tone="green"
          />
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.05fr_.95fr]">
          <div className="rounded-[24px] border border-white/[0.07] bg-[#070c1b] p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] text-cyan-300">
                <ClipboardCheck size={18} />
              </div>

              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.12em] text-cyan-300">
                  Modelo de avaliação
                </p>

                <h3 className="mt-0.5 text-lg font-black text-white">
                  Critérios e pesos
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Nota individual de 0 a 10 com média ponderada.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-2.5">
              {CRITERIOS.map(
                (criterio) => (
                  <div
                    key={criterio.nome}
                    className="grid gap-3 rounded-xl border border-white/[0.06] bg-[#030817] p-3.5 sm:grid-cols-[150px_1fr_auto] sm:items-center"
                  >
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-[0.08em] text-slate-600">
                        {criterio.pilar}
                      </p>

                      <p className="mt-1 text-sm font-black text-white">
                        {criterio.nome}
                      </p>
                    </div>

                    <p className="text-xs leading-5 text-slate-500">
                      {criterio.descricao}
                    </p>

                    <span className="w-fit rounded-full border border-cyan-400/15 bg-cyan-400/[0.05] px-2.5 py-1 text-[10px] font-black text-cyan-300">
                      {criterio.peso}%
                    </span>
                  </div>
                )
              )}
            </div>
          </div>

          <div className="space-y-5">
            <section className="rounded-[24px] border border-white/[0.07] bg-[#070c1b] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] text-emerald-300">
                  <ShieldCheck size={18} />
                </div>

                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.12em] text-emerald-300">
                    Competência selecionada
                  </p>

                  <h3 className="mt-0.5 text-lg font-black capitalize text-white">
                    {rotuloCompetencia(competencia)}
                  </h3>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <MiniKpi
                  label="Avaliações"
                  value={`${avaliacoes.length}/${colaboradores.length}`}
                />

                <MiniKpi
                  label="Média da equipe"
                  value={
                    mediaFinal !== null
                      ? mediaFinal.toFixed(
                          2
                        )
                      : "—"
                  }
                />

                <MiniKpi
                  label="Resultado"
                  value={
                    mediaResultado !== null
                      ? mediaResultado.toFixed(
                          2
                        )
                      : "—"
                  }
                />

                <MiniKpi
                  label="Comportamento"
                  value={
                    mediaComportamento !== null
                      ? mediaComportamento.toFixed(
                          2
                        )
                      : "—"
                  }
                />

                <MiniKpi
                  label="Evolução"
                  value={
                    mediaEvolucao !== null
                      ? mediaEvolucao.toFixed(
                          2
                        )
                      : "—"
                  }
                />

                <MiniKpi
                  label="Classificação"
                  value={
                    classificacaoEquipe?.label ??
                    "—"
                  }
                />
              </div>

              <div className="mt-4 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.03] p-4">
                <p className="text-xs leading-5 text-slate-500">
                  A média da equipe considera somente as avaliações já registradas nesta competência e não gera ranking entre colaboradores.
                </p>
              </div>
            </section>

            <section className="rounded-[24px] border border-white/[0.07] bg-[#070c1b] p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-400/[0.05] text-violet-300">
                  <Sparkles size={18} />
                </div>

                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.12em] text-violet-300">
                    Classificação
                  </p>

                  <h3 className="mt-0.5 text-lg font-black text-white">
                    Faixas de desempenho
                  </h3>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Faixa label="Excelente" range="9,0 a 10" tone="green" />
                <Faixa label="Muito bom" range="8,0 a 8,9" tone="cyan" />
                <Faixa label="Bom" range="7,0 a 7,9" tone="blue" />
                <Faixa label="Precisa melhorar" range="6,0 a 6,9" tone="orange" />
                <Faixa label="Necessita acompanhamento" range="Abaixo de 6,0" tone="red" />
              </div>
            </section>
          </div>
        </section>

        <section className="rounded-[24px] border border-white/[0.07] bg-[#070c1b] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.12em] text-cyan-300">
                Equipe avaliada
              </p>

              <h3 className="mt-1 text-xl font-black text-white">
                Colaboradores da manutenção
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Abra a ficha individual para registrar ou revisar a avaliação da competência selecionada.
              </p>
            </div>

            <span className="w-fit rounded-full border border-white/[0.07] bg-[#030817] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
              {colaboradores.length} pessoas
            </span>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {colaboradores.map(
              (colaborador) => {
                const iniciais =
                  colaborador.nome
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map(
                      (nome) =>
                        nome[0]?.toUpperCase()
                    )
                    .join("");

                const avaliacao =
                  avaliacoesPorColaborador.get(
                    colaborador.id
                  );

                const classificacao =
                  avaliacao
                    ? classificarNotaKpi(
                        Number(
                          avaliacao.notaFinal
                        )
                      )
                    : null;

                return (
                  <Link
                    key={colaborador.id}
                    href={`/admin/dashboard-colaboradores/kpi-gerencial/${colaborador.id}?competencia=${competencia}`}
                    className="group rounded-2xl border border-white/[0.06] bg-[#030817] p-4 transition hover:-translate-y-0.5 hover:border-cyan-400/20 hover:bg-cyan-400/[0.025]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] text-xs font-black text-cyan-200">
                        {iniciais || "US"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-sm font-black text-white">
                          {colaborador.nome}
                        </h4>

                        <p className="mt-1 truncate text-[11px] text-slate-500">
                          {colaborador.funcao?.nome ??
                            "Função não definida"}
                          <span className="mx-2 text-slate-700">
                            •
                          </span>
                          {colaborador.setor?.nome ??
                            "Setor não definido"}
                        </p>
                      </div>

                      {avaliacao && (
                        <div className="text-right">
                          <p className="text-xl font-black text-white">
                            {Number(
                              avaliacao.notaFinal
                            ).toFixed(2)}
                          </p>

                          <p className="mt-0.5 text-[9px] font-black uppercase tracking-[0.06em] text-cyan-300">
                            {classificacao?.label}
                          </p>
                        </div>
                      )}
                    </div>

                    <div
                      className={`mt-4 flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                        avaliacao
                          ? "border-emerald-400/10 bg-emerald-400/[0.03]"
                          : "border-amber-400/10 bg-amber-400/[0.03]"
                      }`}
                    >
                      <span
                        className={`text-[10px] font-black uppercase tracking-[0.07em] ${
                          avaliacao
                            ? "text-emerald-300"
                            : "text-amber-300"
                        }`}
                      >
                        {avaliacao
                          ? "Avaliação concluída"
                          : "Avaliação pendente"}
                      </span>

                      {avaliacao ? (
                        <CheckCircle2
                          size={15}
                          className="text-emerald-300/70"
                        />
                      ) : (
                        <Lightbulb
                          size={15}
                          className="text-amber-300/60"
                        />
                      )}
                    </div>
                  </Link>
                );
              }
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function PilarCard({
  title,
  weight,
  description,
  icon,
  tone,
}: {
  title: string;
  weight: string;
  description: string;
  icon: React.ReactNode;
  tone:
    | "cyan"
    | "violet"
    | "green";
}) {
  const styles = {
    cyan:
      "border-cyan-400/15 bg-cyan-400/[0.035] text-cyan-300",
    violet:
      "border-violet-400/15 bg-violet-400/[0.035] text-violet-300",
    green:
      "border-emerald-400/15 bg-emerald-400/[0.035] text-emerald-300",
  };

  return (
    <article className={`rounded-[20px] border p-4 ${styles[tone]}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.09em] text-slate-500">
            Pilar
          </p>

          <h3 className="mt-1 text-xl font-black text-white">
            {title}
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.06] bg-black/10">
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-black text-white">
        {weight}
      </p>

      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600">
        peso na nota final
      </p>
    </article>
  );
}

function MiniKpi({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#030817] p-3.5">
      <p className="text-[9px] font-black uppercase tracking-[0.08em] text-slate-600">
        {label}
      </p>

      <p className="mt-1 text-2xl font-black text-white">
        {value}
      </p>
    </div>
  );
}

function Faixa({
  label,
  range,
  tone,
}: {
  label: string;
  range: string;
  tone:
    | "green"
    | "cyan"
    | "blue"
    | "orange"
    | "red";
}) {
  const tones = {
    green: "text-emerald-300",
    cyan: "text-cyan-300",
    blue: "text-blue-300",
    orange: "text-orange-300",
    red: "text-red-300",
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.055] bg-[#030817] px-3 py-2.5">
      <span className={`text-xs font-black ${tones[tone]}`}>
        {label}
      </span>

      <span className="text-[10px] font-bold text-slate-600">
        {range}
      </span>
    </div>
  );
}

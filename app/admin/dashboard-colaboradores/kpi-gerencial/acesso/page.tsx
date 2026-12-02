import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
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
  authOptions,
} from "@/src/lib/auth";
import {
  prisma,
} from "@/src/lib/prisma";
import {
  KPI_PESSOAS_COOKIE,
  validarTokenKpiPessoas,
} from "@/src/lib/kpiPessoasAccess";

export const dynamic =
  "force-dynamic";

type PageProps = {
  searchParams?: Promise<{
    erro?: string;
  }>;
};

export default async function AcessoKpiGerencialPage({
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
    validarTokenKpiPessoas(
      token,
      usuario.id
    )
  ) {
    redirect(
      "/admin/dashboard-colaboradores/kpi-gerencial"
    );
  }

  const params =
    await searchParams;

  const erro =
    params?.erro ?? "";

  const mensagemErro =
    erro === "senha"
      ? "Senha gerencial incorreta."
      : erro === "config"
        ? "A senha gerencial ainda não foi configurada no ambiente."
        : "";

  return (
    <main className="min-h-screen bg-[#020617] px-4 py-8 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[1180px] items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[30px] border border-white/[0.08] bg-[#070c1b] shadow-[0_30px_100px_rgba(0,0,0,.4)] lg:grid-cols-[1.05fr_.95fr]">
          <section className="relative hidden min-h-[610px] overflow-hidden border-r border-white/[0.06] p-10 lg:block">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,.13),transparent_35%),radial-gradient(circle_at_80%_80%,rgba(59,130,246,.08),transparent_35%)]" />

            <div className="relative flex h-full flex-col justify-between">
              <div>
                <div className="flex h-14 w-[88px] items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.03]">
                  <Image
                    src="/logo.sequoia.png"
                    alt="Sequoia"
                    width={72}
                    height={42}
                    priority
                    className="h-auto max-h-11 w-auto"
                  />
                </div>

                <p className="mt-10 text-[11px] font-black uppercase tracking-[0.18em] text-cyan-300">
                  Área gerencial protegida
                </p>

                <h1 className="mt-3 max-w-xl text-4xl font-black tracking-[-0.045em] text-white">
                  KPI Gerencial de Pessoas
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">
                  Avaliação de desempenho da equipe com foco em resultado, comportamento e evolução profissional.
                </p>
              </div>

              <div className="grid gap-3">
                <Info
                  title="Resultado"
                  text="Produtividade e qualidade das entregas."
                />

                <Info
                  title="Comportamento"
                  text="Comprometimento, segurança, equipe e organização."
                />

                <Info
                  title="Evolução"
                  text="Conhecimento técnico, iniciativa e desenvolvimento."
                />
              </div>
            </div>
          </section>

          <section className="p-6 sm:p-9 lg:p-10">
            <Link
              href="/admin/dashboard-colaboradores"
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 transition hover:text-cyan-300"
            >
              <ArrowLeft size={15} />
              Voltar ao dashboard
            </Link>

            <div className="mt-10">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.06] text-cyan-300">
                <LockKeyhole
                  size={22}
                />
              </div>

              <h2 className="mt-5 text-2xl font-black tracking-[-0.03em] text-white">
                Acesso restrito
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Informe a senha gerencial para acessar avaliações individuais e indicadores de pessoas.
              </p>
            </div>

            {mensagemErro && (
              <div className="mt-5 rounded-xl border border-red-400/15 bg-red-400/[0.05] px-4 py-3 text-sm font-semibold text-red-300">
                {mensagemErro}
              </div>
            )}

            <form
              action="/api/admin/kpi-pessoas/acesso"
              method="POST"
              className="mt-6"
            >
              <label className="block">
                <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.1em] text-slate-500">
                  Senha gerencial
                </span>

                <div className="relative">
                  <KeyRound
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                  />

                  <input
                    type="password"
                    name="senha"
                    required
                    autoComplete="current-password"
                    placeholder="Digite a senha de acesso"
                    className="h-12 w-full rounded-xl border border-white/[0.08] bg-[#030817] pl-11 pr-4 text-sm font-semibold text-white outline-none transition placeholder:text-slate-700 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/5"
                  />
                </div>
              </label>

              <button
                type="submit"
                className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 text-sm font-black text-slate-950 transition hover:bg-cyan-300"
              >
                <ShieldCheck
                  size={17}
                />
                Entrar no KPI Gerencial
              </button>
            </form>

            <div className="mt-6 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
              <p className="text-[11px] leading-5 text-slate-600">
                O acesso é adicional ao login normal do sistema e expira automaticamente após 30 minutos.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function Info({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-black/10 p-4">
      <p className="text-sm font-black text-white">
        {title}
      </p>

      <p className="mt-1 text-xs leading-5 text-slate-500">
        {text}
      </p>
    </div>
  );
}

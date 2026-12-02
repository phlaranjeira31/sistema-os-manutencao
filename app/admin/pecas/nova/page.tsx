import Link from "next/link";

import {
  ArrowLeft,
  ChevronRight,
  PackagePlus,
} from "lucide-react";

import { prisma } from "@/src/lib/prisma";

import PecaForm from "./PecaForm";

const SETORES_PERMITIDOS = [
  "GARYTOS",
  "MILHO",
  "TRIGO",
  "TACO",
];

type NovaPecaPageProps = {
  searchParams: Promise<{
    setor?: string;
    maquina?: string;
  }>;
};

export default async function NovaPecaPage({
  searchParams,
}: NovaPecaPageProps) {
  const params = await searchParams;

  const [setores, pecas] = await Promise.all([
    prisma.setor.findMany({
      where: {
        ativo: true,
        nome: {
          in: SETORES_PERMITIDOS,
          mode: "insensitive",
        },
        maquinas: {
          some: {
            ativo: true,
          },
        },
      },
      orderBy: {
        nome: "asc",
      },
      select: {
        id: true,
        nome: true,
        empresaId: true,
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
          },
        },
      },
    }),

    prisma.peca.findMany({
      where: {
        ativo: true,
      },
      orderBy: [
        {
          nome: "asc",
        },
        {
          codigo: "asc",
        },
      ],
      select: {
        id: true,
        codigo: true,
        nome: true,
        fabricante: true,
        partNumber: true,
        empresaId: true,
        estoque: {
          select: {
            quantidadeAtual: true,
            estoqueMinimo: true,
          },
        },
      },
    }),
  ]);

  return (
    <main className="min-h-screen bg-[#050816] text-white">
      <header className="border-b border-white/[0.06] bg-[#070b15]/95">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/admin/pecas"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-400 transition hover:border-cyan-400/20 hover:bg-cyan-400/[0.05] hover:text-cyan-300"
            >
              <ArrowLeft size={19} />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                <span>Peças & Componentes</span>
                <ChevronRight size={12} />
                <span className="text-cyan-300">
                  Cadastro
                </span>
              </div>

              <p className="mt-1 truncate text-[13px] font-medium text-slate-400">
                Cadastro e aplicação de componentes
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 lg:px-8">
        <section className="mb-6 border-b border-white/[0.07] pb-6">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.17em] text-cyan-300">
            <PackagePlus size={15} />
            Catálogo técnico
          </div>

          <h1 className="mt-3 text-[34px] font-black tracking-[-0.035em] text-white sm:text-[40px]">
            Cadastrar peça
          </h1>

          <p className="mt-2 max-w-2xl text-[14px] font-medium leading-6 text-slate-400">
            Cadastre um novo componente ou vincule uma peça já existente a outra máquina.
          </p>
        </section>

        <PecaForm
          setores={setores}
          pecas={pecas}
          setorInicialId={params.setor}
          maquinaInicialId={params.maquina}
        />
      </div>
    </main>
  );
}

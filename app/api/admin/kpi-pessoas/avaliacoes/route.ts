import {
  randomUUID,
} from "crypto";
import {
  NextRequest,
  NextResponse,
} from "next/server";
import {
  getServerSession,
} from "next-auth";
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
  KPI_PESSOAS_CRITERIOS,
  calcularNotasKpiPessoas,
  normalizarCompetenciaKpi,
} from "@/src/lib/kpiPessoas";

type ItemRecebido = {
  criterio?: string;
  nota?: number;
  observacao?: string;
};

type Body = {
  colaboradorId?: string;
  competencia?: string;
  observacaoGeral?: string;
  itens?: ItemRecebido[];
};

export async function POST(
  request: NextRequest
) {
  const session =
    await getServerSession(
      authOptions
    );

  if (!session) {
    return NextResponse.json(
      {
        error:
          "Sessão não encontrada.",
      },
      {
        status: 401,
      }
    );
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
    return NextResponse.json(
      {
        error:
          "Usuário inválido.",
      },
      {
        status: 401,
      }
    );
  }

  const avaliador =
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
    !avaliador?.ativo ||
    avaliador.perfil !==
      "ADMIN"
  ) {
    return NextResponse.json(
      {
        error:
          "Acesso não autorizado.",
      },
      {
        status: 403,
      }
    );
  }

  const token =
    request.cookies.get(
      KPI_PESSOAS_COOKIE
    )?.value;

  if (
    !validarTokenKpiPessoas(
      token,
      avaliador.id
    )
  ) {
    return NextResponse.json(
      {
        error:
          "O acesso gerencial expirou. Informe a senha novamente.",
      },
      {
        status: 403,
      }
    );
  }

  const body =
    (await request.json()) as Body;

  const colaboradorId =
    String(
      body.colaboradorId ??
        ""
    ).trim();

  const competencia =
    normalizarCompetenciaKpi(
      body.competencia
    );

  if (!colaboradorId) {
    return NextResponse.json(
      {
        error:
          "Colaborador não informado.",
      },
      {
        status: 400,
      }
    );
  }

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
      },
    });

  if (!colaborador) {
    return NextResponse.json(
      {
        error:
          "Colaborador não encontrado.",
      },
      {
        status: 404,
      }
    );
  }

  const itensRecebidos =
    Array.isArray(
      body.itens
    )
      ? body.itens
      : [];

  const mapaRecebido =
    new Map(
      itensRecebidos.map(
        (item) => [
          String(
            item.criterio ??
              ""
          ),
          item,
        ]
      )
    );

  if (
    mapaRecebido.size !==
    KPI_PESSOAS_CRITERIOS.length
  ) {
    return NextResponse.json(
      {
        error:
          "Todos os critérios precisam ser avaliados.",
      },
      {
        status: 400,
      }
    );
  }

  const itensValidados =
    KPI_PESSOAS_CRITERIOS.map(
      (criterio) => {
        const recebido =
          mapaRecebido.get(
            criterio.criterio
          );

        const nota =
          Number(
            recebido?.nota
          );

        if (
          !Number.isFinite(
            nota
          ) ||
          nota < 0 ||
          nota > 10
        ) {
          throw new Error(
            `Nota inválida em ${criterio.nome}.`
          );
        }

        return {
          criterio:
            criterio.criterio,
          pilar:
            criterio.pilar,
          nota:
            Math.round(
              nota * 10
            ) / 10,
          peso:
            criterio.peso,
          observacao:
            String(
              recebido?.observacao ??
                ""
            )
              .trim()
              .slice(
                0,
                3000
              ),
        };
      }
    );

  const notas =
    calcularNotasKpiPessoas(
      itensValidados
    );

  const observacaoGeral =
    String(
      body.observacaoGeral ??
        ""
    )
      .trim()
      .slice(0, 5000);

  try {
    const avaliacaoId =
      await prisma.$transaction(
        async (tx) => {
          const existentes =
            await tx.$queryRaw<
              Array<{
                id: string;
              }>
            >(
              Prisma.sql`
                SELECT "id"
                FROM "AvaliacaoDesempenho"
                WHERE "colaboradorId" = ${colaboradorId}
                  AND "competencia" = ${competencia}
                LIMIT 1
              `
            );

          const existente =
            existentes[0];

          const id =
            existente?.id ??
            randomUUID();

          if (existente) {
            await tx.$executeRaw(
              Prisma.sql`
                UPDATE "AvaliacaoDesempenho"
                SET
                  "avaliadorId" = ${avaliador.id},
                  "notaResultado" = ${notas.notaResultado},
                  "notaComportamento" = ${notas.notaComportamento},
                  "notaEvolucao" = ${notas.notaEvolucao},
                  "notaFinal" = ${notas.notaFinal},
                  "observacaoGeral" = ${observacaoGeral || null},
                  "updatedAt" = CURRENT_TIMESTAMP
                WHERE "id" = ${id}
              `
            );

            await tx.$executeRaw(
              Prisma.sql`
                DELETE FROM "ItemAvaliacaoDesempenho"
                WHERE "avaliacaoId" = ${id}
              `
            );
          } else {
            await tx.$executeRaw(
              Prisma.sql`
                INSERT INTO "AvaliacaoDesempenho" (
                  "id",
                  "colaboradorId",
                  "avaliadorId",
                  "competencia",
                  "notaResultado",
                  "notaComportamento",
                  "notaEvolucao",
                  "notaFinal",
                  "observacaoGeral",
                  "createdAt",
                  "updatedAt"
                )
                VALUES (
                  ${id},
                  ${colaboradorId},
                  ${avaliador.id},
                  ${competencia},
                  ${notas.notaResultado},
                  ${notas.notaComportamento},
                  ${notas.notaEvolucao},
                  ${notas.notaFinal},
                  ${observacaoGeral || null},
                  CURRENT_TIMESTAMP,
                  CURRENT_TIMESTAMP
                )
              `
            );
          }

          for (
            const item of
            itensValidados
          ) {
            await tx.$executeRaw(
              Prisma.sql`
                INSERT INTO "ItemAvaliacaoDesempenho" (
                  "id",
                  "avaliacaoId",
                  "criterio",
                  "pilar",
                  "nota",
                  "peso",
                  "observacao",
                  "createdAt",
                  "updatedAt"
                )
                VALUES (
                  ${randomUUID()},
                  ${id},
                  ${item.criterio},
                  ${item.pilar},
                  ${item.nota},
                  ${item.peso},
                  ${item.observacao || null},
                  CURRENT_TIMESTAMP,
                  CURRENT_TIMESTAMP
                )
              `
            );
          }

          return id;
        }
      );

    return NextResponse.json({
      ok: true,
      avaliacaoId,
      notas,
    });
  } catch (error) {
    console.error(
      "Erro ao salvar KPI de pessoas:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar a avaliação.",
      },
      {
        status: 500,
      }
    );
  }
}

import {
  NextRequest,
  NextResponse,
} from "next/server";
import {
  getServerSession,
} from "next-auth";

import {
  authOptions,
} from "@/src/lib/auth";
import {
  prisma,
} from "@/src/lib/prisma";
import {
  criarTokenKpiPessoas,
  KPI_PESSOAS_COOKIE,
  KPI_PESSOAS_INACTIVITY_SECONDS,
  validarTokenKpiPessoas,
} from "@/src/lib/kpiPessoasAccess";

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
        ok: false,
        expired: true,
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
        ok: false,
        expired: true,
      },
      {
        status: 401,
      }
    );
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
    return NextResponse.json(
      {
        ok: false,
        expired: true,
      },
      {
        status: 403,
      }
    );
  }

  const tokenAtual =
    request.cookies.get(
      KPI_PESSOAS_COOKIE
    )?.value;

  if (
    !validarTokenKpiPessoas(
      tokenAtual,
      usuario.id
    )
  ) {
    return NextResponse.json(
      {
        ok: false,
        expired: true,
      },
      {
        status: 403,
      }
    );
  }

  const response =
    NextResponse.json({
      ok: true,
      renewed: true,
    });

  /*
   * Renova o mesmo cookie global para que as APIs do KPI
   * continuem recebendo o token durante a sessão ativa.
   */
  response.cookies.set({
    name:
      KPI_PESSOAS_COOKIE,
    value:
      criarTokenKpiPessoas(
        usuario.id
      ),
    httpOnly: true,
    secure:
      process.env.NODE_ENV ===
      "production",
    sameSite: "lax",
    path: "/",
    maxAge:
      KPI_PESSOAS_INACTIVITY_SECONDS,
  });

  return response;
}

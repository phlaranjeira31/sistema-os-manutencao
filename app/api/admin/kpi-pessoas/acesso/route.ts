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
  KPI_PESSOAS_SESSION_SECONDS,
  verificarSenhaKpiPessoas,
} from "@/src/lib/kpiPessoasAccess";

export async function POST(
  request: NextRequest
) {
  const session =
    await getServerSession(
      authOptions
    );

  if (!session) {
    return NextResponse.redirect(
      new URL(
        "/login",
        request.url
      ),
      303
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
    return NextResponse.redirect(
      new URL(
        "/login",
        request.url
      ),
      303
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
    return NextResponse.redirect(
      new URL(
        "/admin/dashboard-colaboradores",
        request.url
      ),
      303
    );
  }

  const formData =
    await request.formData();

  const senha =
    String(
      formData.get("senha") ??
        ""
    );

  const validacao =
    await verificarSenhaKpiPessoas(
      senha
    );

  if (
    validacao.configuracaoAusente
  ) {
    return NextResponse.redirect(
      new URL(
        "/admin/dashboard-colaboradores/kpi-gerencial/acesso?erro=config",
        request.url
      ),
      303
    );
  }

  if (!validacao.ok) {
    return NextResponse.redirect(
      new URL(
        "/admin/dashboard-colaboradores/kpi-gerencial/acesso?erro=senha",
        request.url
      ),
      303
    );
  }

  const response =
    NextResponse.redirect(
      new URL(
        "/admin/dashboard-colaboradores/kpi-gerencial",
        request.url
      ),
      303
    );

 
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
      KPI_PESSOAS_SESSION_SECONDS,
  });

  /*
   * Remove eventual cookie legado que ainda esteja salvo
   * com o path antigo.
   */
  response.cookies.set({
    name:
      KPI_PESSOAS_COOKIE,
    value: "",
    httpOnly: true,
    secure:
      process.env.NODE_ENV ===
      "production",
    sameSite: "lax",
    path:
      "/admin/dashboard-colaboradores/kpi-gerencial",
    maxAge: 0,
  });

  return response;
}

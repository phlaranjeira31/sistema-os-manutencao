import {
  createHmac,
  timingSafeEqual,
} from "crypto";
import bcrypt from "bcryptjs";

export const KPI_PESSOAS_COOKIE =
  "kpi_pessoas_access";

function obterMinutosInatividade() {
  const configurado =
    Number(
      process.env
        .KPI_PESSOAS_INACTIVITY_MINUTES ??
        "30"
    );

  if (
    !Number.isFinite(
      configurado
    ) ||
    configurado < 5
  ) {
    return 30;
  }

  return Math.floor(
    configurado
  );
}

/*
 * Sessão deslizante:
 * o prazo representa INATIVIDADE, não tempo total de acesso.
 *
 * Enquanto houver atividade no módulo KPI, o token/cookie é renovado.
 * Se não houver atividade por esse período, o acesso expira.
 */
export const KPI_PESSOAS_INACTIVITY_SECONDS =
  obterMinutosInatividade() *
  60;

/*
 * Mantido como alias para compatibilidade com a rota
 * de acesso já existente.
 */
export const KPI_PESSOAS_SESSION_SECONDS =
  KPI_PESSOAS_INACTIVITY_SECONDS;

type AccessPayload = {
  userId: string;
  exp: number;
  v: 1;
};

function getSessionSecret() {
  const secret =
    process.env
      .KPI_PESSOAS_SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET;

  if (!secret) {
    throw new Error(
      "KPI_PESSOAS_SESSION_SECRET ou NEXTAUTH_SECRET não configurado."
    );
  }

  return secret;
}

function assinatura(
  payload: string
) {
  return createHmac(
    "sha256",
    getSessionSecret()
  )
    .update(payload)
    .digest("base64url");
}

function compararSeguro(
  a: string,
  b: string
) {
  const bufferA =
    Buffer.from(a);

  const bufferB =
    Buffer.from(b);

  if (
    bufferA.length !==
    bufferB.length
  ) {
    return false;
  }

  return timingSafeEqual(
    bufferA,
    bufferB
  );
}

export async function verificarSenhaKpiPessoas(
  senhaInformada: string
) {
  const hashConfigurado =
    process.env
      .KPI_PESSOAS_PASSWORD_HASH;

  if (!hashConfigurado) {
    return {
      ok: false,
      configuracaoAusente:
        true,
    };
  }

  try {
    const ok =
      await bcrypt.compare(
        senhaInformada,
        hashConfigurado
      );

    return {
      ok,
      configuracaoAusente:
        false,
    };
  } catch {
    return {
      ok: false,
      configuracaoAusente:
        false,
    };
  }
}

export function criarTokenKpiPessoas(
  userId: string
) {
  const payload: AccessPayload = {
    userId,
    exp:
      Math.floor(
        Date.now() / 1000
      ) +
      KPI_PESSOAS_INACTIVITY_SECONDS,
    v: 1,
  };

  const encoded =
    Buffer.from(
      JSON.stringify(payload)
    ).toString("base64url");

  return `${encoded}.${assinatura(
    encoded
  )}`;
}

export function validarTokenKpiPessoas(
  token:
    | string
    | undefined,
  userIdEsperado:
    | string
    | null
    | undefined
) {
  if (
    !token ||
    !userIdEsperado
  ) {
    return false;
  }

  const [
    payloadEncoded,
    assinaturaRecebida,
  ] = token.split(".");

  if (
    !payloadEncoded ||
    !assinaturaRecebida
  ) {
    return false;
  }

  const assinaturaEsperada =
    assinatura(
      payloadEncoded
    );

  if (
    !compararSeguro(
      assinaturaRecebida,
      assinaturaEsperada
    )
  ) {
    return false;
  }

  try {
    const payload =
      JSON.parse(
        Buffer.from(
          payloadEncoded,
          "base64url"
        ).toString("utf8")
      ) as AccessPayload;

    if (
      payload.v !== 1 ||
      payload.userId !==
        userIdEsperado ||
      payload.exp <=
        Math.floor(
          Date.now() /
            1000
        )
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

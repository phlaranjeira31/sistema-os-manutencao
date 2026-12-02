"use server";

import {
  CriticidadePeca,
  OrigemMovimentacaoPeca,
  Prisma,
  TipoMovimentacaoPeca,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "@/src/lib/prisma";

export type EstadoCadastroPeca = {
  erro: string | null;
};

const SETORES_PERMITIDOS = [
  "GARYTOS",
  "MILHO",
  "TRIGO",
  "TACO",
];

function texto(formData: FormData, campo: string) {
  const valor = formData.get(campo);

  if (typeof valor !== "string") {
    return "";
  }

  return valor.trim();
}

function inteiro(
  formData: FormData,
  campo: string,
  padrao = 0
) {
  const valor = texto(formData, campo);

  if (!valor) {
    return padrao;
  }

  const numero = Number.parseInt(valor, 10);

  return Number.isFinite(numero) ? numero : padrao;
}

export async function cadastrarPecaAction(
  _estadoAnterior: EstadoCadastroPeca,
  formData: FormData
): Promise<EstadoCadastroPeca> {
  const modo = texto(formData, "modo");
  const maquinaId = texto(formData, "maquinaId");

  if (!maquinaId) {
    return {
      erro: "Selecione a máquina onde a peça será aplicada.",
    };
  }

  const maquina = await prisma.maquina.findFirst({
    where: {
      id: maquinaId,
      ativo: true,
      setor: {
        nome: {
          in: SETORES_PERMITIDOS,
          mode: "insensitive",
        },
      },
    },
    select: {
      id: true,
      setorId: true,
      setor: {
        select: {
          nome: true,
          empresaId: true,
        },
      },
    },
  });

  if (!maquina) {
    return {
      erro: "A máquina selecionada não foi encontrada.",
    };
  }

  const quantidadeInstalada = Math.max(
    1,
    inteiro(formData, "quantidadeInstalada", 1)
  );

  const localAplicacao =
    texto(formData, "localAplicacao") || null;

  const observacoes =
    texto(formData, "observacoes") || null;

  const criticidadeInformada = texto(
    formData,
    "criticidade"
  );

  const criticidade = Object.values(
    CriticidadePeca
  ).includes(
    criticidadeInformada as CriticidadePeca
  )
    ? (criticidadeInformada as CriticidadePeca)
    : CriticidadePeca.MEDIA;

  try {
    await prisma.$transaction(async (tx) => {
      let pecaId = "";

      if (modo === "existente") {
        const pecaExistenteId = texto(
          formData,
          "pecaExistenteId"
        );

        if (!pecaExistenteId) {
          throw new Error(
            "Selecione uma peça já cadastrada."
          );
        }

        const pecaExistente =
          await tx.peca.findFirst({
            where: {
              id: pecaExistenteId,
              ativo: true,
              OR: [
                {
                  empresaId:
                    maquina.setor.empresaId,
                },
                {
                  empresaId: null,
                },
              ],
            },
            select: {
              id: true,
            },
          });

        if (!pecaExistente) {
          throw new Error(
            "A peça selecionada não pertence ao catálogo disponível para esta máquina."
          );
        }

        pecaId = pecaExistente.id;
      } else {
        const codigo = texto(
          formData,
          "codigo"
        ).toUpperCase();

        const nome = texto(formData, "nome");

        if (!codigo) {
          throw new Error(
            "Informe um código para a peça."
          );
        }

        if (!nome) {
          throw new Error(
            "Informe o nome da peça."
          );
        }

        const existente =
          await tx.peca.findFirst({
            where: {
              codigo,
              empresaId:
                maquina.setor.empresaId,
            },
            select: {
              id: true,
            },
          });

        if (existente) {
          throw new Error(
            "Já existe uma peça com esse código. Use a opção “Peça já cadastrada” para vinculá-la à máquina."
          );
        }

        const quantidadeEstoque = Math.max(
          0,
          inteiro(
            formData,
            "quantidadeEstoque",
            0
          )
        );

        const estoqueMinimo = Math.max(
          0,
          inteiro(
            formData,
            "estoqueMinimo",
            0
          )
        );

        const estoqueMaximoTexto = texto(
          formData,
          "estoqueMaximo"
        );

        const estoqueMaximo =
          estoqueMaximoTexto === ""
            ? null
            : Math.max(
                0,
                inteiro(
                  formData,
                  "estoqueMaximo",
                  0
                )
              );

        const novaPeca = await tx.peca.create({
          data: {
            codigo,
            nome,
            descricao:
              texto(
                formData,
                "descricao"
              ) || null,
            fabricante:
              texto(
                formData,
                "fabricante"
              ) || null,
            modelo:
              texto(formData, "modelo") ||
              null,
            partNumber:
              texto(
                formData,
                "partNumber"
              ) || null,
            categoria:
              texto(
                formData,
                "categoria"
              ) || null,
            unidade:
              texto(formData, "unidade") ||
              "UN",
            empresaId:
              maquina.setor.empresaId,
          },
        });

        pecaId = novaPeca.id;

        await tx.estoquePeca.create({
          data: {
            pecaId: novaPeca.id,
            quantidadeAtual:
              quantidadeEstoque,
            estoqueMinimo,
            estoqueMaximo,
            localizacao:
              texto(
                formData,
                "localizacaoEstoque"
              ) || null,
            observacoes:
              texto(
                formData,
                "observacoesEstoque"
              ) || null,
          },
        });

        if (quantidadeEstoque > 0) {
          await tx.movimentacaoPeca.create({
            data: {
              pecaId: novaPeca.id,
              tipo: TipoMovimentacaoPeca.ENTRADA,
              origem:
                OrigemMovimentacaoPeca.INVENTARIO,
              quantidade: quantidadeEstoque,
              saldoAnterior: 0,
              saldoPosterior:
                quantidadeEstoque,
              motivo: "Saldo inicial de cadastro",
              observacoes:
                "Estoque inicial informado no cadastro da peça.",
            },
          });
        }
      }

      const vinculoExistente =
        await tx.maquinaPeca.findUnique({
          where: {
            maquinaId_pecaId: {
              maquinaId: maquina.id,
              pecaId,
            },
          },
          select: {
            id: true,
          },
        });

      if (vinculoExistente) {
        throw new Error(
          "Esta peça já está vinculada à máquina selecionada."
        );
      }

      await tx.maquinaPeca.create({
        data: {
          maquinaId: maquina.id,
          pecaId,
          quantidadeInstalada,
          criticidade,
          localAplicacao,
          observacoes,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        erro: "Já existe um cadastro com essas informações.",
      };
    }

    if (error instanceof Error) {
      return {
        erro: error.message,
      };
    }

    return {
      erro: "Não foi possível cadastrar a peça.",
    };
  }

  revalidatePath("/admin/pecas");

  redirect(
    `/admin/pecas?setor=${maquina.setorId}&maquina=${maquina.id}`
  );
}

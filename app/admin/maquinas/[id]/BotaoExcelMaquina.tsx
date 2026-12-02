"use client";

import {
  FileSpreadsheet,
} from "lucide-react";

type OrdemExcel = {
  numero: number;
  setor: string;
  maquina: string;
  descricao: string;
  status: string;
  prioridade: string;
  criadaEm: string;
  concluidaEm: string;
  responsavel: string;
  maquinaParada?: string;
  paradaDesde?: string;
  fimParada?: string;
  tempoParado?: string;
};

type ParadaExcel = {
  numero: number;
  descricao: string;
  inicio: string;
  fim: string;
  duracao: string;
  situacao: string;
};

type ResumoParadas = {
  registradas: number;
  emAberto: number;
  concluidasComDuracao: number;
  concluidasSemFimTecnico: number;
  totalMinutos: number;
  mediaMinutos: number;
  maiorMinutos: number;
  coberturaTecnica: number;
};

type Props = {
  maquina: string;
  setor: string;
  periodoInicio: string;
  periodoFim: string;
  total: number;
  naoIniciadas: number;
  emAndamento: number;
  concluidas: number;
  canceladas: number;
  taxaResolucao: number;
  tempoMedio: string;
  ordens: OrdemExcel[];
  resumoParadas?: ResumoParadas;
  paradas?: ParadaExcel[];
};

function formatarMinutos(
  minutos:
    | number
    | null
    | undefined
) {
  if (
    !minutos ||
    minutos <= 0
  ) {
    return "—";
  }

  if (minutos < 60) {
    return `${minutos}min`;
  }

  const horas =
    Math.floor(
      minutos / 60
    );

  const restante =
    minutos % 60;

  if (horas < 24) {
    return restante
      ? `${horas}h ${restante}min`
      : `${horas}h`;
  }

  const dias =
    Math.floor(
      horas / 24
    );

  const horasRestantes =
    horas % 24;

  return horasRestantes
    ? `${dias}d ${horasRestantes}h`
    : `${dias}d`;
}

function periodoLabel(
  inicio: string,
  fim: string
) {
  if (!inicio && !fim) {
    return "Histórico completo";
  }

  if (inicio && fim) {
    return `${inicio} até ${fim}`;
  }

  if (inicio) {
    return `A partir de ${inicio}`;
  }

  return `Até ${fim}`;
}

export default function BotaoExcelMaquina({
  maquina,
  setor,
  periodoInicio,
  periodoFim,
  total,
  naoIniciadas,
  emAndamento,
  concluidas,
  canceladas,
  taxaResolucao,
  tempoMedio,
  ordens,
  resumoParadas,
  paradas = [],
}: Props) {
  async function exportar() {
    const ExcelJS =
      await import(
        "exceljs"
      );

    const workbook =
      new ExcelJS.Workbook();

    workbook.creator =
      "Sistema de OS - Sequoia";
    workbook.created =
      new Date();

    const navy =
      "FF071222";
    const cyan =
      "FF22D3EE";
    const green =
      "FF10B981";
    const red =
      "FFEF4444";
    const orange =
      "FFF97316";
    const violet =
      "FF8B5CF6";
    const slate =
      "FF64748B";
    const light =
      "FFF7F9FC";
    const border =
      "FFDDE4EC";

    const resumo =
      resumoParadas ?? {
        registradas: 0,
        emAberto: 0,
        concluidasComDuracao:
          0,
        concluidasSemFimTecnico:
          0,
        totalMinutos: 0,
        mediaMinutos: 0,
        maiorMinutos: 0,
        coberturaTecnica: 0,
      };

    // =====================================================
    // RESUMO
    // =====================================================
    const sheetResumo =
      workbook.addWorksheet(
        "Resumo",
        {
          views: [
            {
              showGridLines:
                false,
            },
          ],
        }
      );

    sheetResumo.columns =
      Array.from(
        {
          length: 8,
        },
        () => ({
          width: 18,
        })
      );

    sheetResumo.mergeCells(
      "A1:H2"
    );

    const titulo =
      sheetResumo.getCell(
        "A1"
      );

    titulo.value =
      `DASHBOARD DA MÁQUINA • ${maquina}`;
    titulo.font = {
      bold: true,
      size: 18,
      color: {
        argb:
          "FFFFFFFF",
      },
    };

    titulo.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: navy,
      },
    };

    titulo.alignment = {
      vertical: "middle",
      horizontal: "left",
    };

    sheetResumo.mergeCells(
      "A3:H3"
    );

    const sub =
      sheetResumo.getCell(
        "A3"
      );

    sub.value =
      `Setor: ${setor} • Período: ${periodoLabel(
        periodoInicio,
        periodoFim
      )}`;
    sub.font = {
      size: 10,
      color: {
        argb:
          "FF94A3B8",
      },
    };

    const metricas = [
      [
        "Total de OS",
        total,
        "Concluídas",
        concluidas,
        "Pendentes",
        naoIniciadas +
          emAndamento,
        "Canceladas",
        canceladas,
      ],
      [
        "Taxa de resolução",
        `${taxaResolucao}%`,
        "Tempo médio total",
        tempoMedio,
        "Não iniciadas",
        naoIniciadas,
        "Em andamento",
        emAndamento,
      ],
    ];

    metricas.forEach(
      (linha, index) => {
        const row =
          sheetResumo.getRow(
            5 + index * 2
          );

        row.values =
          linha;

        for (
          let col = 1;
          col <= 8;
          col += 2
        ) {
          const label =
            row.getCell(col);

          const value =
            row.getCell(
              col + 1
            );

          label.font = {
            bold: true,
            color: {
              argb: slate,
            },
          };

          value.font = {
            bold: true,
            size: 13,
            color: {
              argb: navy,
            },
          };

          label.fill =
            value.fill = {
              type: "pattern",
              pattern:
                "solid",
              fgColor: {
                argb: light,
              },
            };

          label.border =
            value.border = {
              top: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
              bottom: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
              left: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
              right: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
            };
        }
      }
    );

    sheetResumo.mergeCells(
      "A10:H10"
    );

    const paradaTitulo =
      sheetResumo.getCell(
        "A10"
      );

    paradaTitulo.value =
      "INDICADORES DE MÁQUINA PARADA";
    paradaTitulo.font = {
      bold: true,
      size: 12,
      color: {
        argb:
          "FFFFFFFF",
      },
    };

    paradaTitulo.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: red,
      },
    };

    paradaTitulo.alignment =
      {
        horizontal:
          "left",
      };

    const metricasParada = [
      [
        "Paradas registradas",
        resumo.registradas,
        "Paradas agora",
        resumo.emAberto,
        "Tempo total parado",
        formatarMinutos(
          resumo.totalMinutos
        ),
        "Média por parada",
        formatarMinutos(
          resumo.mediaMinutos
        ),
      ],
      [
        "Maior parada",
        formatarMinutos(
          resumo.maiorMinutos
        ),
        "Cobertura técnica",
        `${resumo.coberturaTecnica}%`,
        "Com duração válida",
        resumo.concluidasComDuracao,
        "Sem fim técnico",
        resumo.concluidasSemFimTecnico,
      ],
    ];

    metricasParada.forEach(
      (linha, index) => {
        const row =
          sheetResumo.getRow(
            12 + index * 2
          );

        row.values =
          linha;

        for (
          let col = 1;
          col <= 8;
          col += 2
        ) {
          const label =
            row.getCell(col);

          const value =
            row.getCell(
              col + 1
            );

          label.font = {
            bold: true,
            color: {
              argb:
                "FF7F1D1D",
            },
          };

          value.font = {
            bold: true,
            size: 13,
            color: {
              argb: navy,
            },
          };

          label.fill =
            value.fill = {
              type: "pattern",
              pattern:
                "solid",
              fgColor: {
                argb:
                  "FFFFF7F7",
              },
            };

          label.border =
            value.border = {
              top: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
              bottom: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
              left: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
              right: {
                style: "thin",
                color: {
                  argb: border,
                },
              },
            };
        }
      }
    );

    sheetResumo.mergeCells(
      "A17:H18"
    );

    const nota =
      sheetResumo.getCell(
        "A17"
      );

    nota.value =
      "Metodologia: o início da indisponibilidade vem do campo “Data e horário em que a máquina parou”. O fim de uma parada concluída usa exclusivamente a Data/Hora de término preenchida no relatório técnico. Paradas abertas são calculadas até o momento atual; não usamos updatedAt como término.";
    nota.alignment = {
      wrapText: true,
      vertical: "middle",
    };

    nota.font = {
      size: 9,
      color: {
        argb: slate,
      },
    };

    nota.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb:
          "FFF8FAFC",
      },
    };

    // =====================================================
    // ORDENS DE SERVIÇO
    // =====================================================
    const sheetOS =
      workbook.addWorksheet(
        "Ordens de Serviço",
        {
          views: [
            {
              state: "frozen",
              ySplit: 1,
              showGridLines:
                false,
            },
          ],
        }
      );

    const headersOS = [
      "OS",
      "Setor",
      "Máquina",
      "Descrição",
      "Status",
      "Prioridade",
      "Criada em",
      "Concluída em",
      "Máquina parada?",
      "Parada desde",
      "Fim da parada",
      "Tempo parado",
      "Responsável",
    ];

    sheetOS.addRow(
      headersOS
    );

    ordens.forEach(
      (os) => {
        sheetOS.addRow([
          os.numero,
          os.setor,
          os.maquina,
          os.descricao,
          os.status,
          os.prioridade,
          os.criadaEm,
          os.concluidaEm,
          os.maquinaParada ??
            "Não",
          os.paradaDesde ??
            "-",
          os.fimParada ??
            "-",
          os.tempoParado ??
            "-",
          os.responsavel,
        ]);
      }
    );

    sheetOS.columns = [
      {
        width: 10,
      },
      {
        width: 22,
      },
      {
        width: 26,
      },
      {
        width: 48,
      },
      {
        width: 18,
      },
      {
        width: 16,
      },
      {
        width: 20,
      },
      {
        width: 20,
      },
      {
        width: 18,
      },
      {
        width: 22,
      },
      {
        width: 22,
      },
      {
        width: 18,
      },
      {
        width: 32,
      },
    ];

    const headerOS =
      sheetOS.getRow(1);

    headerOS.height = 24;
    headerOS.font = {
      bold: true,
      color: {
        argb:
          "FFFFFFFF",
      },
    };

    headerOS.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: navy,
      },
    };

    headerOS.alignment = {
      vertical: "middle",
    };

    sheetOS.autoFilter = {
      from: {
        row: 1,
        column: 1,
      },
      to: {
        row: 1,
        column:
          headersOS.length,
      },
    };

    for (
      let rowIndex = 2;
      rowIndex <=
      sheetOS.rowCount;
      rowIndex++
    ) {
      const row =
        sheetOS.getRow(
          rowIndex
        );

      row.alignment = {
        vertical: "top",
        wrapText: true,
      };

      const paradaCell =
        row.getCell(9);

      if (
        String(
          paradaCell.value
        ).toLowerCase() ===
        "sim"
      ) {
        paradaCell.font = {
          bold: true,
          color: {
            argb: red,
          },
        };
      }
    }

    // =====================================================
    // HISTÓRICO DE PARADAS
    // =====================================================
    const sheetParadas =
      workbook.addWorksheet(
        "Histórico de Paradas",
        {
          views: [
            {
              state: "frozen",
              ySplit: 1,
              showGridLines:
                false,
            },
          ],
        }
      );

    const headersParadas = [
      "OS",
      "Início da parada",
      "Fim técnico",
      "Tempo parado",
      "Situação",
      "Descrição",
    ];

    sheetParadas.addRow(
      headersParadas
    );

    paradas.forEach(
      (item) => {
        sheetParadas.addRow([
          item.numero,
          item.inicio,
          item.fim,
          item.duracao,
          item.situacao,
          item.descricao,
        ]);
      }
    );

    sheetParadas.columns = [
      {
        width: 10,
      },
      {
        width: 24,
      },
      {
        width: 24,
      },
      {
        width: 18,
      },
      {
        width: 22,
      },
      {
        width: 60,
      },
    ];

    const headerParadas =
      sheetParadas.getRow(
        1
      );

    headerParadas.height =
      24;

    headerParadas.font = {
      bold: true,
      color: {
        argb:
          "FFFFFFFF",
      },
    };

    headerParadas.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: red,
      },
    };

    headerParadas.alignment =
      {
        vertical:
          "middle",
      };

    sheetParadas.autoFilter =
      {
        from: {
          row: 1,
          column: 1,
        },
        to: {
          row: 1,
          column:
            headersParadas.length,
        },
      };

    for (
      let rowIndex = 2;
      rowIndex <=
      sheetParadas.rowCount;
      rowIndex++
    ) {
      const row =
        sheetParadas.getRow(
          rowIndex
        );

      row.alignment = {
        vertical: "top",
        wrapText: true,
      };

      if (
        String(
          row.getCell(5)
            .value
        ).includes(
          "PARADA ATUAL"
        )
      ) {
        row.getCell(
          5
        ).font = {
          bold: true,
          color: {
            argb: red,
          },
        };
      }
    }

    // =====================================================
    // SALVAR
    // =====================================================
    const buffer =
      await workbook.xlsx.writeBuffer();

    const blob =
      new Blob(
        [buffer],
        {
          type:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }
      );

    const url =
      URL.createObjectURL(
        blob
      );

    const link =
      document.createElement(
        "a"
      );

    const nomeSeguro =
      maquina
        .toLowerCase()
        .normalize("NFD")
        .replace(
          /[\u0300-\u036f]/g,
          ""
        )
        .replace(
          /[^a-z0-9]+/g,
          "-"
        )
        .replace(
          /^-|-$/g,
          ""
        );

    link.href = url;
    link.download =
      `dashboard-maquina-${nomeSeguro || "ativo"}.xlsx`;

    document.body.appendChild(
      link
    );
    link.click();
    link.remove();

    URL.revokeObjectURL(
      url
    );
  }

  return (
    <button
      type="button"
      onClick={exportar}
      className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] px-5 text-sm font-black text-emerald-200 transition hover:bg-emerald-400 hover:text-slate-950 lg:w-auto"
    >
      <FileSpreadsheet
        size={17}
      />
      Exportar Excel
    </button>
  );
}

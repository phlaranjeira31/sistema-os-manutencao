"use client";

import {
  Download,
} from "lucide-react";
import {
  jsPDF,
} from "jspdf";
import autoTable from "jspdf-autotable";

type OrdemPdf = {
  numero: number;
  descricao: string;
  status: string;
  prioridade: string;
  criadaEm: string;
  concluidaEm: string;
  responsavel: string;
};

type ParadaPdf = {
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
  dataInicio: string;
  dataFim: string;
  total: number;
  naoIniciadas: number;
  emAndamento: number;
  concluidas: number;
  canceladas: number;
  taxaResolucao: number;
  tempoMedioHoras: number;
  ordens: OrdemPdf[];
  resumoParadas?: ResumoParadas;
  paradas?: ParadaPdf[];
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

function formatarTempoMedio(
  horas: number
) {
  if (
    !Number.isFinite(horas) ||
    horas <= 0
  ) {
    return "—";
  }

  const minutos =
    Math.round(
      horas * 60
    );

  return formatarMinutos(
    minutos
  );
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

async function carregarImagem(
  url: string
) {
  return new Promise<
    HTMLImageElement | null
  >((resolve) => {
    const img =
      new Image();

    img.onload =
      () => resolve(img);
    img.onerror =
      () => resolve(null);
    img.src = url;
  });
}

export default function BotaoPDFMaquina({
  maquina,
  setor,
  dataInicio,
  dataFim,
  total,
  naoIniciadas,
  emAndamento,
  concluidas,
  canceladas,
  taxaResolucao,
  tempoMedioHoras,
  ordens,
  resumoParadas,
  paradas = [],
}: Props) {
  async function gerarPDF() {
    const doc =
      new jsPDF({
        orientation:
          "landscape",
        unit: "mm",
        format: "a4",
      });

    const largura =
      doc.internal.pageSize.getWidth();

    const altura =
      doc.internal.pageSize.getHeight();

    const margem = 12;
    const larguraUtil =
      largura -
      margem * 2;

    const navy: [
      number,
      number,
      number
    ] = [7, 18, 34];

    const cyan: [
      number,
      number,
      number
    ] = [34, 211, 238];

    const green: [
      number,
      number,
      number
    ] = [16, 185, 129];

    const red: [
      number,
      number,
      number
    ] = [239, 68, 68];

    const orange: [
      number,
      number,
      number
    ] = [249, 115, 22];

    const violet: [
      number,
      number,
      number
    ] = [139, 92, 246];

    const slate: [
      number,
      number,
      number
    ] = [100, 116, 139];

    const light: [
      number,
      number,
      number
    ] = [247, 249, 252];

    const border: [
      number,
      number,
      number
    ] = [222, 228, 235];

    const logo =
      await carregarImagem(
        "/logo.sequoia.png"
      );

    const rodape = (
      pagina: number
    ) => {
      doc.setDrawColor(
        ...border
      );

      doc.line(
        margem,
        altura - 11,
        largura - margem,
        altura - 11
      );

      doc.setFont(
        "helvetica",
        "normal"
      );

      doc.setFontSize(7);
      doc.setTextColor(
        ...slate
      );

      doc.text(
        "Sistema de OS • Sequoia • Histórico técnico do ativo",
        margem,
        altura - 6
      );

      doc.text(
        `Página ${pagina}`,
        largura - margem,
        altura - 6,
        {
          align: "right",
        }
      );
    };

    const cabecalho = (
      titulo: string,
      subtitulo: string,
      pagina: number
    ) => {
      doc.setFillColor(
        ...navy
      );

      doc.roundedRect(
        margem,
        10,
        larguraUtil,
        28,
        4,
        4,
        "F"
      );

      if (logo) {
        doc.addImage(
          logo,
          "PNG",
          margem + 5,
          13,
          19,
          19
        );
      }

      doc.setFont(
        "helvetica",
        "bold"
      );

      doc.setFontSize(16);
      doc.setTextColor(
        255,
        255,
        255
      );

      doc.text(
        titulo,
        margem + 30,
        20
      );

      doc.setFont(
        "helvetica",
        "normal"
      );

      doc.setFontSize(8.5);
      doc.setTextColor(
        190,
        208,
        224
      );

      doc.text(
        subtitulo,
        margem + 30,
        27
      );

      doc.setFontSize(7);
      doc.text(
        `Setor: ${setor} • Período: ${periodoLabel(
          dataInicio,
          dataFim
        )}`,
        margem + 30,
        32
      );

      rodape(pagina);
    };

    const card = (
      x: number,
      y: number,
      w: number,
      label: string,
      value: string,
      helper: string,
      accent: [
        number,
        number,
        number
      ]
    ) => {
      doc.setFillColor(
        ...light
      );
      doc.setDrawColor(
        ...border
      );

      doc.roundedRect(
        x,
        y,
        w,
        23,
        3,
        3,
        "FD"
      );

      doc.setFont(
        "helvetica",
        "bold"
      );

      doc.setFontSize(6.4);
      doc.setTextColor(
        ...accent
      );

      doc.text(
        label.toUpperCase(),
        x + 4,
        y + 6
      );

      doc.setFontSize(14);
      doc.setTextColor(
        ...navy
      );

      doc.text(
        value,
        x + 4,
        y + 14
      );

      doc.setFont(
        "helvetica",
        "normal"
      );

      doc.setFontSize(6.2);
      doc.setTextColor(
        ...slate
      );

      const linhas =
        doc.splitTextToSize(
          helper,
          w - 8
        );

      doc.text(
        linhas.slice(0, 2),
        x + 4,
        y + 19
      );
    };

    // =====================================================
    // PÁGINA 1 — RESUMO EXECUTIVO DO ATIVO
    // =====================================================
    cabecalho(
      `Dashboard da máquina • ${maquina}`,
      "Resumo operacional e histórico de indisponibilidade",
      1
    );

    doc.setFont(
      "helvetica",
      "bold"
    );
    doc.setFontSize(10.5);
    doc.setTextColor(
      ...navy
    );

    doc.text(
      "Resumo das ordens de serviço",
      margem,
      47
    );

    const gap = 3;
    const cardW =
      (larguraUtil -
        gap * 5) /
      6;

    const cardsOS = [
      {
        label: "Total OS",
        value: String(total),
        helper:
          "Ordens no período",
        color: cyan,
      },
      {
        label:
          "Não iniciadas",
        value:
          String(
            naoIniciadas
          ),
        helper:
          "Aguardando início",
        color: orange,
      },
      {
        label:
          "Em andamento",
        value:
          String(
            emAndamento
          ),
        helper:
          "Em execução",
        color: orange,
      },
      {
        label: "Concluídas",
        value:
          String(
            concluidas
          ),
        helper:
          `${taxaResolucao}% de resolução`,
        color: green,
      },
      {
        label: "Canceladas",
        value:
          String(
            canceladas
          ),
        helper:
          "Fora da taxa",
        color: slate,
      },
      {
        label:
          "Tempo médio total",
        value:
          formatarTempoMedio(
            tempoMedioHoras
          ),
        helper:
          "Abertura → término técnico",
        color: violet,
      },
    ];

    cardsOS.forEach(
      (item, index) =>
        card(
          margem +
            index *
              (cardW +
                gap),
          52,
          cardW,
          item.label,
          item.value,
          item.helper,
          item.color
        )
    );

    doc.setFontSize(10.5);
    doc.setTextColor(
      ...navy
    );

    doc.text(
      "Indicadores de máquina parada",
      margem,
      84
    );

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

    const paradaCards = [
      {
        label:
          "Paradas registradas",
        value: String(
          resumo.registradas
        ),
        helper:
          "OS com data/hora de parada",
        color: red,
      },
      {
        label:
          "Paradas agora",
        value: String(
          resumo.emAberto
        ),
        helper:
          "Indisponibilidades abertas",
        color:
          resumo.emAberto > 0
            ? red
            : green,
      },
      {
        label:
          "Tempo total parado",
        value:
          formatarMinutos(
            resumo.totalMinutos
          ),
        helper:
          "Somente paradas concluídas com fim técnico",
        color: orange,
      },
      {
        label:
          "Média por parada",
        value:
          formatarMinutos(
            resumo.mediaMinutos
          ),
        helper:
          `${resumo.concluidasComDuracao} ocorrência(s) válidas`,
        color: cyan,
      },
      {
        label:
          "Maior parada",
        value:
          formatarMinutos(
            resumo.maiorMinutos
          ),
        helper:
          "Maior indisponibilidade concluída",
        color: violet,
      },
      {
        label:
          "Cobertura técnica",
        value:
          `${resumo.coberturaTecnica}%`,
        helper:
          `${resumo.concluidasSemFimTecnico} sem término técnico`,
        color: green,
      },
    ];

    paradaCards.forEach(
      (item, index) =>
        card(
          margem +
            index *
              (cardW +
                gap),
          89,
          cardW,
          item.label,
          item.value,
          item.helper,
          item.color
        )
    );

    doc.setFontSize(10.5);
    doc.setTextColor(
      ...navy
    );

    doc.text(
      "Histórico recente das paradas",
      margem,
      122
    );

    autoTable(doc, {
      startY: 127,
      margin: {
        left: margem,
        right: margem,
      },
      head: [
        [
          "OS",
          "Início",
          "Fim técnico",
          "Duração",
          "Situação",
          "Descrição",
        ],
      ],
      body:
        paradas
          .slice(0, 12)
          .map((item) => [
            `#${item.numero}`,
            item.inicio,
            item.fim,
            item.duracao,
            item.situacao,
            item.descricao,
          ]),
      theme: "grid",
      styles: {
        fontSize: 6.5,
        cellPadding: 2,
        textColor: [
          28,
          39,
          54,
        ],
        fillColor: light,
        lineColor: border,
        lineWidth: 0.1,
        valign: "middle",
      },
      headStyles: {
        fillColor: navy,
        textColor: [
          255,
          255,
          255,
        ],
        fontStyle: "bold",
      },
      columnStyles: {
        0: {
          cellWidth: 16,
        },
        1: {
          cellWidth: 31,
        },
        2: {
          cellWidth: 31,
        },
        3: {
          cellWidth: 24,
        },
        4: {
          cellWidth: 29,
        },
      },
      didParseCell(data) {
        if (
          data.section ===
            "body" &&
          data.column.index ===
            4 &&
          String(
            data.cell.raw
          ).includes(
            "PARADA ATUAL"
          )
        ) {
          data.cell.styles.textColor =
            red;
          data.cell.styles.fontStyle =
            "bold";
        }
      },
    });

    // =====================================================
    // PÁGINA 2 — ORDENS
    // =====================================================
    doc.addPage();

    cabecalho(
      `Ordens de serviço • ${maquina}`,
      "Detalhamento das OS no período selecionado",
      2
    );

    autoTable(doc, {
      startY: 46,
      margin: {
        left: margem,
        right: margem,
        bottom: 17,
      },
      head: [
        [
          "OS",
          "Descrição",
          "Status",
          "Prioridade",
          "Criada em",
          "Concluída em",
          "Responsável",
        ],
      ],
      body: ordens.map(
        (os) => [
          `#${os.numero}`,
          os.descricao,
          os.status,
          os.prioridade,
          os.criadaEm,
          os.concluidaEm,
          os.responsavel,
        ]
      ),
      theme: "grid",
      styles: {
        fontSize: 6.3,
        cellPadding: 1.8,
        textColor: [
          28,
          39,
          54,
        ],
        fillColor: light,
        lineColor: border,
        lineWidth: 0.1,
        valign: "top",
      },
      headStyles: {
        fillColor: navy,
        textColor: [
          255,
          255,
          255,
        ],
        fontStyle: "bold",
      },
      columnStyles: {
        0: {
          cellWidth: 15,
        },
        1: {
          cellWidth: 70,
        },
        2: {
          cellWidth: 25,
        },
        3: {
          cellWidth: 22,
        },
        4: {
          cellWidth: 27,
        },
        5: {
          cellWidth: 27,
        },
      },
    });

    // =====================================================
    // PÁGINA EXTRA — HISTÓRICO COMPLETO DE PARADAS
    // =====================================================
    if (paradas.length > 12) {
      doc.addPage();

      cabecalho(
        `Histórico completo de paradas • ${maquina}`,
        "Início registrado na OS e término extraído do relatório técnico",
        3
      );

      autoTable(doc, {
        startY: 46,
        margin: {
          left: margem,
          right: margem,
          bottom: 17,
        },
        head: [
          [
            "OS",
            "Início da parada",
            "Fim técnico",
            "Tempo parado",
            "Situação",
            "Descrição",
          ],
        ],
        body:
          paradas.map(
            (item) => [
              `#${item.numero}`,
              item.inicio,
              item.fim,
              item.duracao,
              item.situacao,
              item.descricao,
            ]
          ),
        theme: "grid",
        styles: {
          fontSize: 6.5,
          cellPadding: 2,
          textColor: [
            28,
            39,
            54,
          ],
          fillColor: light,
          lineColor: border,
          lineWidth: 0.1,
          valign: "top",
        },
        headStyles: {
          fillColor: red,
          textColor: [
            255,
            255,
            255,
          ],
          fontStyle: "bold",
        },
        columnStyles: {
          0: {
            cellWidth: 16,
          },
          1: {
            cellWidth: 32,
          },
          2: {
            cellWidth: 32,
          },
          3: {
            cellWidth: 26,
          },
          4: {
            cellWidth: 31,
          },
        },
      });
    }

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

    doc.save(
      `dashboard-maquina-${nomeSeguro || "ativo"}.pdf`
    );
  }

  return (
    <button
      type="button"
      onClick={gerarPDF}
      className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/25 bg-cyan-400/[0.08] px-5 text-sm font-black text-cyan-200 transition hover:bg-cyan-400 hover:text-slate-950 lg:w-auto"
    >
      <Download
        size={17}
      />
      Gerar PDF
    </button>
  );
}

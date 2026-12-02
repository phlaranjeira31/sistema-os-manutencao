"use client";

import {
  CheckCircle2,
  Save,
  Sparkles,
} from "lucide-react";
import {
  useMemo,
  useState,
} from "react";
import {
  useRouter,
} from "next/navigation";

import {
  KPI_PESSOAS_CRITERIOS,
  calcularNotasKpiPessoas,
  classificarNotaKpi,
} from "@/src/lib/kpiPessoas";

type ItemInicial = {
  criterio: string;
  nota: number;
  observacao:
    | string
    | null;
};

type Props = {
  colaboradorId: string;
  competencia: string;
  itensIniciais: ItemInicial[];
  observacaoGeralInicial:
    | string
    | null;
};

const PILARES = [
  {
    key: "RESULTADO",
    label: "Resultado",
    descricao:
      "O que a pessoa entrega.",
    tone:
      "border-cyan-400/15 bg-cyan-400/[0.025]",
  },
  {
    key: "COMPORTAMENTO",
    label: "Comportamento",
    descricao:
      "Como trabalha e se relaciona.",
    tone:
      "border-violet-400/15 bg-violet-400/[0.025]",
  },
  {
    key: "EVOLUCAO",
    label: "Evolução",
    descricao:
      "Quanto aprende e melhora.",
    tone:
      "border-emerald-400/15 bg-emerald-400/[0.025]",
  },
] as const;

export default function AvaliacaoPessoasForm({
  colaboradorId,
  competencia,
  itensIniciais,
  observacaoGeralInicial,
}: Props) {
  const router =
    useRouter();

  const mapaInicial =
    new Map(
      itensIniciais.map(
        (item) => [
          item.criterio,
          item,
        ]
      )
    );

  const [
    notas,
    setNotas,
  ] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      KPI_PESSOAS_CRITERIOS.map(
        (item) => [
          item.criterio,
          mapaInicial.has(
            item.criterio
          )
            ? String(
                mapaInicial.get(
                  item.criterio
                )!.nota
              )
            : "",
        ]
      )
    )
  );

  const [
    observacoes,
    setObservacoes,
  ] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      KPI_PESSOAS_CRITERIOS.map(
        (item) => [
          item.criterio,
          mapaInicial.get(
            item.criterio
          )?.observacao ??
            "",
        ]
      )
    )
  );

  const [
    observacaoGeral,
    setObservacaoGeral,
  ] = useState(
    observacaoGeralInicial ??
      ""
  );

  const [
    salvando,
    setSalvando,
  ] = useState(false);

  const [
    mensagem,
    setMensagem,
  ] = useState<{
    type:
      | "success"
      | "error";
    text: string;
  } | null>(null);

  const notasNumericas =
    useMemo(
      () =>
        KPI_PESSOAS_CRITERIOS.map(
          (criterio) => ({
            criterio:
              criterio.criterio,
            nota:
              Number(
                notas[
                  criterio
                    .criterio
                ]
              ),
          })
        ),
      [notas]
    );

  const todasPreenchidas =
    notasNumericas.every(
      (item) =>
        Number.isFinite(
          item.nota
        ) &&
        notas[
          item.criterio
        ] !== "" &&
        item.nota >= 0 &&
        item.nota <= 10
    );

  const resultado =
    todasPreenchidas
      ? calcularNotasKpiPessoas(
          notasNumericas
        )
      : null;

  const classificacao =
    resultado
      ? classificarNotaKpi(
          resultado.notaFinal
        )
      : null;

  async function salvar() {
    if (
      !todasPreenchidas
    ) {
      setMensagem({
        type: "error",
        text:
          "Preencha todos os critérios com notas entre 0 e 10.",
      });

      return;
    }

    setSalvando(true);
    setMensagem(null);

    try {
      const response =
        await fetch(
          "/api/admin/kpi-pessoas/avaliacoes",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body:
              JSON.stringify({
                colaboradorId,
                competencia,
                observacaoGeral,
                itens:
                  KPI_PESSOAS_CRITERIOS.map(
                    (
                      criterio
                    ) => ({
                      criterio:
                        criterio.criterio,
                      nota:
                        Number(
                          notas[
                            criterio
                              .criterio
                          ]
                        ),
                      observacao:
                        observacoes[
                          criterio
                            .criterio
                        ] ?? "",
                    })
                  ),
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ??
            "Não foi possível salvar."
        );
      }

      setMensagem({
        type: "success",
        text:
          "Avaliação salva com sucesso.",
      });

      router.refresh();
    } catch (error) {
      setMensagem({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar.",
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-5">
      {resultado && (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <NotaResumo
            label="Nota final"
            value={
              resultado.notaFinal
            }
            helper={
              classificacao?.label ??
              ""
            }
            tone="cyan"
          />

          <NotaResumo
            label="Resultado"
            value={
              resultado.notaResultado
            }
            helper="Peso 40%"
            tone="blue"
          />

          <NotaResumo
            label="Comportamento"
            value={
              resultado.notaComportamento
            }
            helper="Peso 35%"
            tone="violet"
          />

          <NotaResumo
            label="Evolução"
            value={
              resultado.notaEvolucao
            }
            helper="Peso 25%"
            tone="green"
          />
        </section>
      )}

      {PILARES.map(
        (pilar) => (
          <section
            key={pilar.key}
            className={`rounded-[24px] border p-5 ${pilar.tone}`}
          >
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.11em] text-slate-500">
                Pilar
              </p>

              <h3 className="mt-1 text-xl font-black text-white">
                {pilar.label}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {
                  pilar.descricao
                }
              </p>
            </div>

            <div className="mt-5 grid gap-3">
              {KPI_PESSOAS_CRITERIOS.filter(
                (item) =>
                  item.pilar ===
                  pilar.key
              ).map(
                (criterio) => (
                  <div
                    key={
                      criterio.criterio
                    }
                    className="rounded-2xl border border-white/[0.06] bg-[#030817] p-4"
                  >
                    <div className="grid gap-4 lg:grid-cols-[1fr_125px] lg:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-black text-white">
                            {
                              criterio.nome
                            }
                          </h4>

                          <span className="rounded-full border border-cyan-400/15 bg-cyan-400/[0.05] px-2 py-0.5 text-[9px] font-black text-cyan-300">
                            {
                              criterio.peso
                            }%
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs leading-5 text-slate-500">
                          {
                            criterio.descricao
                          }
                        </p>
                      </div>

                      <label>
                        <span className="mb-1.5 block text-[9px] font-black uppercase tracking-[0.08em] text-slate-600">
                          Nota 0–10
                        </span>

                        <input
                          type="number"
                          min="0"
                          max="10"
                          step="0.1"
                          value={
                            notas[
                              criterio
                                .criterio
                            ]
                          }
                          onChange={(
                            event
                          ) =>
                            setNotas(
                              (
                                anterior
                              ) => ({
                                ...anterior,
                                [criterio.criterio]:
                                  event
                                    .target
                                    .value,
                              })
                            )
                          }
                          className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#07101f] px-3 text-center text-lg font-black text-white outline-none transition focus:border-cyan-400/40"
                        />
                      </label>
                    </div>

                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-[9px] font-black uppercase tracking-[0.08em] text-slate-600">
                        Evidência / observação
                      </span>

                      <textarea
                        value={
                          observacoes[
                            criterio
                              .criterio
                          ]
                        }
                        onChange={(
                          event
                        ) =>
                          setObservacoes(
                            (
                              anterior
                            ) => ({
                              ...anterior,
                              [criterio.criterio]:
                                event
                                  .target
                                  .value,
                            })
                          )
                        }
                        rows={2}
                        maxLength={3000}
                        placeholder="Registre fatos, exemplos ou evidências que justifiquem a avaliação."
                        className="w-full resize-y rounded-xl border border-white/[0.08] bg-[#07101f] px-3 py-2.5 text-sm leading-6 text-slate-200 outline-none transition placeholder:text-slate-700 focus:border-cyan-400/40"
                      />
                    </label>
                  </div>
                )
              )}
            </div>
          </section>
        )
      )}

      <section className="rounded-[24px] border border-white/[0.07] bg-[#070c1b] p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] text-cyan-300">
            <Sparkles
              size={18}
            />
          </div>

          <div>
            <h3 className="text-lg font-black text-white">
              Observação geral
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Síntese da avaliação do período.
            </p>
          </div>
        </div>

        <textarea
          value={
            observacaoGeral
          }
          onChange={(
            event
          ) =>
            setObservacaoGeral(
              event.target.value
            )
          }
          rows={4}
          maxLength={5000}
          placeholder="Destaques, pontos de desenvolvimento, evolução percebida e direcionamentos."
          className="mt-4 w-full resize-y rounded-xl border border-white/[0.08] bg-[#030817] px-4 py-3 text-sm leading-6 text-slate-200 outline-none transition placeholder:text-slate-700 focus:border-cyan-400/40"
        />

        {mensagem && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm font-semibold ${
              mensagem.type ===
              "success"
                ? "border-emerald-400/15 bg-emerald-400/[0.05] text-emerald-300"
                : "border-red-400/15 bg-red-400/[0.05] text-red-300"
            }`}
          >
            {mensagem.text}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <CheckCircle2
              size={15}
            />
            {todasPreenchidas
              ? "Todos os critérios preenchidos."
              : "Preencha os 9 critérios para salvar."}
          </div>

          <button
            type="button"
            onClick={salvar}
            disabled={
              salvando ||
              !todasPreenchidas
            }
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 text-sm font-black text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save size={16} />
            {salvando
              ? "Salvando..."
              : itensIniciais.length
                ? "Atualizar avaliação"
                : "Salvar avaliação"}
          </button>
        </div>
      </section>
    </div>
  );
}

function NotaResumo({
  label,
  value,
  helper,
  tone,
}: {
  label: string;
  value: number;
  helper: string;
  tone:
    | "cyan"
    | "blue"
    | "violet"
    | "green";
}) {
  const tones = {
    cyan:
      "border-cyan-400/15 bg-cyan-400/[0.035] text-cyan-300",
    blue:
      "border-blue-400/15 bg-blue-400/[0.035] text-blue-300",
    violet:
      "border-violet-400/15 bg-violet-400/[0.035] text-violet-300",
    green:
      "border-emerald-400/15 bg-emerald-400/[0.035] text-emerald-300",
  };

  return (
    <div className={`rounded-[18px] border p-4 ${tones[tone]}`}>
      <p className="text-[9px] font-black uppercase tracking-[0.09em] text-slate-500">
        {label}
      </p>

      <p className="mt-2 text-3xl font-black tracking-[-0.04em] text-white">
        {value.toFixed(2)}
      </p>

      <p className="mt-1 text-[10px] font-bold">
        {helper}
      </p>
    </div>
  );
}

"use client";

import {
  AlertCircle,
  Box,
  CheckCircle2,
  ChevronDown,
  Cog,
  Link2,
  PackagePlus,
  Warehouse,
} from "lucide-react";
import {
  useActionState,
  useMemo,
  useState,
} from "react";

import {
  cadastrarPecaAction,
  type EstadoCadastroPeca,
} from "./actions";

type MaquinaOption = {
  id: string;
  nome: string;
};

type SetorOption = {
  id: string;
  nome: string;
  empresaId: string | null;
  maquinas: MaquinaOption[];
};

type PecaOption = {
  id: string;
  codigo: string;
  nome: string;
  fabricante: string | null;
  partNumber: string | null;
  empresaId: string | null;
  estoque: {
    quantidadeAtual: number;
    estoqueMinimo: number;
  } | null;
};

const ESTADO_INICIAL: EstadoCadastroPeca = {
  erro: null,
};

export default function PecaForm({
  setores,
  pecas,
  setorInicialId,
  maquinaInicialId,
}: {
  setores: SetorOption[];
  pecas: PecaOption[];
  setorInicialId?: string;
  maquinaInicialId?: string;
}) {
  const setorInicial =
    setores.find(
      (setor) => setor.id === setorInicialId
    ) ?? setores[0];

  const [modo, setModo] = useState<
    "nova" | "existente"
  >("nova");

  const [setorId, setSetorId] = useState(
    setorInicial?.id ?? ""
  );

  const [maquinaId, setMaquinaId] =
    useState(() => {
      if (
        maquinaInicialId &&
        setorInicial?.maquinas.some(
          (maquina) =>
            maquina.id === maquinaInicialId
        )
      ) {
        return maquinaInicialId;
      }

      return setorInicial?.maquinas[0]?.id ?? "";
    });

  const [pecaExistenteId, setPecaExistenteId] =
    useState("");

  const [state, formAction, pending] =
    useActionState(
      cadastrarPecaAction,
      ESTADO_INICIAL
    );

  const setorSelecionado = useMemo(
    () =>
      setores.find(
        (setor) => setor.id === setorId
      ) ?? null,
    [setorId, setores]
  );

  const maquinas =
    setorSelecionado?.maquinas ?? [];

  const pecasDisponiveis = useMemo(() => {
    if (!setorSelecionado) {
      return [];
    }

    return pecas.filter(
      (peca) =>
        peca.empresaId ===
          setorSelecionado.empresaId ||
        peca.empresaId === null
    );
  }, [pecas, setorSelecionado]);

  const pecaSelecionada =
    pecasDisponiveis.find(
      (peca) => peca.id === pecaExistenteId
    ) ?? null;

  function mudarSetor(novoSetorId: string) {
    setSetorId(novoSetorId);

    const novoSetor = setores.find(
      (setor) => setor.id === novoSetorId
    );

    setMaquinaId(
      novoSetor?.maquinas[0]?.id ?? ""
    );

    setPecaExistenteId("");
  }

  return (
    <form
      action={formAction}
      className="space-y-6"
    >
      <input
        type="hidden"
        name="modo"
        value={modo}
      />

      <input
        type="hidden"
        name="maquinaId"
        value={maquinaId}
      />

      <input
        type="hidden"
        name="pecaExistenteId"
        value={pecaExistenteId}
      />

      {state.erro && (
        <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3.5">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0 text-red-300"
          />

          <p className="text-[13px] font-semibold leading-5 text-red-200">
            {state.erro}
          </p>
        </div>
      )}

      <section className="rounded-2xl border border-white/[0.07] bg-[#080c18] p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/12 bg-cyan-400/[0.05] text-cyan-300">
            <Cog size={19} />
          </div>

          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-cyan-300">
              01 • Aplicação
            </p>

            <h2 className="mt-1 text-[18px] font-extrabold text-white">
              Onde essa peça será utilizada?
            </h2>

            <p className="mt-1 text-[12px] font-medium text-slate-500">
              Selecione o setor produtivo e a máquina.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <CampoSelect
            label="Setor"
            value={setorId}
            onChange={mudarSetor}
            options={setores.map((setor) => ({
              value: setor.id,
              label: setor.nome,
            }))}
          />

          <CampoSelect
            label="Máquina"
            value={maquinaId}
            onChange={setMaquinaId}
            options={maquinas.map(
              (maquina) => ({
                value: maquina.id,
                label: maquina.nome,
              })
            )}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-[#080c18] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/12 bg-cyan-400/[0.05] text-cyan-300">
              <PackagePlus size={19} />
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-cyan-300">
                02 • Componente
              </p>

              <h2 className="mt-1 text-[18px] font-extrabold text-white">
                Qual peça será vinculada?
              </h2>

              <p className="mt-1 text-[12px] font-medium text-slate-500">
                Cadastre uma nova peça ou reutilize um item do catálogo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 rounded-xl border border-white/[0.07] bg-[#050816] p-1">
            <button
              type="button"
              onClick={() => setModo("nova")}
              className={[
                "rounded-lg px-4 py-2.5 text-[12px] font-extrabold transition",
                modo === "nova"
                  ? "bg-cyan-400 text-[#031019]"
                  : "text-slate-500 hover:text-slate-300",
              ].join(" ")}
            >
              Nova peça
            </button>

            <button
              type="button"
              onClick={() =>
                setModo("existente")
              }
              className={[
                "rounded-lg px-4 py-2.5 text-[12px] font-extrabold transition",
                modo === "existente"
                  ? "bg-cyan-400 text-[#031019]"
                  : "text-slate-500 hover:text-slate-300",
              ].join(" ")}
            >
              Já cadastrada
            </button>
          </div>
        </div>

        {modo === "nova" ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Campo
              name="codigo"
              label="Código da peça"
              placeholder="Ex.: ROL-6204"
              required
            />

            <Campo
              name="nome"
              label="Nome da peça"
              placeholder="Ex.: Rolamento 6204-2RS"
              required
            />

            <Campo
              name="fabricante"
              label="Fabricante"
              placeholder="Ex.: SKF"
            />

            <Campo
              name="partNumber"
              label="Part number"
              placeholder="Ex.: 6204-2RS"
            />

            <Campo
              name="modelo"
              label="Modelo"
              placeholder="Modelo ou referência"
            />

            <Campo
              name="categoria"
              label="Categoria"
              placeholder="Ex.: Rolamento"
            />

            <Campo
              name="unidade"
              label="Unidade"
              placeholder="UN"
              defaultValue="UN"
            />

            <div className="md:col-span-2">
              <CampoTextarea
                name="descricao"
                label="Descrição técnica"
                placeholder="Descrição, especificação ou observações técnicas da peça."
              />
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <label className="block">
              <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                Peça do catálogo
              </span>

              <div className="relative">
                <select
                  value={pecaExistenteId}
                  onChange={(event) =>
                    setPecaExistenteId(
                      event.target.value
                    )
                  }
                  className="h-12 w-full appearance-none rounded-xl border border-white/[0.08] bg-[#0a0f1d] px-4 pr-10 text-[13px] font-semibold text-slate-200 outline-none transition focus:border-cyan-400/40"
                >
                  <option value="">
                    Selecione uma peça
                  </option>

                  {pecasDisponiveis.map(
                    (peca) => (
                      <option
                        key={peca.id}
                        value={peca.id}
                      >
                        {peca.codigo} —{" "}
                        {peca.nome}
                      </option>
                    )
                  )}
                </select>

                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-600"
                />
              </div>
            </label>

            {pecaSelecionada && (
              <div className="mt-4 grid gap-3 rounded-xl border border-white/[0.06] bg-[#0a0f1d] p-4 sm:grid-cols-3">
                <ResumoCatalogo
                  label="Peça"
                  value={`${pecaSelecionada.codigo} • ${pecaSelecionada.nome}`}
                />

                <ResumoCatalogo
                  label="Reserva atual"
                  value={String(
                    pecaSelecionada.estoque
                      ?.quantidadeAtual ?? 0
                  )}
                />

                <ResumoCatalogo
                  label="Estoque mínimo"
                  value={String(
                    pecaSelecionada.estoque
                      ?.estoqueMinimo ?? 0
                  )}
                />
              </div>
            )}

            {pecasDisponiveis.length === 0 && (
              <p className="mt-3 text-[12px] font-medium text-amber-300">
                Ainda não existem peças no catálogo para esse setor/empresa.
              </p>
            )}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-[#080c18] p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/12 bg-cyan-400/[0.05] text-cyan-300">
            <Link2 size={19} />
          </div>

          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-cyan-300">
              03 • Vínculo com a máquina
            </p>

            <h2 className="mt-1 text-[18px] font-extrabold text-white">
              Como esse componente é aplicado?
            </h2>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Campo
            name="quantidadeInstalada"
            label="Quantidade instalada"
            type="number"
            min="1"
            defaultValue="1"
            required
          />

          <CampoSelectNativo
            name="criticidade"
            label="Criticidade"
            defaultValue="MEDIA"
            options={[
              {
                value: "BAIXA",
                label: "Baixa",
              },
              {
                value: "MEDIA",
                label: "Média",
              },
              {
                value: "ALTA",
                label: "Alta",
              },
              {
                value: "CRITICA",
                label: "Crítica",
              },
            ]}
          />

          <Campo
            name="localAplicacao"
            label="Local de aplicação"
            placeholder="Ex.: Mancal principal"
          />

          <div className="md:col-span-2">
            <CampoTextarea
              name="observacoes"
              label="Observações da aplicação"
              placeholder="Informações específicas sobre o uso desta peça nessa máquina."
            />
          </div>
        </div>
      </section>

      {modo === "nova" && (
        <section className="rounded-2xl border border-white/[0.07] bg-[#080c18] p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/12 bg-cyan-400/[0.05] text-cyan-300">
              <Warehouse size={19} />
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-cyan-300">
                04 • Estoque reserva
              </p>

              <h2 className="mt-1 text-[18px] font-extrabold text-white">
                Quantas unidades estão disponíveis?
              </h2>

              <p className="mt-1 text-[12px] font-medium text-slate-500">
                Esse estoque é independente de OS ou preventiva.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <Campo
              name="quantidadeEstoque"
              label="Reserva atual"
              type="number"
              min="0"
              defaultValue="0"
              required
            />

            <Campo
              name="estoqueMinimo"
              label="Estoque mínimo"
              type="number"
              min="0"
              defaultValue="0"
              required
            />

            <Campo
              name="estoqueMaximo"
              label="Estoque máximo"
              type="number"
              min="0"
              placeholder="Opcional"
            />

            <Campo
              name="localizacaoEstoque"
              label="Localização"
              placeholder="Ex.: Almoxarifado A / Prateleira 03"
              className="md:col-span-2"
            />

            <div className="md:col-span-3">
              <CampoTextarea
                name="observacoesEstoque"
                label="Observações do estoque"
                placeholder="Informações adicionais sobre armazenamento ou reposição."
              />
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600">
          <CheckCircle2
            size={15}
            className="text-emerald-400"
          />
          Nenhum vínculo com OS é obrigatório.
        </div>

        <button
          type="submit"
          disabled={
            pending ||
            !maquinaId ||
            (modo === "existente" &&
              !pecaExistenteId)
          }
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 text-[13px] font-black text-[#031019] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Box size={17} />
          {pending
            ? "Salvando..."
            : modo === "nova"
              ? "Cadastrar peça"
              : "Vincular à máquina"}
        </button>
      </div>
    </form>
  );
}

function Campo({
  name,
  label,
  placeholder,
  type = "text",
  required = false,
  min,
  defaultValue,
  className = "",
}: {
  name: string;
  label: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  min?: string;
  defaultValue?: string;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
        {label}
      </span>

      <input
        name={name}
        type={type}
        required={required}
        min={min}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="h-12 w-full rounded-xl border border-white/[0.08] bg-[#0a0f1d] px-4 text-[13px] font-semibold text-slate-200 outline-none transition placeholder:text-slate-700 focus:border-cyan-400/40"
      />
    </label>
  );
}

function CampoTextarea({
  name,
  label,
  placeholder,
}: {
  name: string;
  label: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
        {label}
      </span>

      <textarea
        name={name}
        placeholder={placeholder}
        rows={4}
        className="w-full resize-none rounded-xl border border-white/[0.08] bg-[#0a0f1d] px-4 py-3 text-[13px] font-semibold leading-6 text-slate-200 outline-none transition placeholder:text-slate-700 focus:border-cyan-400/40"
      />
    </label>
  );
}

function CampoSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: {
    value: string;
    label: string;
  }[];
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
        {label}
      </span>

      <div className="relative">
        <select
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="h-12 w-full appearance-none rounded-xl border border-white/[0.08] bg-[#0a0f1d] px-4 pr-10 text-[13px] font-semibold text-slate-200 outline-none transition focus:border-cyan-400/40"
        >
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-600"
        />
      </div>
    </label>
  );
}

function CampoSelectNativo({
  name,
  label,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  defaultValue: string;
  options: {
    value: string;
    label: string;
  }[];
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
        {label}
      </span>

      <div className="relative">
        <select
          name={name}
          defaultValue={defaultValue}
          className="h-12 w-full appearance-none rounded-xl border border-white/[0.08] bg-[#0a0f1d] px-4 pr-10 text-[13px] font-semibold text-slate-200 outline-none transition focus:border-cyan-400/40"
        >
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-600"
        />
      </div>
    </label>
  );
}

function ResumoCatalogo({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-600">
        {label}
      </p>

      <p className="mt-1.5 text-[13px] font-bold text-slate-300">
        {value}
      </p>
    </div>
  );
}

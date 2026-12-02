"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";

import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Wrench,
} from "lucide-react";

import type {
  FormEvent,
  ReactNode,
} from "react";

import {
  Suspense,
  useState,
} from "react";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] =
    useState(false);

  const [carregando, setCarregando] =
    useState(false);

  const [erro, setErro] = useState("");

  async function handleLogin(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (carregando) {
      return;
    }

    setErro("");
    setCarregando(true);

    try {
      const { signIn } = await import(
        "next-auth/react"
      );

      const result = await signIn(
        "credentials",
        {
          email,
          senha,
          redirect: false,
        }
      );

      if (!result || result.error) {
        setErro(
          "Email ou senha inválidos. Verifique os dados informados."
        );

        setCarregando(false);
        return;
      }

      const callbackUrl =
        searchParams.get("callbackUrl") ||
        "/admin";

      window.location.href = callbackUrl;
    } catch (error) {
      console.error(error);

      setErro(
        "Não foi possível conectar ao sistema. Tente novamente."
      );

      setCarregando(false);
    }
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#030712] text-white">
      {/* CORREÇÃO DO AUTOFILL DO CHROME */}
      <style>{`
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus,
        input:-webkit-autofill:active {
          -webkit-text-fill-color: #f8fafc !important;
          -webkit-box-shadow: 0 0 0 1000px #070b17 inset !important;
          box-shadow: 0 0 0 1000px #070b17 inset !important;
          caret-color: #ffffff !important;
          transition: background-color 9999s ease-out 0s;
        }
      `}</style>

      {/* IMAGEM DE FUNDO */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage:
            "url('/sequoia-bg.jpeg')",
          backgroundPosition: "center 58%",
        }}
      />

      {/* TRATAMENTO DA FOTO */}
      <div className="absolute inset-0 bg-[#020617]/92" />

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_30%,rgba(34,211,238,0.06),transparent_28%),radial-gradient(circle_at_85%_75%,rgba(239,68,68,0.04),transparent_30%)]" />

      {/* GRID MUITO DISCRETO */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.10] [background-image:linear-gradient(rgba(148,163,184,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.05)_1px,transparent_1px)] [background-size:56px_56px]" />

      <section className="relative z-10 flex min-h-dvh items-center justify-center px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid w-full max-w-[1180px] overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#050816]/94 shadow-[0_32px_90px_rgba(0,0,0,0.55)] backdrop-blur-xl lg:grid-cols-[1.05fr_0.95fr]">
          {/* =====================================================
              IDENTIDADE
             ===================================================== */}
          <aside className="relative hidden min-h-[640px] flex-col border-r border-white/[0.07] px-10 py-9 lg:flex xl:px-12">
            {/* LOGO */}
            <div className="flex items-center gap-4">
              <div className="flex h-[64px] w-[92px] items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3">
                <Image
                  src="/logo.sequoia.png"
                  alt="Sequoia"
                  width={90}
                  height={55}
                  priority
                  className="h-auto max-h-[52px] w-auto object-contain"
                />
              </div>

              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-300">
                  Sequoia Alimentos
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-400">
                  Sistema corporativo
                </p>
              </div>
            </div>

            {/* HERO */}
            <div className="mt-16 max-w-[520px]">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">
                Sistema de manutenção
              </p>

              <h1 className="mt-4 text-[42px] font-black leading-[1.06] tracking-[-0.035em] text-white xl:text-[48px]">
                Controle operacional
                <span className="block text-slate-400">
                  de manutenção.
                </span>
              </h1>

              <p className="mt-6 max-w-[480px] text-[14px] leading-7 text-slate-400">
                Ambiente centralizado para gestão de
                ordens de serviço, manutenção preventiva,
                indicadores e equipes.
              </p>
            </div>

            {/* RECURSOS */}
            <div className="mt-10 grid max-w-[540px] gap-2.5">
              <Feature
                icon={<ClipboardList size={17} />}
                title="Ordens de serviço"
                text="Acompanhamento completo da operação."
              />

              <Feature
                icon={<Wrench size={17} />}
                title="Manutenção preventiva"
                text="Planejamento e controle recorrente."
              />

              <Feature
                icon={<BarChart3 size={17} />}
                title="Indicadores"
                text="Dados consolidados para gestão."
              />
            </div>

            {/* RODAPÉ */}
            <div className="mt-auto flex items-center justify-between border-t border-white/[0.07] pt-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300">
                  <ShieldCheck size={17} />
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-300">
                    Ambiente corporativo
                  </p>

                  <p className="mt-0.5 text-[10px] text-slate-600">
                    Acesso restrito
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-600">
                  Sistema OS
                </p>

                <p className="mt-1 text-[11px] font-bold text-slate-500">
                  v1.0.0
                </p>
              </div>
            </div>
          </aside>

          {/* =====================================================
              LOGIN
             ===================================================== */}
          <section className="flex min-h-[640px] items-center justify-center px-5 py-8 sm:px-10 lg:px-12 xl:px-14">
            <div className="w-full max-w-[430px]">
              {/* LOGO MOBILE */}
              <div className="mb-9 flex lg:hidden">
                <div className="flex h-16 w-24 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3">
                  <Image
                    src="/logo.sequoia.png"
                    alt="Sequoia"
                    width={88}
                    height={54}
                    priority
                    className="h-auto max-h-[48px] w-auto object-contain"
                  />
                </div>
              </div>

              {/* CABEÇALHO */}
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/15 bg-cyan-400/[0.06] text-cyan-300">
                  <LockKeyhole size={19} />
                </div>

                <p className="mt-7 text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">
                  Acesso ao sistema
                </p>

                <h2 className="mt-2 text-[32px] font-black tracking-[-0.03em] text-white">
                  Entrar
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Utilize suas credenciais para acessar
                  o ambiente de manutenção.
                </p>
              </div>

              {/* FORM */}
              <form
                onSubmit={handleLogin}
                className="mt-8 space-y-5"
              >
                {/* EMAIL */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-[11px] font-black uppercase tracking-[0.08em] text-slate-400"
                  >
                    Email
                  </label>

                  <div className="group relative flex h-[56px] items-center overflow-hidden rounded-xl border border-white/[0.09] bg-[#070b17] transition duration-200 focus-within:border-cyan-400/50 focus-within:shadow-[0_0_0_3px_rgba(34,211,238,0.05)]">
                    <div className="flex h-full w-[54px] shrink-0 items-center justify-center border-r border-white/[0.07] text-slate-500 transition group-focus-within:text-cyan-300">
                      <Mail size={17} />
                    </div>

                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="Digite seu email"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      className="h-full min-w-0 flex-1 bg-[#070b17] px-4 text-sm font-semibold text-slate-100 outline-none placeholder:font-normal placeholder:text-slate-600"
                    />
                  </div>
                </div>

                {/* SENHA */}
                <div>
                  <label
                    htmlFor="senha"
                    className="mb-2 block text-[11px] font-black uppercase tracking-[0.08em] text-slate-400"
                  >
                    Senha
                  </label>

                  <div className="group relative flex h-[56px] items-center overflow-hidden rounded-xl border border-white/[0.09] bg-[#070b17] transition duration-200 focus-within:border-cyan-400/50 focus-within:shadow-[0_0_0_3px_rgba(34,211,238,0.05)]">
                    <div className="flex h-full w-[54px] shrink-0 items-center justify-center border-r border-white/[0.07] text-slate-500 transition group-focus-within:text-cyan-300">
                      <LockKeyhole size={17} />
                    </div>

                    <input
                      id="senha"
                      type={
                        mostrarSenha
                          ? "text"
                          : "password"
                      }
                      autoComplete="current-password"
                      required
                      placeholder="Digite sua senha"
                      value={senha}
                      onChange={(e) =>
                        setSenha(e.target.value)
                      }
                      className="h-full min-w-0 flex-1 bg-[#070b17] px-4 text-sm font-semibold text-slate-100 outline-none placeholder:font-normal placeholder:text-slate-600"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setMostrarSenha(
                          (atual) => !atual
                        )
                      }
                      className="mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.04] hover:text-slate-200"
                      aria-label={
                        mostrarSenha
                          ? "Ocultar senha"
                          : "Mostrar senha"
                      }
                    >
                      {mostrarSenha ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </div>

                {/* ERRO */}
                {erro && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-400/15 bg-red-400/[0.06] px-4 py-3"
                  >
                    <p className="text-xs font-semibold leading-5 text-red-200">
                      {erro}
                    </p>
                  </div>
                )}

                {/* BOTÃO */}
                <button
                  type="submit"
                  disabled={carregando}
                  className="group flex h-[56px] w-full items-center justify-between rounded-xl bg-cyan-400 px-5 text-sm font-black text-[#020617] transition duration-200 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>
                    {carregando
                      ? "Autenticando..."
                      : "Entrar no sistema"}
                  </span>

                  <ArrowRight
                    size={18}
                    className={
                      carregando
                        ? "opacity-40"
                        : "transition-transform group-hover:translate-x-1"
                    }
                  />
                </button>
              </form>

              {/* SEGURANÇA */}
              <div className="mt-6 flex items-center gap-3 border-t border-white/[0.07] pt-5">
                <ShieldCheck
                  size={16}
                  className="shrink-0 text-emerald-400"
                />

                <p className="text-[11px] leading-5 text-slate-600">
                  Ambiente protegido. Acesso exclusivo
                  para usuários cadastrados.
                </p>
              </div>

              {/* MOBILE FOOTER */}
              <div className="mt-8 border-t border-white/[0.07] pt-5 lg:hidden">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-600">
                  Sistema OS • Sequoia
                </p>
              </div>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

function Feature({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-white/[0.06] bg-white/[0.018] px-4 py-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-[#020617]/60 text-cyan-300">
        {icon}
      </div>

      <div>
        <p className="text-sm font-bold text-slate-200">
          {title}
        </p>

        <p className="mt-0.5 text-[11px] text-slate-600">
          {text}
        </p>
      </div>
    </div>
  );
}
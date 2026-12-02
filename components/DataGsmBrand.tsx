"use client";

import Image from "next/image";

type DataGsmBrandProps = {
  mobile?: boolean;
};

export default function DataGsmBrand({
  mobile = false,
}: DataGsmBrandProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white shadow-[0_8px_24px_rgba(0,0,0,.25)] ${
          mobile
            ? "h-12 w-[68px] px-2"
            : "h-12 w-[60px] px-2"
        }`}
      >
        <Image
          src="/data-logo.png"
          alt="DATA"
          width={120}
          height={60}
          priority
          className="h-auto w-full object-contain"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <h1
            className={`shrink-0 whitespace-nowrap font-black leading-none tracking-[-0.035em] text-white ${
              mobile
                ? "text-[21px]"
                : "text-[17px]"
            }`}
          >
            DATA GSM
          </h1>

          <span className="shrink-0 rounded-md border border-red-400/15 bg-red-500/[0.07] px-1.5 py-0.5 text-[7px] font-black uppercase tracking-[0.1em] text-red-300">
            Sequoia
          </span>
        </div>

        <p
          className={`mt-1 font-semibold leading-[1.35] text-slate-500 ${
            mobile
              ? "text-[10px]"
              : "text-[8px]"
          }`}
        >
          Gestão de Serviços de Manutenção
        </p>
      </div>
    </div>
  );
}
"use client";

import Image from "next/image";

type DataGsmBrandProps = {
  mobile?: boolean;
};

export default function DataGsmBrand({
  mobile = false,
}: DataGsmBrandProps) {
  return (
    <div
      className={`flex w-full items-center ${
        mobile
          ? "justify-start"
          : "justify-center"
      }`}
    >
      <div
        className={`relative w-full ${
          mobile
            ? "h-[72px]"
            : "h-[72px]"
        }`}
      >
        <Image
          src="/data-gsm-logo.png"
          alt="DATA GSM - Gestão de Serviços de Manutenção"
          fill
          priority
          sizes="250px"
          className="object-contain"
        />
      </div>
    </div>
  );
}
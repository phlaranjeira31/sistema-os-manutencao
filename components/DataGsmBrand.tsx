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
            ? "h-[58px] max-w-[270px]"
            : "h-[56px] max-w-[225px]"
        }`}
      >
        <Image
          src="/data-gsm-logo.png"
          alt="DATA GSM - Gestão de Serviços de Manutenção"
          fill
          priority
          sizes={
            mobile
              ? "270px"
              : "225px"
          }
          className="object-contain object-left"
        />
      </div>
    </div>
  );
}
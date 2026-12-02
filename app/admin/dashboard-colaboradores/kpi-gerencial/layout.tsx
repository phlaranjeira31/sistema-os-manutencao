import type {
  ReactNode,
} from "react";

import KpiPessoasActivityGuard from "@/components/KpiPessoasActivityGuard";
import {
  KPI_PESSOAS_INACTIVITY_SECONDS,
} from "@/src/lib/kpiPessoasAccess";

export default function KpiGerencialLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <KpiPessoasActivityGuard
        inactivitySeconds={
          KPI_PESSOAS_INACTIVITY_SECONDS
        }
      />

      {children}
    </>
  );
}

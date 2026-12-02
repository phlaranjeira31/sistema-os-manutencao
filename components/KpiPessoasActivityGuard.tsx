"use client";

import {
  useEffect,
  useRef,
} from "react";
import {
  usePathname,
} from "next/navigation";

type Props = {
  inactivitySeconds: number;
};

const REFRESH_INTERVAL_MS =
  5 * 60 * 1000;

const CHECK_INTERVAL_MS =
  30 * 1000;

export default function KpiPessoasActivityGuard({
  inactivitySeconds,
}: Props) {
  const pathname =
    usePathname();

  const lastActivityRef =
    useRef(
      Date.now()
    );

  const lastRefreshRef =
    useRef(
      Date.now()
    );

  const renewingRef =
    useRef(false);

  const lockingRef =
    useRef(false);

  useEffect(() => {
    if (
      pathname.endsWith(
        "/acesso"
      )
    ) {
      return;
    }

    const inactivityMs =
      Math.max(
        5 * 60 * 1000,
        inactivitySeconds *
          1000
      );

    let disposed =
      false;

    const redirectToAccess =
      () => {
        if (
          disposed ||
          lockingRef.current
        ) {
          return;
        }

        lockingRef.current =
          true;

        window.location.href =
          "/admin/dashboard-colaboradores/kpi-gerencial/acesso?erro=inatividade";
      };

    const lockForInactivity =
      async () => {
        if (
          disposed ||
          lockingRef.current
        ) {
          return;
        }

        lockingRef.current =
          true;

        try {
          await fetch(
            "/api/admin/kpi-pessoas/bloquear",
            {
              method: "POST",
              credentials:
                "same-origin",
              redirect:
                "manual",
            }
          );
        } catch {
          // O redirecionamento abaixo continua sendo aplicado.
        }

        window.location.href =
          "/admin/dashboard-colaboradores/kpi-gerencial/acesso?erro=inatividade";
      };

    const renewAccess =
      async () => {
        if (
          disposed ||
          renewingRef.current ||
          lockingRef.current
        ) {
          return;
        }

        renewingRef.current =
          true;

        try {
          const response =
            await fetch(
              "/api/admin/kpi-pessoas/touch",
              {
                method: "POST",
                credentials:
                  "same-origin",
                cache:
                  "no-store",
              }
            );

          if (
            response.ok
          ) {
            lastRefreshRef.current =
              Date.now();

            return;
          }

          redirectToAccess();
        } catch {
          /*
           * Falha temporária de rede não bloqueia imediatamente.
           * A próxima atividade tenta renovar novamente.
           */
        } finally {
          renewingRef.current =
            false;
        }
      };

    const registerActivity =
      () => {
        const now =
          Date.now();

        lastActivityRef.current =
          now;

        if (
          now -
            lastRefreshRef.current >=
          REFRESH_INTERVAL_MS
        ) {
          void renewAccess();
        }
      };

    const events: Array<
      keyof WindowEventMap
    > = [
      "pointerdown",
      "pointermove",
      "keydown",
      "scroll",
      "touchstart",
      "focus",
    ];

    events.forEach(
      (eventName) => {
        window.addEventListener(
          eventName,
          registerActivity,
          {
            passive: true,
          }
        );
      }
    );

    const interval =
      window.setInterval(
        () => {
          const idleFor =
            Date.now() -
            lastActivityRef.current;

          if (
            idleFor >=
            inactivityMs
          ) {
            void lockForInactivity();
          }
        },
        CHECK_INTERVAL_MS
      );

    return () => {
      disposed = true;

      window.clearInterval(
        interval
      );

      events.forEach(
        (eventName) => {
          window.removeEventListener(
            eventName,
            registerActivity
          );
        }
      );
    };
  }, [
    inactivitySeconds,
    pathname,
  ]);

  return null;
}

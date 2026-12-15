import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./footer.module.css";

const labels = {
  en: {
    operational: "All systems operational",
    degraded: "Degraded performance",
    downtime: "Service disruption",
    maintenance: "Under maintenance",
    unknown: "Check service status",
  },
  pl: {
    operational: "Wszystkie usługi działają",
    degraded: "Obniżona wydajność",
    downtime: "Przerwa w działaniu usług",
    maintenance: "Prace serwisowe",
    unknown: "Sprawdź stan usług",
  },
  de: {
    operational: "Alle Systeme verfügbar",
    degraded: "Eingeschränkte Leistung",
    downtime: "Dienststörung",
    maintenance: "Wartungsarbeiten",
    unknown: "Systemstatus prüfen",
  },
  fr: {
    operational: "Tous les services fonctionnent",
    degraded: "Performances réduites",
    downtime: "Interruption de service",
    maintenance: "Maintenance en cours",
    unknown: "Voir l’état des services",
  },
  es: {
    operational: "Todos los servicios operativos",
    degraded: "Rendimiento reducido",
    downtime: "Interrupción del servicio",
    maintenance: "En mantenimiento",
    unknown: "Ver estado de los servicios",
  },
};

type State = keyof typeof labels.en;

export function ServiceStatus({
  locale,
  href,
}: {
  locale: string;
  href: string;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const [state, setState] = useState<State>("unknown");
  const messages = labels[locale as keyof typeof labels] ?? labels.en;

  useEffect(() => {
    const element = link.current;
    if (!element) return;
    let visible = false;
    let timer: number | undefined;
    let request: AbortController | undefined;

    function stop() {
      window.clearTimeout(timer);
      request?.abort();
    }

    async function refresh() {
      stop();
      if (!visible || document.hidden) return;
      const controller = new AbortController();
      request = controller;
      const timeout = window.setTimeout(() => controller.abort(), 6000);
      let next: State = "unknown";
      try {
        const response = await fetch("/api/service-status", {
          signal: controller.signal,
        });
        const data = response.ok && (await response.json());
        if (Object.prototype.hasOwnProperty.call(labels.en, data.state))
          next = data.state;
      } catch {
        // Keep the link usable even when the status cannot be verified.
      } finally {
        window.clearTimeout(timeout);
      }
      if (request !== controller || !visible || document.hidden) return;
      setState(next);
      timer = window.setTimeout(refresh, 60000);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        void refresh();
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      visible = false;
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return (
    <a ref={link} href={href} className={styles.status} data-state={state}>
      <span aria-hidden="true" />
      {messages[state]}
      <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );
}

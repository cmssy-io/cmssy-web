import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./footer.module.css";

const states = ["operational", "degraded", "downtime", "maintenance", "unknown"] as const;
type State = typeof states[number];

export function ServiceStatus({
  messages,
  href,
}: {
  messages: Record<State, string | undefined>;
  href: string;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const [state, setState] = useState<State>("unknown");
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
        if (states.includes(data.state))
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

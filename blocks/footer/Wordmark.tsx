import { useId, useRef } from "react";
import styles from "./footer.module.css";

export function Wordmark({ text }: { text: string }) {
  const id = useId();
  const light = useRef<SVGRadialGradientElement>(null);
  return (
    <svg
      className={styles.wordmark}
      aria-hidden="true"
      viewBox="0 0 1000 232"
      onPointerMove={(event) => {
        if (
          event.pointerType === "touch" ||
          !light.current ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const rect = event.currentTarget.getBoundingClientRect();
        light.current.setAttribute(
          "cx",
          String((1000 * (event.clientX - rect.left)) / rect.width),
        );
        light.current.setAttribute(
          "cy",
          String((232 * (event.clientY - rect.top)) / rect.height),
        );
      }}
    >
      <defs>
        <text
          id={id + "type"}
          x="-10"
          y="174"
          textLength="1020"
          lengthAdjust="spacingAndGlyphs"
          fontSize="340"
          fontWeight="700"
          letterSpacing="-20"
        >
          {text}
        </text>
        <linearGradient id={id + "ink"} x2="0" y2="1">
          <stop stopColor="#253952" />
          <stop offset="1" stopColor="#0d1726" />
        </linearGradient>
        <radialGradient
          id={id + "spot"}
          ref={light}
          gradientUnits="userSpaceOnUse"
          cx="500"
          cy="116"
          r="220"
        >
          <stop stopColor="#8ee4ff" />
          <stop offset=".45" stopColor="#009eea" stopOpacity=".55" />
          <stop offset="1" stopColor="#009eea" stopOpacity="0" />
        </radialGradient>
      </defs>
      <use href={"#" + id + "type"} fill={"url(#" + id + "ink)"} />
      <use
        className={styles.light}
        href={"#" + id + "type"}
        fill={"url(#" + id + "spot)"}
      />
    </svg>
  );
}

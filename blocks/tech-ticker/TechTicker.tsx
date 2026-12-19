"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import type { techTickerProps } from "./block";
import css from "./ticker.module.css";

export default function TechTicker({
  content,
}: BlockProps<typeof techTickerProps>) {
  const [paused, setPaused] = useState(false);
  const { items = [], ariaLabel, pauseLabel, resumeLabel } = content;
  const entries = items.filter((item) => item.label?.trim());
  if (!entries.length) return null;

  const animated = entries.length > 1 && !!pauseLabel && !!resumeLabel;
  const Control = paused ? Play : Pause;

  return (
    <section className={css.band} aria-label={ariaLabel || undefined}>
      <div className={css.inner} data-animated={animated} data-paused={paused}>
        <div className={css.window}>
          <div className={css.track} style={{ animationDuration: entries.length * 4 + "s" }}>
            {Array.from({ length: animated ? 2 : 1 }, (_, copy) => (
              <ul key={copy} aria-hidden={copy === 1 || undefined}>
                {entries.map(({ label, logo }, index) => {
                  const url = mediaUrl(logo);
                  return (
                    <li key={index}>
                      {url && (
                        // Small, fixed-size transparent marks served directly by Cmssy.
                        <img
                          src={url}
                          alt=""
                          width={24}
                          height={24}
                          className={css.mark}
                        />
                      )}
                      {label}
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>
        {animated && (
          <button
            type="button"
            aria-label={paused ? resumeLabel : pauseLabel}
            onClick={() => setPaused(!paused)}
          >
            <Control size={15} fill="currentColor" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}

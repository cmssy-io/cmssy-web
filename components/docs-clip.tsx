"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Pause, Play } from "lucide-react";

export function DocsClip({
  mp4,
  webm,
  poster,
  label,
  fullscreenLabel,
  exitLabel,
  pauseLabel,
  playLabel,
  className,
}: {
  mp4?: string;
  webm?: string;
  poster?: string;
  label: string;
  fullscreenLabel?: string;
  exitLabel?: string;
  pauseLabel: string;
  playLabel: string;
  className: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const held = useRef(false);
  const player = useRef<HTMLDivElement>(null);
  const fallback = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);

  const fullscreen = async () => {
    const container = player.current;
    const video = ref.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!container || !video) return;
    if (document.fullscreenElement === container) {
      await document.exitFullscreen();
      return;
    }
    try {
      if (container.requestFullscreen && document.fullscreenEnabled) {
        await container.requestFullscreen();
        return;
      }
      if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
        return;
      }
    } catch {
      // Embedded browsers can deny fullscreen even when the API is present.
    }
    const modal = fallback.current;
    const large = modal?.querySelector("video");
    if (!modal || !large) return;
    modal.showModal();
    large.src = video.currentSrc || mp4 || webm || "";
    large.currentTime = video.currentTime;
    video.pause();
    void large.play().catch(() => {});
  };

  const restore = () => {
    const video = ref.current;
    const large = fallback.current?.querySelector("video");
    if (!video || !large) return;
    video.currentTime = large.currentTime;
    large.pause();
    large.removeAttribute("src");
    large.load();
    if (!held.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void video.play().catch(() => {});
    }
  };

  useEffect(() => {
    if (!fullscreenLabel) return;
    const sync = () => setExpanded(document.fullscreenElement === player.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [fullscreenLabel]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.5 || fallback.current?.open) video.pause();
        else if (!reduced && !held.current) void video.play().catch(() => {});
      },
      { threshold: [0, 0.5, 1] },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    held.current = !video.paused;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  };

  return (
    <div
      ref={player}
      className="relative fullscreen:bg-black fullscreen:[&>video]:h-full"
    >
      <video
        ref={ref}
        className={className}
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        {webm && <source src={webm} type="video/webm" />}
        {mp4 && <source src={mp4} type="video/mp4" />}
      </video>
      {fullscreenLabel && (
        <dialog
          ref={fallback}
          aria-label={label}
          onClose={restore}
          className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 backdrop:bg-black"
        >
          <video className="size-full object-contain" aria-label={label} muted controls playsInline loop />
          <button
            type="button"
            onClick={() => fallback.current?.close()}
            aria-label={exitLabel}
            className="absolute top-4 right-4 grid size-11 cursor-pointer place-items-center rounded-full bg-black/70 text-white"
          >
            <Minimize size={18} />
          </button>
        </dialog>
      )}
      {fullscreenLabel && (
        <button
          type="button"
          onClick={fullscreen}
          aria-label={expanded ? exitLabel : fullscreenLabel}
          className="absolute right-3 bottom-3 grid size-11 cursor-pointer place-items-center rounded-full bg-black/70 text-white backdrop-blur-sm hover:bg-black/90"
        >
          {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? pauseLabel : playLabel}
        className={`absolute bottom-3 grid cursor-pointer place-items-center rounded-full bg-black/70 text-white backdrop-blur-sm transition-colors hover:bg-black/90 ${fullscreenLabel ? "right-16 size-11" : "right-3 size-8"}`}
      >
        {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
      </button>
    </div>
  );
}

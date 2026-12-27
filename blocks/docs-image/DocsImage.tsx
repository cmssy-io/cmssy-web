"use client";

import { canResizeImage } from "@cmssy/next/image-loader";
import { useState, useEffect } from "react";
import NextImage from "next/image";
import { ZoomIn, X } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { Container } from "@/components/container";
import { DocsClip } from "@/components/docs-clip";
import type { docsImageProps } from "./block";
import { withStyle } from "@/lib/block-style";

export default function DocsImage({
  content: rawContent,
  style,
}: BlockProps<typeof docsImageProps>) {
  const content = withStyle(rawContent, style);
  const {
    src,
    srcDark,
    videoMp4,
    videoWebm,
    playLabel = "",
    pauseLabel = "",
    alt = "",
    caption,
    zoomable = true,
    width = "large",
    border = true,
    rounded = true,
    shadow = true,
  } = content;
  const srcUrl = mediaUrl(src);
  const darkUrl = mediaUrl(srcDark);
  const mp4Url = mediaUrl(videoMp4);
  const webmUrl = mediaUrl(videoWebm);
  const clip = Boolean(mp4Url || webmUrl);

  const [zoomed, setZoomed] = useState<string | null>(null);
  const isZoomed = zoomed !== null;

  // Close on Escape key
  useEffect(() => {
    if (!isZoomed) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [isZoomed]);

  if (!srcUrl) {
    return null;
  }

  const widthClasses = {
    small: "max-w-[480px]",
    medium: "max-w-[640px]",
    large: "max-w-[800px]",
    full: "max-w-none",
  };

  const imageClasses = [
    "w-full h-auto",
    border && "border border-border",
    rounded && "rounded-lg",
    shadow && "shadow-md",
    zoomable && "cursor-zoom-in",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Container as="figure" className="py-6">
      <div className={`mx-auto ${widthClasses[width]}`}>
        {clip ? (
          <DocsClip
            mp4={mp4Url ?? undefined}
            webm={webmUrl ?? undefined}
            poster={srcUrl}
            label={alt}
            playLabel={playLabel}
            pauseLabel={pauseLabel}
            className={imageClasses.replace("cursor-zoom-in", "")}
          />
        ) : (
          <div className="relative group">
            <NextImage
              src={srcUrl}
              unoptimized={!canResizeImage(srcUrl)}
              alt={alt}
              width={0}
              height={0}
              sizes="(max-width: 768px) 100vw, 800px"
              className={`${imageClasses}${darkUrl ? " dark:hidden" : ""}`}
              onClick={() => zoomable && setZoomed(srcUrl)}
            />
            {darkUrl && (
              <NextImage
                src={darkUrl}
                unoptimized={!canResizeImage(darkUrl)}
                alt={alt}
                width={0}
                height={0}
                sizes="(max-width: 768px) 100vw, 800px"
                className={`${imageClasses} hidden dark:block`}
                onClick={() => zoomable && setZoomed(darkUrl)}
              />
            )}
            {zoomable && (
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <div className="p-2 rounded-full bg-black/50 text-white backdrop-blur-sm">
                  <ZoomIn className="h-5 w-5" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Caption */}
        {caption && (
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">
            {caption}
          </figcaption>
        )}
      </div>

      {/* Lightbox overlay */}
      {isZoomed && !clip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/80 backdrop-blur-sm cursor-zoom-out"
          onClick={() => setZoomed(null)}
        >
          <button
            type="button"
            onClick={() => setZoomed(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-card/10 text-white hover:bg-card/20 transition-colors"
            aria-label={content.closeLabel}
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={zoomed ?? srcUrl}
            alt={alt}
            className="max-w-full max-h-full object-contain rounded-lg"
          />
        </div>
      )}
    </Container>
  );
}

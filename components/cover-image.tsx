import { canResizeImage } from "@cmssy/next/image-loader";
import Image, { type ImageProps } from "next/image";

// Reuse the same responsive cover across the studio and its live previews.
// External URLs and editor previews are outside the optimizer's allowlist.
type CoverProps = Pick<ImageProps, "style" | "className" | "sizes"> & {
  src: string;
  hero?: boolean;
};

export function CoverImage({
  src,
  hero = false,
  sizes = "(max-width: 640px) 90vw, (max-width: 900px) 572px, min(49vw, 640px)",
  ...props
}: CoverProps) {
  return (
    <Image
      {...props}
      src={src}
      fill
      alt=""
      unoptimized={!canResizeImage(src)}
      sizes={sizes}
      loading={hero ? "eager" : "lazy"}
      fetchPriority={hero ? "high" : "low"}
    />
  );
}

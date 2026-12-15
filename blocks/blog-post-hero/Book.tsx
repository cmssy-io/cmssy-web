import { CmssyMark } from "@/components/cmssy-mark";
import { Artwork } from "@/blocks/blog-posts/src/Artwork";
import css from "./post.module.css";

type Props = { slug?: string; cover?: string; label?: string; palette?: string; miniature?: boolean };

export function Book({ slug, cover, label, palette, miniature }: Props) {
  return (
    <div aria-hidden className={`${css.stage} ${miniature ? css.mini : ""}`} data-palette={palette}>
      <div className={css.book}>
        <div className={css.front}>
          <div><CmssyMark className={css.logo}/>{label}<i/></div>
          <strong data-long={(cover?.length ?? 0) > 13}>{cover}</strong>
          <Artwork variant={palette} slug={slug}/>
          <div><span className={css.rules}/><em/></div>
        </div>
      </div>
    </div>
  );
}

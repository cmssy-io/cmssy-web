import type { PageItem } from "@cmssy/types";
import { degradeOutsideBuild } from "@/services/gateway";
import { readPageList } from "@/services/pages";
import type { PostsSortVars } from "./src/utils";

export type LoadPostsVars = PostsSortVars & {
  parentSlug: string;
  limit: number;
  offset?: number;
  locale?: string;
};

export type PostsResult = {
  items: PageItem[];
  hasMore: boolean;
  total: number;
};

export async function loadPosts(
  vars: LoadPostsVars,
): Promise<PostsResult | null> {
  if (typeof window !== "undefined") {
    throw new Error("[cmssy-web] loadPosts must only run on the server");
  }
  try {
    const r = await readPageList(vars);
    if (!r) {
      console.error(
        "[cmssy-web] loadPosts: the delivery read returned nothing",
      );
      return null;
    }
    return { items: r.items ?? [], hasMore: !!r.hasMore, total: r.total };
  } catch (err) {
    return degradeOutsideBuild(err, null, "blog posts");
  }
}

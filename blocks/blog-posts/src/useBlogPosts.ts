"use client";

import type { PageItem, PlatformContext } from "@cmssy/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { print } from "graphql";
import type { BlockProps } from "@cmssy/react";
import { PublicPagesByTypeDocument } from "@/graphql/generated/graphql";
import type { blogPostsProps, BlogPostsData } from "../block";
import { customText, pageSelectorSlug, postsSortVars } from "./utils";

const PUBLIC_PAGES_QUERY = print(PublicPagesByTypeDocument);

type BlockContent = BlockProps<typeof blogPostsProps>["content"];
type BlockStyle = Pick<BlockContent, "layout" | "columns">;

export function useBlogPosts(
  content: BlockContent,
  context?: PlatformContext,
  ssr?: BlogPostsData | null,
  style: BlockStyle = {},
) {
  const { parentPage, postsPerPage } = content;
  const { layout = "grid", columns = "3" } = style;

  const parentSlug = pageSelectorSlug(parentPage);
  const { pageType, customFieldSort } = postsSortVars(content);
  const sortFieldKey = customFieldSort?.fieldKey;

  const language = context?.locale?.current;
  const pagesCollection = context?.pages?._default;
  const isPreview = context?.isPreview ?? false;
  const workspaceId =
    context?.workspace?.id ?? process.env.NEXT_PUBLIC_CMSSY_WORKSPACE_ID;

  const [items, setItems] = useState<PageItem[]>(
    pagesCollection?.items ?? ssr?.items ?? [],
  );
  const [hasMore, setHasMore] = useState(
    pagesCollection?.hasMore ?? ssr?.hasMore ?? false,
  );
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const limit = Number(postsPerPage) || 9;
  const PREVIEW_LIMIT = content.journal ? 50 : 6;
  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchPages = useCallback(
    async (opts: { offset?: number; search?: string; limit?: number }) => {
      if (!workspaceId || !parentSlug) return null;
      const apiUrl =
        typeof window !== "undefined" ? window.location.origin : "";
      const res = await fetch(`${apiUrl}/api/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: PUBLIC_PAGES_QUERY,
          variables: {
            workspaceId,
            parentSlug,
            search: opts.search || undefined,
            limit: opts.limit ?? limit,
            offset: opts.offset ?? 0,
            pageType,
            locale: language,
            customFieldSort: sortFieldKey
              ? { fieldKey: sortFieldKey, direction: "desc" }
              : undefined,
          },
        }),
      });
      const json = await res.json();
      const byType = json?.data?.public?.page?.byType ?? null;
      if (!byType) {
        console.error(
          "[BlogPosts] the delivery read returned nothing",
          json?.errors ?? `HTTP ${res.status}`,
        );
      }
      return byType;
    },
    [workspaceId, parentSlug, limit, pageType, sortFieldKey, language],
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (isPreview || !debouncedSearch) {
      if (!debouncedSearch) {
        if (pagesCollection) {
          setItems(pagesCollection.items ?? []);
          setHasMore(pagesCollection.hasMore ?? false);
        } else if (ssr) {
          setItems(ssr.items);
          setHasMore(ssr.hasMore);
        }
      }
      return;
    }

    setLoading(true);
    fetchPages({ search: debouncedSearch, limit: 50 })
      .then((result) => {
        if (result) {
          setItems(result.items);
          setHasMore(false);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [debouncedSearch, isPreview, fetchPages, pagesCollection, ssr]);

  useEffect(() => {
    if (isPreview || pagesCollection || ssr || debouncedSearch) return;
    if (!workspaceId || !parentSlug) return;

    let active = true;
    setLoading(true);
    fetchPages({ offset: 0 })
      .then((result) => {
        if (active && result) {
          setItems(result.items);
          setHasMore(result.hasMore);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    isPreview,
    pagesCollection,
    ssr,
    debouncedSearch,
    workspaceId,
    parentSlug,
    fetchPages,
  ]);

  useEffect(() => {
    if (!isPreview || previewLoaded || !context?.workspace?.id || !parentSlug)
      return;

    setPreviewLoaded(true);
    setLoading(true);

    fetchPages({ limit: PREVIEW_LIMIT })
      .then((result) => {
        if (result) {
          setItems(result.items);
          setHasMore(false);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isPreview, previewLoaded, context, parentSlug, fetchPages, PREVIEW_LIMIT]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    for (const item of items) {
      const cat = customText(item, "category");
      if (cat) cats.add(cat);
    }
    return Array.from(cats).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    if (!activeCategory) return items;
    return items.filter(
      (item) => customText(item, "category") === activeCategory,
    );
  }, [items, activeCategory]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore || debouncedSearch) return;
    setLoading(true);

    try {
      const result = await fetchPages({ offset: items.length });
      if (!result || result.items.length === 0) {
        setHasMore(false);
        return;
      }
      setItems((prev) => [...prev, ...result.items]);
      setHasMore(result.hasMore);
    } catch (err) {
      console.error("[BlogPosts] Load more failed:", err);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, debouncedSearch, fetchPages, items.length]);

  useEffect(() => {
    if (isPreview || !hasMore) return;

    if (content.journal) {
      void loadMore();
      return;
    }
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isPreview, hasMore, loadMore, content.journal]);

  const GRID_COLS_MAP: Record<string, string> = {
    "2": "md:grid-cols-2",
    "3": "md:grid-cols-2 lg:grid-cols-3",
  };

  const gridCols =
    layout === "list" ? "" : (GRID_COLS_MAP[columns] ?? GRID_COLS_MAP["3"]);

  return {
    language,
    isPreview,
    parentSlug,
    layout,
    gridCols,
    items,
    filteredItems,
    loading,
    hasMore,
    search,
    setSearch,
    debouncedSearch,
    categories,
    activeCategory,
    setActiveCategory,
    sentinelRef,
  };
}

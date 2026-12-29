import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CmssyLocaleProvider } from "@/components/cmssy-locale";
import { Journal } from "./Journal";

describe("Journal article discovery", () => {
  it.each(["en", "pl"])("links older posts in the initial %s HTML without extra cards", current => {
    const locale = { current, default: "en", enabled: ["en", "pl"] };
    const props: ComponentProps<typeof Journal> = {
      content: { archiveLabel: current === "en" ? "" : "Archive", heading: "Blog", postsPerPage: "3", moreLabel: "More" },
      context: { locale, isPreview: false },
      loading: false,
      posts: [1, 2, 3, 4].map(id => ({
        id: String(id), slug: "/post-" + id, fullSlug: "/blog/post-" + id,
        pageType: "post", publishedAt: null, customFields: [], seoTitle: null, seoDescription: null,
        displayName: { en: "Article " + id, pl: "Wpis " + id },
      })),
    };
    const html = renderToStaticMarkup(createElement(CmssyLocaleProvider, {
      value: locale, children: createElement(Journal, props),
    }));
    expect(html.match(/<h3>/g)).toHaveLength(3);
    const index = html.match(/<details[^>]*>(.*?)<\/details>/s)?.[1] ?? "";
    for (const id of [1, 2, 3, 4]) {
      const prefix = current === "pl" ? "/pl" : "";
      expect(index).toContain(`href="${prefix}/blog/post-${id}"`);
      expect(index).toContain((current === "pl" ? "Wpis " : "Article ") + id);
    }
  });
});

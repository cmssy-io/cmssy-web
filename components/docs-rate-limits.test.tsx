import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DocsRateLimits from "@/blocks/docs-rate-limits/DocsRateLimits";

const limit = {
  name: "assistant",
  group: "ai",
  resource: "assistant",
  scope: "user",
  unit: "requests",
  window: "minute",
  value: 20,
  configurable: false,
};

describe("DocsRateLimits", () => {
  it("anchors each group heading on its group key, the same in every locale", () => {
    const html = renderToStaticMarkup(
      <DocsRateLimits
        {...({
          content: { groups: [{ key: "ai", label: "KI und Assistent" }] },
          context: {
            locale: { current: "de", default: "en", enabled: ["en", "de"] },
          },
          data: {
            published: { delivery: null, groups: ["ai"], protection: [limit] },
          },
        } as unknown as Parameters<typeof DocsRateLimits>[0])}
      />,
    );
    expect(html).toContain('id="ai-limits"');
    expect(html).toContain("KI und Assistent");
  });
});

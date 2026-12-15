import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/service-status/route";

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each(["operational", "degraded", "downtime", "maintenance"])(
  "returns only the aggregate state (%s)",
  async (state) => {
    const data = {
      attributes: { aggregate_state: state, company_name: "cmssy" },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data })));
    const response = await GET();
    expect(await response.json()).toEqual({ state });
  },
);

it.each([
  () => Promise.reject(new Error("timeout")),
  () => Response.json({}, { status: 503 }),
  () => new Response("<html>error</html>"),
  () =>
    Response.json({
      data: { attributes: { aggregate_state: "unrecognized" } },
    }),
])("does not imply availability on provider failure", async (fetch) => {
  vi.stubGlobal("fetch", fetch);
  const response = await GET();
  expect(await response.json()).toEqual({ state: "unknown" });
  expect(response.headers.get("cache-control")).toBe("no-store");
});

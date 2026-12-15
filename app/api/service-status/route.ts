const states = new Set(["operational", "degraded", "downtime", "maintenance"]);

export async function GET() {
  try {
    const response = await fetch("https://status.cmssy.io/index.json", {
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (response.ok) {
      const state = (await response.json())?.data?.attributes?.aggregate_state;
      if (states.has(state)) {
        return Response.json(
          { state },
          {
            headers: { "Cache-Control": "public, max-age=15, s-maxage=45" },
          },
        );
      }
    }
  } catch {
    // The status provider may itself be unreachable.
  }
  return Response.json(
    { state: "unknown" },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}

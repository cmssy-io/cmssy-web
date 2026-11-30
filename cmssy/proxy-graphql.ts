import { NextResponse, type NextRequest } from "next/server";
import { print } from "graphql";
import { CLIENT_IP_HEADER_NAME, graphqlRequest } from "@cmssy/core";
import { cmssy } from "@/cmssy/config";
import { PublicPagesByTypeDocument } from "@/graphql/generated/graphql";

const BROWSER_OPERATIONS = new Set([print(PublicPagesByTypeDocument)]);

function visitorIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || null;
}

interface GraphqlBody {
  query?: unknown;
  variables?: unknown;
}

function readBody(
  body: unknown,
): { query: string; variables: Record<string, unknown> } | null {
  if (!body || typeof body !== "object") return null;
  const { query, variables } = body as GraphqlBody;
  if (typeof query !== "string" || query.trim() === "") return null;
  if (
    variables !== undefined &&
    (typeof variables !== "object" || variables === null)
  ) {
    return null;
  }
  return { query, variables: (variables as Record<string, unknown>) ?? {} };
}

export async function proxyGraphql(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { errors: [{ message: "Invalid JSON body" }] },
      { status: 400 },
    );
  }

  const body = readBody(raw);
  if (!body) {
    return NextResponse.json(
      { errors: [{ message: "A query string is required" }] },
      { status: 400 },
    );
  }
  if (!BROWSER_OPERATIONS.has(body.query)) {
    return NextResponse.json(
      { errors: [{ message: "This operation is not served here" }] },
      { status: 400 },
    );
  }
  const ip = visitorIp(request);

  try {
    const data = await graphqlRequest<Record<string, unknown>>(
      cmssy,
      body.query,
      body.variables,
      {
        public: true,
        retry: "interactive",
        headers: ip ? { [CLIENT_IP_HEADER_NAME]: ip } : undefined,
      },
      "browser-proxy",
    );
    return NextResponse.json({ data });
  } catch (error) {
    console.error("[cmssy-web] browser graphql proxy failed", error);
    return NextResponse.json(
      { errors: [{ message: "Upstream request failed" }] },
      { status: 502 },
    );
  }
}

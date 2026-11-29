import { describe, expect, it } from "vitest";
import { packageManagerVariants } from "./pm";

describe("packageManagerVariants", () => {
  it("maps npx, install, run and create", () => {
    const out = packageManagerVariants(
      "npx @cmssy/cli@latest init\nnpm install @cmssy/react --save-dev\nnpm install\nnpm run dev\nnpm create astro@latest",
    );
    expect(out?.pnpm).toBe(
      "pnpm dlx @cmssy/cli@latest init\npnpm add @cmssy/react -D\npnpm install\npnpm dev\npnpm create astro@latest",
    );
    expect(out?.bun).toBe(
      "bunx @cmssy/cli@latest init\nbun add @cmssy/react -D\nbun install\nbun run dev\nbun create astro@latest",
    );
    expect(out?.npm.startsWith("npx @cmssy")).toBe(true);
  });

  it("keeps lines that are not npm commands", () => {
    expect(packageManagerVariants("cd my-site && ls\nnpx foo")?.pnpm).toBe("cd my-site && ls\npnpm dlx foo");
  });

  it("leaves a block that already names another manager", () => {
    expect(packageManagerVariants("pnpm install\nnpx foo")).toBeNull();
  });

  it("leaves a block with no npm command", () => {
    expect(packageManagerVariants("git clone x\ncd x")).toBeNull();
  });
});

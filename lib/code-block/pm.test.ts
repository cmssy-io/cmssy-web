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
    expect(packageManagerVariants("npx foo\ncd x && pnpm dev")).toBeNull();
  });

  it("leaves a block with no npm command", () => {
    expect(packageManagerVariants("git clone x\ncd x")).toBeNull();
  });

  it("keeps a typed prompt", () => {
    expect(packageManagerVariants("$ npx foo init")?.bun).toBe("$ bunx foo init");
  });

  it("maps npm ci to a frozen install", () => {
    expect(packageManagerVariants("npm ci")?.pnpm).toBe("pnpm install --frozen-lockfile");
  });

  it("leaves a block with an npm command it cannot map", () => {
    expect(packageManagerVariants("npx foo\nnpm config set x y")).toBeNull();
  });

  it("maps each command of a compound line", () => {
    expect(packageManagerVariants("npx foo && npm run build")?.pnpm).toBe("pnpm dlx foo && pnpm build");
    expect(packageManagerVariants("cd x && npm install")?.bun).toBe("cd x && bun install");
  });

  it("leaves a compound line with an npm command it cannot map", () => {
    expect(packageManagerVariants("npx foo && npm config set x y")).toBeNull();
  });

  it("does not split on separators inside quotes", () => {
    expect(packageManagerVariants('npx foo "a && npm b"')?.pnpm).toBe('pnpm dlx foo "a && npm b"');
    expect(packageManagerVariants("npm run x -- 'a;b' && npm i")?.bun).toBe("bun run x -- 'a;b' && bun install");
  });
});

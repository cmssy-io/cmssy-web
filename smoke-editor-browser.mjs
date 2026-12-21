import { chromium } from "playwright";
import { CMSSY_EDIT_TOKEN_HEADER, mintCmssyEditToken } from "@cmssy/core";

const baseUrl = (process.env.SMOKE_BASE_URL ?? "").replace(/\/+$/, "");
const secret = process.env.CMSSY_DRAFT_SECRET;
const path = process.env.SMOKE_PATH ?? "/pricing";
const TIMEOUT_MS = 25_000;

if (!baseUrl) {
  console.error("SMOKE_BASE_URL is required (the deployment to probe)");
  process.exit(2);
}
if (!secret) {
  console.error(
    "CMSSY_DRAFT_SECRET is required.\n" +
      "It is the workspace's own draft secret - the same value the admin puts\n" +
      "in the preview URL. Without it the app serves the public page, and a\n" +
      "public page satisfies every liveness assertion this check could make.",
  );
  process.exit(2);
}

const editUrl = `${baseUrl}${path}?cmssyEdit=1&cmssySecret=${encodeURIComponent(secret)}`;
const publicUrl = `${baseUrl}${path}`;
const loaderPath = "/api/cmssy/block-data";

// CI can mount only the layout when the draft is empty. Exercise a local
// loader even then, without touching saved content or calling delivery.
async function checkLoader() {
  const response = await fetch(baseUrl + loaderPath, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      "content-type": "application/json",
      [CMSSY_EDIT_TOKEN_HEADER]: await mintCmssyEditToken(secret, { page: path }),
    },
    body: JSON.stringify({
      page: { slug: path },
      locale: "en",
      defaultLocale: "en",
      blocks: [{
        id: "smoke",
        type: "legal",
        content: { sections: [{ content: "<p>Loader check</p>" }] },
      }],
    }),
  });
  if (!response.ok || (await response.json()).data?.smoke?.sections?.[0] !== "<p>Loader check</p>") {
    throw new Error(`${loaderPath} did not resolve the legal block (HTTP ${response.status})`);
  }
}

async function open(browser, url) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const loaders = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === loaderPath && request.method() === "POST") {
      loaders.push(request);
    }
  });
  page.on("console", (message) => {
    const text = message.text();
    // The editor keeps stale loader data and warns if the route is missing.
    const loaderWarning =
      message.type() === "warning" && text.includes(loaderPath);
    if (text.includes("[cmssy]") && (message.type() === "error" || loaderWarning)) {
      consoleErrors.push(text.split("\n").slice(0, 2).join(" "));
    }
  });
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  const response = await page.goto(url, {
    waitUntil: "domcontentloaded",
    timeout: TIMEOUT_MS,
  });
  return { context, page, response, consoleErrors, pageErrors, loaders };
}

async function checkLiveLoaders(loaders) {
  for (const request of loaders) {
    const response = await request.response();
    if (!response?.ok()) throw new Error(`${loaderPath} failed (${response?.status() ?? "no response"})`);
    const result = await response.json();
    if (!result.data || Object.keys(result.errors ?? {}).length) {
      throw new Error(`${loaderPath} returned missing data or loader errors`);
    }
  }
}

async function revealsStuckAfterScroll(page) {
  return page.evaluate(async () => {
    const reveals = () => [...document.querySelectorAll("[data-reveal]")];
    const bottom = () =>
      document.documentElement.scrollHeight - window.innerHeight;
    for (let y = 0; y < bottom(); y += 500) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    window.scrollTo(0, bottom());
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const stuck = reveals().filter(
      (node) => Number.parseFloat(getComputedStyle(node).opacity) < 0.99,
    );
    return { total: reveals().length, stuck: stuck.length };
  });
}

function reportStuck(label, { total, stuck }, failures) {
  if (stuck > 0) {
    failures.push(
      `${label}: ${stuck}/${total} Reveal wrappers are still transparent after scrolling to the bottom - the content is mounted and invisible`,
    );
  }
}

async function probe(browser) {
  const failures = [];
  let blocks = 0;

  // The public page first: it says how many reveals this path is supposed to
  // have, which is what makes the edit assertion below non-vacuous without a
  // hardcoded list of animated pages.
  const pub = await open(browser, publicUrl);
  if ((await pub.page.locator("[data-cmssy-editor]").count()) > 0) {
    failures.push(
      `public ${path}: the editor is mounted without a secret (CMS-948)`,
    );
  }
  const publicBlocks = await pub.page.locator("[data-block-id]").count();
  const publicReveals = await revealsStuckAfterScroll(pub.page);
  reportStuck(`public ${path}`, publicReveals, failures);
  await pub.context.close();

  if (publicReveals.total === 0) {
    console.warn(
      `note: ${path} has no [data-reveal] node, so this run does not exercise the editor's motion providers`,
    );
  }

  const edit = await open(browser, editUrl);
  if (edit.response?.status() !== 200) {
    failures.push(`edit ${path}: expected 200, got ${edit.response?.status()}`);
  }

  // Server-rendered, so this only proves the request reached the edit route.
  // It is here to stop the check passing on a plain public page when the
  // secret or the rewrite is wrong - without it every assertion below is
  // satisfied by the public site.
  if ((await edit.page.locator("[data-cmssy-editor]").count()) === 0) {
    failures.push(
      `edit ${path}: not in edit mode - no data-cmssy-editor. Wrong secret, or the rewrite to /cmssy-edit did not happen`,
    );
  }

  // On the edit route the blocks are client-rendered: the served HTML carries
  // none. Seeing them in a browser is the one assertion that proves the client
  // bundle ran, which is what a fetch-based check cannot reach.
  try {
    await edit.page.waitForSelector("[data-block-id]", { timeout: TIMEOUT_MS });
    blocks = await edit.page.locator("[data-block-id]").count();
  } catch {
    failures.push(
      `edit ${path}: no block mounted within ${TIMEOUT_MS / 1000}s - the client bundle did not render the page`,
    );
  }

  if (blocks > 0) {
    const editReveals = await revealsStuckAfterScroll(edit.page);
    reportStuck(`edit ${path}`, editReveals, failures);
    if (blocks < publicBlocks) {
      console.warn(
        `note: edit ${path} mounted ${blocks} of the public page's ${publicBlocks} blocks - the draft read returned no page, so this run does not exercise the editor's motion providers`,
      );
    } else if (publicReveals.total > 0 && editReveals.total === 0) {
      failures.push(
        `edit ${path}: the public page has ${publicReveals.total} Reveal wrappers and the editor has none - the editor is not rendering the same tree`,
      );
    }
  }

  let deadline;
  try {
    await Promise.race([
      checkLiveLoaders(edit.loaders),
      new Promise((_, reject) => {
        deadline = setTimeout(() => reject(new Error("block data timed out")), TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    failures.push(`edit ${path}: ${error.message}`);
  } finally {
    clearTimeout(deadline);
  }
  for (const error of edit.consoleErrors) failures.push(`console: ${error}`);
  for (const error of edit.pageErrors) failures.push(`uncaught: ${error}`);
  await edit.context.close();

  return { failures, blocks };
}

await checkLoader();
const browser = await chromium.launch();
let result;
try {
  result = await probe(browser);
  if (result.failures.length > 0) {
    console.warn("first attempt failed, retrying once");
    result = await probe(browser);
  }
} finally {
  await browser.close();
}

if (result.failures.length > 0) {
  console.error(`EDITOR BROKEN on ${baseUrl}${path}`);
  for (const failure of result.failures) console.error(`  - ${failure}`);
  console.error(
    "\nA healthy HTML response proves nothing here: cmssy-io/cmssy-web#152\n" +
      "shipped a page whose markup was correct and whose client bundle threw,\n" +
      "and the fetch-based check passed while the editor sat blank.",
  );
  process.exit(1);
}

console.log(`EDITOR OK on ${baseUrl}${path} (${result.blocks} blocks mounted)`);

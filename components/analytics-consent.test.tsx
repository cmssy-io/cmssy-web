import { afterEach, expect, it, vi } from "vitest";
import { setConsent, useConsent } from "./consent";
import { PostHogAnalytics } from "./posthog-analytics";

const hooks = vi.hoisted(() => ({ subscribe: vi.fn() }));

vi.mock("react", () => ({
  useEffect: (run: () => void) => run(),
  useSyncExternalStore: (subscribe: unknown, read: () => string) => {
    hooks.subscribe(subscribe);
    return read();
  },
}));
vi.mock("@/lib/posthog-client", () => ({
  loadPostHog: async () => null,
  loadedPostHog: () => ({ get_distinct_id: () => "visitor" }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function browser() {
  const page = new EventTarget();
  const gtag = vi.fn();
  vi.stubGlobal("document", Object.assign(page, { cookie: "cmssy_consent=granted" }));
  vi.stubGlobal("window", Object.assign(new EventTarget(), { gtag }));
  vi.stubGlobal("location", new URL("https://web.test/pl"));
  vi.stubGlobal("localStorage", {});
  vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-TEST");
  return gtag;
}

it("disables an already loaded GA tag before a denial update and allows fresh consent", () => {
  const gtag = browser();
  const states: unknown[] = [];
  gtag.mockImplementation(() => states.push(Reflect.get(window, "ga-disable-G-TEST")));
  setConsent("denied");
  setConsent("granted");
  expect(states).toEqual([true, false]);
});

it("checks current consent on signup clicks even before the listener remounts", () => {
  const gtag = browser();
  class Link extends EventTarget {
    href = "https://app.test/signup";
    closest() { return this; }
    getAttribute() { return this.href; }
  }
  vi.stubGlobal("Element", Link);
  vi.stubGlobal("HTMLAnchorElement", Link);
  const a = new Link();
  const click = () => {
    const event = new Event("click");
    Object.defineProperty(event, "target", { value: a });
    document.dispatchEvent(event);
  };
  PostHogAnalytics({ appUrl: "https://app.test" });
  click();
  expect(a.href).toContain("ph_distinct_id=visitor");
  expect(gtag).toHaveBeenCalledWith("event", "start_signup", expect.anything());
  document.cookie = "cmssy_consent=denied";
  click();
  expect(a.href).toBe("https://app.test/signup");
  expect(gtag).toHaveBeenCalledTimes(1);
});

it("rechecks a withdrawal in another tab without trusting a broadcast payload", () => {
  const gtag = browser();
  const postMessage = vi.fn();
  const close = vi.fn();
  const channel = new EventTarget();
  vi.stubGlobal("BroadcastChannel", class {
    constructor() { return Object.assign(channel, { postMessage, close }); }
  });
  useConsent();
  const update = vi.fn();
  const unsubscribe = hooks.subscribe.mock.lastCall![0](update);
  try {
    setConsent("granted");
    expect(postMessage).toHaveBeenCalledOnce();
    document.cookie = "cmssy_consent=denied";
    channel.dispatchEvent(new MessageEvent("message", { data: "granted" }));
    expect(Reflect.get(window, "ga-disable-G-TEST")).toBe(true);
    expect(gtag).toHaveBeenLastCalledWith("consent", "update", { analytics_storage: "denied" });
    expect(postMessage).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledTimes(2);
  } finally {
    unsubscribe();
  }
  expect(close).toHaveBeenCalledOnce();
});

it.each(["granted", "denied"] as const)(
  "applies a cross-tab %s choice made between initial render and subscription",
  (choice) => {
    const gtag = browser();
    vi.stubGlobal("BroadcastChannel", undefined);
    const granted = choice === "granted";
    document.cookie = `cmssy_consent=${granted ? "denied" : "granted"}`;
    useConsent();
    document.cookie = `cmssy_consent=${choice}`;
    const unsubscribe = hooks.subscribe.mock.lastCall![0](vi.fn());
    try {
      expect(Reflect.get(window, "ga-disable-G-TEST")).toBe(!granted);
      expect(gtag).toHaveBeenLastCalledWith("consent", "update", {
        analytics_storage: choice,
      });
      window.dispatchEvent(new Event("focus"));
      expect(gtag).toHaveBeenCalledOnce();
      document.cookie = `cmssy_consent=${granted ? "denied" : "granted"}`;
      window.dispatchEvent(new Event("pageshow"));
      expect(Reflect.get(window, "ga-disable-G-TEST")).toBe(granted);
    } finally {
      unsubscribe();
    }
  },
);

it("keeps shared cookies and storage untouched until an explicit denial", () => {
  const gtag = browser();
  const removeItem = vi.fn();
  vi.stubGlobal("localStorage", { ph_test: "shared", removeItem });
  vi.stubGlobal("location", new URL("https://www.web.test/"));
  const write = vi.fn();
  let cookies = "_ga=shared";
  Object.defineProperty(document, "cookie", { get: () => cookies, set: write });
  useConsent();
  const unsubscribe = hooks.subscribe.mock.lastCall![0](vi.fn());
  try {
    expect(Reflect.get(window, "ga-disable-G-TEST")).toBe(true);
    expect(gtag).toHaveBeenLastCalledWith("consent", "update", { analytics_storage: "denied" });
    expect(write).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    cookies += "; cmssy_consent=denied";
    window.dispatchEvent(new Event("focus"));
    expect(write).toHaveBeenCalledWith("_ga=; Path=/; Domain=web.test; Max-Age=0");
    expect(removeItem).toHaveBeenCalledWith("ph_test");
  } finally {
    unsubscribe();
  }
});

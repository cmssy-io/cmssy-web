import { afterEach, expect, it, vi } from "vitest";
import { setConsent } from "./consent";
import { PostHogAnalytics } from "./posthog-analytics";

vi.mock("react", () => ({
  useEffect: (run: () => void) => run(),
  useSyncExternalStore: (_: unknown, read: () => string) => read(),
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
  vi.stubGlobal("window", { gtag });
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

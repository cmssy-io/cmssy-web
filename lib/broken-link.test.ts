import { expect, it } from "vitest";
import { reportHref, reportMessage } from "./broken-link";

const origin = "https://www.cmssy.com";

it("preserves the localized path and excludes query and fragment", () => {
  const link = reportHref("/contact", "/pl/za%C5%BC?preview=example#part");
  expect(link).toBe("/contact#broken-link=%2Fpl%2Fza%25C5%25BC");
  expect(reportMessage(link.slice(link.indexOf("#")), origin)).toBe("404 - https://www.cmssy.com/pl/za%C5%BC\n\n");
});

it("leaves external links and other form actions alone", () => {
  expect(reportHref("/contact#services","/gone")).toBe("/contact#services");
  expect(reportHref("https://example.com","/gone")).toBe("https://example.com");
  expect(reportMessage("#services",origin)).toBe("");
});

it.each(["%", "//example.com", "/\\example.com", "/page?code=1", "/invalid\ntext"])("ignores invalid paths %s", path => {
  expect(reportMessage("#broken-link="+encodeURIComponent(path),origin)).toBe("");
});

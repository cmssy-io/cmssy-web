import { expect, it } from "vitest";
import { matchesHelp, words } from "./search";

it("matches editor locks without including editor blocks", () => {
  const query = words("Editor lock");
  expect(matchesHelp("The editor is locked.", query)).toBe(true);
  expect(matchesHelp("Create a block in the editor", query)).toBe(false);
});

it("handles Polish accents, punctuation and partial words", () => {
  expect(matchesHelp("Treści i języki", words("jezyk tresci?"))).toBe(true);
  expect(matchesHelp("content.changed", words("changed"))).toBe(true);
});

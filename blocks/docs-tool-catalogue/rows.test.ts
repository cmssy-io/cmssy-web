import { describe, expect, it } from "vitest";
import { catalogueRows, filterRows, splitDescription } from "./rows";

describe("catalogueRows", () => {
  it("orders the tools by name, whatever order they were written in", () => {
    const rows = catalogueRows([
      { name: "publish_page", permission: "pages:publish" },
      { name: "add_block_to_page", permission: "pages:edit" },
      { name: "list_models", permission: "models:view" },
    ]);

    expect(rows.map((row) => row.name)).toEqual([
      "add_block_to_page",
      "list_models",
      "publish_page",
    ]);
  });

  it("keeps a tool that requires no permission", () => {
    const rows = catalogueRows([
      { name: "get_workspace_info", description: "Reads the workspace." },
    ]);

    expect(rows).toEqual([
      {
        name: "get_workspace_info",
        permission: "",
        summary: "Reads the workspace.",
        details: "",
      },
    ]);
  });

  it("drops a row the generator left without a name", () => {
    expect(
      catalogueRows([
        { name: "", permission: "pages:view" },
        { name: "   " },
        { permission: "pages:view" },
        { name: "get_page" },
      ]).map((row) => row.name),
    ).toEqual(["get_page"]);
  });

  it("trims what it renders, so a stray newline cannot break a cell", () => {
    expect(
      catalogueRows([
        { name: " get_page\n", permission: " pages:view ", description: " x " },
      ]),
    ).toEqual([
      {
        name: "get_page",
        permission: "pages:view",
        summary: "x",
        details: "",
      },
    ]);
  });

  it("renders nothing when the block has no rows yet", () => {
    expect(catalogueRows(undefined)).toEqual([]);
    expect(catalogueRows([])).toEqual([]);
  });
});

describe("splitDescription", () => {
  it("keeps the first sentence for people and the rest for agents", () => {
    expect(splitDescription("Add a block. Pass layoutRegion. Done.")).toEqual({
      summary: "Add a block.",
      details: "Pass layoutRegion. Done.",
    });
  });

  it("ends a sentence at a question or exclamation mark too", () => {
    expect(splitDescription("Ready? Then go.")).toEqual({
      summary: "Ready?",
      details: "Then go.",
    });
  });

  it("does not split at an abbreviation or inside a token", () => {
    expect(splitDescription("Point at a host, e.g. my.site now")).toEqual({
      summary: "Point at a host, e.g. my.site now",
      details: "",
    });
  });
});

describe("filterRows", () => {
  const rows = catalogueRows([
    { name: "get_page", permission: "pages:view", description: "Read a page. Includes layout." },
    { name: "move_media", permission: "media:view, media:delete" },
    { name: "get_info" },
  ]);
  it("finds terms across names and details", () => {
    expect(filterRows(rows, " Layout   GET ", "pages:view").map(r => r.name)).toEqual(["get_page"]);
  });
  it("ranks exact and partial names ahead of mentions in other tools", () => {
    const tools = catalogueRows([
      { name: "create_page", description: "Use publish_page afterwards." },
      { name: "unpublish_page" },
      { name: "publish_page" },
    ]);
    expect(filterRows(tools, "PUBLISH_PAGE", "").map(row => row.name)).toEqual([
      "publish_page", "unpublish_page", "create_page",
    ]);
  });
  it("matches individual permissions exactly", () => {
    expect(filterRows(rows, "", "media:delete")).toHaveLength(1);
    expect(filterRows(rows, "", "media")).toHaveLength(0);
    expect(filterRows(rows, "page", "media:view")).toHaveLength(0);
  });
  it("distinguishes all from no permission", () => {
    expect(filterRows(rows, "", "")).toEqual(rows);
    expect(filterRows(rows, "", "-").map(r => r.name)).toEqual(["get_info"]);
  });
});

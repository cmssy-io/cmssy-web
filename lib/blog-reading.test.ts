import { describe, expect, it } from "vitest";
import { splitByline } from "./split-byline";
import { readingFor } from "./blog-reading";

const pages = ["a","b","c"].map(id => ({
  id, pageType:"post", fullSlug:"/blog/"+id, displayName:{en:id,pl:id.toUpperCase()},
}));
const hero = {content:{en:{title:"Title"},pl:{title:"Tytuł"}}};
const index = {content:{pl:{
  covers:[{article:{slug:"/blog/a"},cover:"A book"}],
  picks:[{article:{slug:"/blog/c"},cover:"C",title:"Trzeci",palette:"blue"}],
  topics:[{pages:["/blog/a", "/blog/hidden", "/blog/c"],palette:"mint"}],
  nextLabel:"Dalej",
}}};
describe("article context", () => {
  it("uses the current language and skips unpublished topic entries", () => {
    const result = readingFor("/blog/a",hero,index,pages,undefined,"pl","en");
    expect(result.title).toBe("Tytuł");
    expect(result.palette).toBe("mint");
    expect(result.cover).toBe("A book");
    expect(result.next).toEqual({slug:"/blog/c",title:"Trzeci",label:"Dalej",cover:"C",palette:"blue"});
  });
  it("uses the featured cover and wraps within the topic", () => {
    const result = readingFor("/blog/c",hero,index,pages,undefined,"pl","en");
    expect(result.cover).toBe("C");
    expect(result.palette).toBe("blue");
    expect(result.next?.title).toBe("A");
  });
  it("never links to itself or an unrelated page type", () => {
    expect(readingFor("/blog/a",hero,undefined,[pages[0],{...pages[1],pageType:"page"}],undefined,"en","en").next).toBeUndefined();
  });
});

describe("article metadata", () => {
  it.each([["Last verified: November 2026","By Alex"],["Ostatnia weryfikacja: listopad 2026","Autor: Alex"]])("retains %s", (verification, by) => {
    const body = "<p>Body</p>";
    expect(splitByline(`<p>${verification} · ${by}</p>${body}`,"Alex")).toEqual({verification,body});
  });
  it("preserves other contributors and body paragraphs", () => {
    const html = "<p>Last verified: Nov 2026 · By Sam</p><p>Last verified: Nov 2026 · By Alex</p>";
    expect(splitByline(html,"Alex").body).toBe(html);
  });
});

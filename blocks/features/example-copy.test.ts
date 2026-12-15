import { expect, it } from "vitest";
import { exampleCopy, featureContext, translatedCovers, type Feature } from "./example-copy";

function card(title: string): Feature {
  return { title, description: "", demo: "languages", languages: { title } };
}
const page = [{
  type: "features",
  content: {
    en: { features: [card("Japan")] },
    pl: { features: [{ demo: "forms" }, card("Japonia")] },
    de: { features: [card("Japan DE")] },
  },
}];
const enabled = ["en", "pl"];
const context = {
  locale: { current: "pl", default: "en", enabled },
  isPreview: true,
  app: featureContext(page, enabled),
};

it("uses the current draft and only enabled translations, independent of card order", () => {
  const covers = translatedCovers(card("Nowy tytuł"), context);
  expect(covers.map(item => [item.code, item.title])).toEqual([["en","Japan"],["pl","Nowy tytuł"]]);
  expect(JSON.stringify(context.app)).not.toContain("Japan DE");
});
it("omits missing translations and inactive blocks", () => {
  expect(featureContext([{ ...page[0], isActive: false }], enabled)).toEqual({});
  expect(translatedCovers(card("Japonia"), { ...context, app: {} })).toHaveLength(1);
});
it("keeps each product price and sample reply with its own item", () => {
  const copy = exampleCopy({
    ...card("Cart"), demo: "commerce",
    commerce: { products: [{ name: "One", price: 10 }, { name: "Two", price: 15 }] },
    forms: { options: [{topic: "Quote", message: "How much?"}] },
  }, context);
  expect(copy.productPrices).toEqual([10, 15]);
  expect(copy.suggestions).toEqual(["How much?"]);
});

it("keeps product images with their rows and uses the active cover from Media", () => {
  const image = (name: string) => ({ id: name, visibility: "public" as const, type: "image" as const, url: "https://assets.cmssy.io/" + name });
  const copy = exampleCopy({
    ...card("Cart"), demo: "commerce",
    commerce: { products: [{ name: "One", image: image("one") }, { name: "Two", image: image("two") }] },
  }, context);
  expect(copy.images).toEqual([image("one").url, image("two").url]);
  const covers = translatedCovers({
    ...card("Nowa"), languages: { title: "Nowa", coverImage: image("new") },
  }, context);
  expect(covers.find(c => c.code === "pl")?.image).toBe(image("new").url);
  expect(covers.find(c => c.code === "en")?.image).toBeUndefined();
});

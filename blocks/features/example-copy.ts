import type { BlockProps } from "@cmssy/react";
import type { featuresProps } from "./block";

export function exampleCopy(content: BlockProps<typeof featuresProps>["content"]) {
  return {
    city: content.exampleCity ?? "",
    sky: content.exampleSky ?? "",
    house: content.exampleHouse ?? "",
    sand: content.exampleSand ?? "",
    current: content.exampleCurrent ?? "",
    cityLabel: content.exampleCityLabel ?? "",
    houseLabel: content.exampleHouseLabel ?? "",
    restore: content.exampleRestore ?? "",
    names: (content.exampleNames ?? "").split(/\r?\n/).slice(0, 2),
    decrease: content.exampleDecrease ?? "",
    increase: content.exampleIncrease ?? "",
    total: content.exampleTotal ?? "",
    topics: (content.exampleTopics ?? "").split(/\r?\n/).slice(0, 3),
    suggestions: (content.exampleSuggestions ?? "").split(/\r?\n/).slice(0, 3),
    receipt: content.exampleReceipt ?? "",
    topic: content.exampleTopic ?? "",
    test: content.exampleTest ?? "",
    message: content.exampleMessage ?? "",
    again: content.exampleAgain ?? "",
    send: content.exampleSend ?? "",
    ready: content.exampleReady ?? "",
    simulate: content.exampleSimulate ?? "",
    editor: content.exampleEditor ?? "",
    publisher: content.examplePublisher ?? "",
    rights: (content.exampleRights ?? "").split(/\r?\n/).slice(0, 2),
    team: content.exampleTeam ?? "",
    language: content.exampleLanguage ?? "",
    productPrices: (content.exampleProductPrices ?? "").split(/\r?\n/).slice(0, 2),
    sizes: (content.exampleSizes ?? "").split(/\r?\n/).slice(0, 2),
    currency: content.exampleCurrency ?? "",
    people: (content.examplePeople ?? "").split(/\r?\n/).slice(0, 2),
    magazine: content.exampleMagazine ?? "",
    travel: content.travelExamples ?? [],
  };
}

export type ExampleCopy = ReturnType<typeof exampleCopy>;

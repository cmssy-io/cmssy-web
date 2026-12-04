import { describe, expect, it } from "vitest";
import { buildSceneLabels, playableScene } from "./types";

describe("buildSceneLabels", () => {
  it("invents no content when the block stores none", () => {
    const labels = buildSceneLabels({});

    expect(labels.steps).toEqual([]);
    expect(labels.variants).toEqual([]);
    expect(labels.modelFields).toEqual([]);
    expect(labels.siteNav).toEqual([]);
    expect(labels.adminNav).toEqual([]);
    expect(labels.siteBrand).toBe("");
    expect(labels.siteHeadline).toBe("");
    expect(labels.agentName).toBe("");
    expect(labels.composerPlaceholder).toBe("");
  });

  it("keeps only the stored steps that can play", () => {
    const labels = buildSceneLabels({
      steps: [
        { prompt: "Bolder headline", target: "headline", text: "New" },
        { prompt: "No value", target: "headline" },
      ],
    });

    expect(labels.steps.map((s) => s.prompt)).toEqual(["Bolder headline"]);
  });
});

describe("discount steps", () => {
  const discount = {
    prompt: "Add a 10% launch code",
    target: "discount",
    text: "10% off · ORBIT10",
    discountCode: "ORBIT10",
    discountValue: "10% off",
    tool: "create_discount + update_block_content",
  };

  it("keeps the code and value a stored discount step names", () => {
    const [step] = buildSceneLabels({ steps: [discount] }).steps;

    expect(step.target).toBe("discount");
    expect(step.text).toBe("10% off · ORBIT10");
    expect(step.discount).toEqual({ code: "ORBIT10", value: "10% off" });
    expect(step.tools).toEqual(["create_discount", "update_block_content"]);
  });

  it("drops a discount step missing the product label, the code or the value", () => {
    const labels = buildSceneLabels({
      steps: [
        { ...discount, text: "" },
        { ...discount, discountCode: "" },
        { ...discount, discountValue: "" },
      ],
    });

    expect(labels.steps).toEqual([]);
  });

  it("gives other steps no discount", () => {
    const [step] = buildSceneLabels({
      steps: [{ prompt: "Bolder headline", target: "headline", text: "New" }],
    }).steps;

    expect(step.discount).toBeNull();
  });
});

describe("playableScene", () => {
  const step = { prompt: "Bolder headline", target: "headline", text: "New" };

  it("has no scene without a step that can play", () => {
    expect(playableScene({})).toBeNull();
    expect(playableScene({ steps: [{ prompt: "No value" }] })).toBeNull();
  });

  it("hides the scene only on an explicit false", () => {
    expect(playableScene({ steps: [step], showScene: false })).toBeNull();
    expect(playableScene({ steps: [step] })?.steps).toHaveLength(1);
    expect(
      playableScene({ steps: [step], showScene: null })?.steps,
    ).toHaveLength(1);
  });
});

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

describe("order steps", () => {
  const order = {
    prompt: "Refund #1042",
    target: "order",
    text: "10% off with ORBIT10",
    orderTitle: "Order #1042",
    orderLine: "1 item",
    orderBefore: "Paid",
    orderAfter: "Refunded",
    discountCode: "ORBIT10",
    discountValue: "-10%",
    tool: "refund_order + create_discount + update_block_content",
  };

  it("keeps the order and discount a stored order step names", () => {
    const [step] = buildSceneLabels({ steps: [order] }).steps;

    expect(step.target).toBe("order");
    expect(step.order).toEqual({
      title: "Order #1042",
      line: "1 item",
      before: "Paid",
      after: "Refunded",
      discountCode: "ORBIT10",
      discountValue: "-10%",
    });
    expect(step.tools).toEqual([
      "refund_order",
      "create_discount",
      "update_block_content",
    ]);
  });

  it("drops an order step missing the headline or any order field", () => {
    const labels = buildSceneLabels({
      steps: [
        { ...order, text: "" },
        { ...order, orderTitle: "" },
        { ...order, orderLine: "" },
        { ...order, orderBefore: "" },
        { ...order, orderAfter: "" },
        { ...order, discountCode: "" },
        { ...order, discountValue: "" },
      ],
    });

    expect(labels.steps).toEqual([]);
  });

  it("gives other steps no order", () => {
    const [step] = buildSceneLabels({
      steps: [{ prompt: "Bolder headline", target: "headline", text: "New" }],
    }).steps;

    expect(step.order).toBeNull();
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

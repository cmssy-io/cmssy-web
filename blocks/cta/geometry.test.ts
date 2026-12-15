import { expect, it } from "vitest";
import { solid } from "./geometry";

it("keeps the docked faces coplanar and the clearance equal on both axes", () => {
  const body = solid(false);
  const piece = solid(true);
  for (const mesh of [body, piece]) {
    mesh.computeBoundingBox();
    const normals = mesh.getAttribute("normal");
    for (let i = 0; i < normals.count; i++) {
      const length = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
      if (Math.abs(length-1) > 1e-5) throw Error("Invalid surface normal");
    }
  }
  expect(piece.boundingBox!.max.equals(body.boundingBox!.max)).toBe(true);
  expect(piece.boundingBox!.min.z).toEqual(body.boundingBox!.min.z);
  const edge = body.getAttribute("position");
  const groove = [];
  for (let i = 0; i < edge.count; i++) {
    if (edge.getY(i) > .72) groove.push(edge.getX(i));
  }
  expect(piece.boundingBox!.min.x - Math.max(...groove)).toBeCloseTo(.028, 5);
  expect(piece.boundingBox!.min.y).toEqual(piece.boundingBox!.min.x);
  body.dispose();
  piece.dispose();
});

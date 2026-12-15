import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";

const half = 1.53;
const cut = .49;
const gap = .028;
const outer = .49;
const joint = .105;
const inner = .165;
const bevel = .058;
const depth = 1.08;

// Circular corners in counter-clockwise order. Negative sweeps round the
// inside of the socket. The mating arc shares its center with the socket.
type Arc = [x: number, y: number, radius: number, quarter: number, reverse?: boolean];
const c = cut + gap;
const h = half - outer;
const base: Arc[] = [
  [h, -h, outer, -1],
  [half - joint, cut - joint, joint, 0],
  [cut + inner, cut + inner, inner, 3, true],
  [cut - joint, half - joint, joint, 0],
  [-h, h, outer, 1],
  [-h, -h, outer, 2],
];
const cap: Arc[] = [
  [half - joint, c + joint, joint, -1],
  [h, h, outer, 0],
  [c + joint, half - joint, joint, 1],
  [cut + inner, cut + inner, inner - gap, 2],
];

export function solid(blue: boolean) {
  const edge = (blue ? cap : base).flatMap(([x,y,r,start,reverse]) => {
    const sign = reverse ? -1 : 1;
    const steps = r > .2 ? 28 : 12;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const angle = (start + sign * i / steps) * Math.PI / 2;
      const nx = Math.cos(angle) * sign;
      const ny = Math.sin(angle) * sign;
      return { x: x + sign*r*nx, y: y + sign*r*ny, nx, ny };
    });
  });
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const count = edge.length;
  // Sweep a quarter circle around both rims with exact tangent normals.
  for (const side of [-1, 1]) {
    const face: Vector2[] = [];
    for (let step = 0; step <= 10; step++) {
      const angle = (side === -1 ? 10 - step : step) * Math.PI / 20;
      const radial = Math.cos(angle);
      const axial = side * Math.sin(angle);
      const inset = bevel * (1 - radial);
      const z = side * (depth / 2 - bevel) + axial * bevel;
      const offset = positions.length / 3;
      edge.forEach(({x, y, nx, ny}, i) => {
        const px = x - nx * inset;
        const py = y - ny * inset;
        positions.push(px, py, z);
        normals.push(nx * radial, ny * radial, axial);
        if (offset > 0) {
          const a = offset + i;
          const b = offset + (i + 1) % count;
          indices.push(a-count, b-count, a, b-count, b, a);
        }
        if (side === -1 ? step === 0 : step === 10) face.push(new Vector2(px, py));
      });
      if (face.length) {
        for (const [a,b,c] of ShapeUtils.triangulateShape(face, [])) {
          indices.push(offset+a, offset+(side === 1 ? b : c), offset+(side === 1 ? c : b));
        }
        face.length = 0;
      }
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute("position", new Float32BufferAttribute(positions, 3));
  mesh.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  mesh.setIndex(indices);
  return mesh;
}

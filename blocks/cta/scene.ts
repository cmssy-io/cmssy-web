import { Group, Mesh, OrthographicCamera, Scene, ShaderMaterial, Vector2, WebGLRenderer } from "three";
import { solid } from "./geometry";
import { fragmentShader, vertexShader } from "./lighting";

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x*x*(3-2*x);
}

export function mount(canvas: HTMLCanvasElement, section: HTMLElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.7, 2.7, 2.55, -2.55, .1, 30);
  camera.position.z = 8;
  const logo = new Group();
  logo.scale.setScalar(.955);
  scene.add(logo);
  const offset = new Vector2();
  const pulse = { value: 0 };
  const meshes = [false, true].map(blue => {
    const mesh = new Mesh(solid(blue), new ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: { blue: { value: blue }, offset: { value: offset }, pulse },
    }));
    logo.add(mesh);
    return mesh;
  });

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const aim = new Vector2();
  const pointer = new Vector2();
  let frame = 0;
  let start = 0;
  let last = 0;
  let visible = false;

  function draw(now: number) {
    if (!start) start = now;
    const t = reduced.matches ? 3 : (now - start) / 1000;
    if (!reduced.matches && t > 3 && now-last < 31 && pointer.distanceToSquared(aim) < .00001) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min(.1, (now-last)/1000);
    last = now;
    pointer.lerp(aim, 1-Math.exp(-7*dt));
    const enter = 1-smooth(t/.85);
    const lift = smooth((t-1.72)/.86);
    const hover = reduced.matches ? 0 : .045*Math.sin((t-2.58)*1.48)*lift;
    // Align along X first. Both parts remain in the same local XY plane.
    offset.set(.35*(1-smooth(t/.72)) + .35*lift,
      .8*(1-smooth((t-.52)/.74)) + .8*lift + hover);
    pulse.value = smooth((t-1.18)/.12)*(1-smooth((t-1.3)/.38));
    meshes[1].position.set(offset.x, offset.y, 0);
    logo.position.set(-.06, -.31-.16*enter+.21*smooth((t-.55)/.75)*(1-lift), 0);
    logo.rotation.set(.31+.13*pointer.y, .51+.23*pointer.x-.22*enter, .12-.09*enter, "ZXY");
    renderer.render(scene, camera);
    if (!canvas.dataset.rendered) canvas.dataset.rendered = "true";
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!visible || document.hidden || gl?.isContextLost()) return;
    if (reduced.matches) pointer.set(0, 0);
    frame = requestAnimationFrame(draw);
  }
  function resize() {
    const scale = Math.min(2, window.devicePixelRatio);
    renderer.setSize(canvas.clientWidth*scale, canvas.clientHeight*scale, false);
    sync();
  }
  function move(event: PointerEvent) {
    if (event.pointerType === "touch" || reduced.matches || !visible) return;
    const rect = section.getBoundingClientRect();
    aim.set((event.clientX-rect.left)/rect.width-.5, (event.clientY-rect.top)/rect.height-.5);
  }
  function reset() { aim.set(0,0); }
  function lost() { delete canvas.dataset.rendered; cancelAnimationFrame(frame); }
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .35;
    if (!entry.isIntersecting) { start = 0; reset(); pointer.set(0,0); }
    sync();
  }, { threshold: [0,.35] });
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  viewport.observe(canvas);
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  section.addEventListener("pointermove", move);
  section.addEventListener("pointerleave", reset);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", sync);
  return () => {
    cancelAnimationFrame(frame);
    viewport.disconnect();
    size.disconnect();
    reduced.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    section.removeEventListener("pointermove", move);
    section.removeEventListener("pointerleave", reset);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", sync);
    meshes.forEach(mesh => { mesh.geometry.dispose(); mesh.material.dispose(); });
    renderer.dispose();
  };
}

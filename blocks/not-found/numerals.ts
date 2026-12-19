import {
  ExtrudeGeometry, Group, Mesh, OrthographicCamera, Path, Scene, Shape,
  ShaderMaterial, Vector2, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

function roundedRect(path: Path, w: number, h: number, r: number) {
  path.moveTo(-w+r,-h);
  path.lineTo(w-r,-h);
  path.absarc(w-r,-h+r,r,-Math.PI/2,0,false);
  path.lineTo(w,h-r);
  path.absarc(w-r,h-r,r,0,Math.PI/2,false);
  path.lineTo(-w+r,h);
  path.absarc(-w+r,h-r,r,Math.PI/2,Math.PI,false);
  path.lineTo(-w,-h+r);
  path.absarc(-w+r,-h+r,r,Math.PI,Math.PI*1.5,false);
}

function digit(zero: boolean) {
  const shape = new Shape();
  const hole = new Path();
  if (zero) {
    roundedRect(shape,1.04,1.25,.78);
    roundedRect(hole,.56,.78,.36);
  } else {
    shape.moveTo(.27,1.25);
    shape.lineTo(.72,1.25);
    shape.quadraticCurveTo(.83,1.25,.83,1.14);
    shape.lineTo(.83,-.25);
    shape.lineTo(1,-.25);
    shape.quadraticCurveTo(1.09,-.25,1.09,-.34);
    shape.lineTo(1.09,-.67);
    shape.quadraticCurveTo(1.09,-.76,1,-.76);
    shape.lineTo(.83,-.76);
    shape.lineTo(.83,-1.15);
    shape.quadraticCurveTo(.83,-1.25,.73,-1.25);
    shape.lineTo(.32,-1.25);
    shape.quadraticCurveTo(.22,-1.25,.22,-1.15);
    shape.lineTo(.22,-.76);
    shape.lineTo(-.93,-.76);
    shape.quadraticCurveTo(-1.06,-.76,-1.06,-.63);
    shape.lineTo(-1.06,-.35);
    shape.quadraticCurveTo(-1.06,-.26,-.98,-.16);
    shape.lineTo(.07,1.15);
    shape.quadraticCurveTo(.15,1.25,.27,1.25);
    hole.moveTo(.23,.64);
    hole.lineTo(-.46,-.25);
    hole.lineTo(.23,-.25);
    hole.closePath();
  }
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, {
    depth:.48, bevelSize:.052, bevelThickness:.052, bevelSegments:8,curveSegments:18,
  });
  geometry.center();
  return geometry;
}

function finish(blue: boolean) {
  return new ShaderMaterial({
    uniforms:{blue:{value:blue}},
    vertexShader:`
      varying vec3 n;
      varying vec3 p;
      void main(){
        n=normalMatrix*normal;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec3 p;
      uniform bool blue;
      void main(){
        vec3 N=normalize(n);
        vec3 R=reflect(vec3(0.,0.,-1.),N);
        float h=clamp(.52+.35*p.y-.13*p.x,0.,1.);
        float key=max(0.,dot(N,normalize(vec3(-.25,.78,.63))));
        float face=smoothstep(.22,.88,N.z);
        vec3 ice=mix(vec3(.54,.70,.9),vec3(1.),h);
        vec3 azure=mix(vec3(.01,.19,.66),vec3(.015,.84,1.),h);
        vec3 c=(blue?azure:ice)*(.42+.47*face+.34*key);
        c+=vec3(.6,.9,1.)*(.54*pow(max(0.,dot(R,normalize(vec3(-.9,.45,.12)))),18.)+.31*pow(1.-max(0.,N.z),4.));
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

function model(){
  const group = new Group();
  const left = new Mesh(digit(false),finish(false));
  const right = left.clone();
  const center = new Mesh(digit(true),finish(true));
  const cube = new Mesh(new RoundedBoxGeometry(.49,.49,.49,5,.095),finish(false));
  const chip = new Mesh(new RoundedBoxGeometry(.36,.36,.36,5,.075),finish(true));
  const other = chip.clone();
  group.add(left,center,right,cube,chip,other);
  return {group,left,right,center,cube,chip,other};
}

export function mount(canvas: HTMLCanvasElement, section: HTMLElement) {
  const gl = canvas.getContext("webgl2", { alpha:true, antialias:true, powerPreference:"low-power" });
  if (!gl) return;
  const renderer = new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene = new Scene();
  const camera = new OrthographicCamera(-5,5,2,-2,.1,20);
  camera.position.z = 6;
  const {group,left,right,center,cube,chip,other} = model();
  scene.add(group);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const aim = new Vector2();
  const pointer = new Vector2();
  let frame = 0, last = 0, elapsed = 0;
  let visible = false;


  function draw(now: number) {
    if (!reduced.matches && now-last < 31 && pointer.distanceToSquared(aim)<.00001) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = last ? Math.min(.1,(now-last)/1000) : 0;
    last = now;
    elapsed += dt;
    pointer.lerp(aim,1-Math.exp(-6*dt));
    const t = reduced.matches ? 0 : elapsed;
    const drift = Math.sin(t*1.35);
    const orbit = t*1.1;
    group.rotation.set(.14+.24*pointer.y,-.11+.28*pointer.x,0);
    left.position.set(-2.61,.11*drift,.04);
    right.position.set(2.61,-.11*drift,.04);
    left.rotation.set(.07,-.19,.085+.045*drift);
    right.rotation.set(.04,.32,-.085+.045*drift);
    center.rotation.set(0,.15*Math.sin(orbit),-.06*drift);
    cube.position.set(.03,.13*drift,.96*Math.cos(orbit));
    cube.rotation.set(.45+.3*drift,orbit,.42);
    chip.position.set(-4.06,1.08+.16*drift,.42);
    chip.rotation.set(.38,orbit,.52);
    other.position.set(4.03,-1.16+.13*drift,-.25);
    other.rotation.set(.52,-orbit,-.38);
    renderer.render(scene,camera);
    canvas.dataset.rendered = "true";
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!visible || document.hidden || gl?.isContextLost()) return;
    if (reduced.matches) { reset(); pointer.set(0, 0); }
    frame = requestAnimationFrame(draw);
  }
  function resize() {
    const scale = Math.min(2, window.devicePixelRatio);
    renderer.setSize(canvas.clientWidth*scale, canvas.clientHeight*scale, false);
    if (canvas.dataset.rendered && !gl?.isContextLost()) renderer.render(scene, camera);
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
    if (!entry.isIntersecting) { reset(); pointer.set(0,0); }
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
    group.traverse(mesh => { if (mesh instanceof Mesh) { mesh.geometry.dispose(); mesh.material.dispose(); } });
    renderer.dispose();
  };
}

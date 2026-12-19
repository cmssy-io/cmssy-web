import { ExtrudeGeometry, Group, Mesh, OrthographicCamera, Scene, ShaderMaterial, Shape, Vector2, WebGLRenderer } from "three";

function plate(shape: Shape, color: number, depth: number, edge: number) {
  const geometry = new ExtrudeGeometry(shape, {
    depth, bevelThickness: edge, bevelSize: edge, bevelSegments: 8, curveSegments: 28,
  });
  const material = new ShaderMaterial({
    uniforms:{ kind:{value:color} },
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
      uniform float kind;
      void main(){
        vec3 N=normalize(n);
        vec3 R=reflect(vec3(0.,0.,-1.),N);
        float h=clamp(.52+.33*p.y-.14*p.x,0.,1.);
        float key=max(0.,dot(N,normalize(vec3(-.25,.78,.63))));
        float face=smoothstep(.15,.83,N.z);
        vec3 blue=mix(vec3(.016,.16,.55),vec3(.02,.84,1.),h);
        vec3 enamel=mix(vec3(.52,.67,.85),vec3(1.),h);
        vec3 c=kind<.5 ? blue*.58 : kind<1.5 ? enamel : kind<2.5 ? blue : vec3(.96,.99,1.);
        c*=.43+.42*face+.36*key;
        if(kind==2.) {
          c+=.065*smoothstep(-.02,.02,-p.x)*face;
          c+=.075*smoothstep(.2,.22,p.y+.44*p.x)*face;
          c*=.85+.15*smoothstep(.22,.62,length(p.xy));
        }
        c+=vec3(.6,.9,1.)*(.54*pow(max(0.,dot(R,normalize(vec3(-.9,.45,.12)))),18.)+.31*pow(1.-max(0.,N.z),4.));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  return new Mesh(geometry,material);
}

function model(){
  const outline=new Shape();
  outline.moveTo(-.12,1.27);
  outline.quadraticCurveTo(0,1.34,.12,1.27);
  outline.bezierCurveTo(.47,1.06,.72,1.02,1.01,.92);
  outline.quadraticCurveTo(1.13,.89,1.13,.73);
  outline.bezierCurveTo(1.13,-.25,1.14,-.75,.12,-1.34);
  outline.quadraticCurveTo(0,-1.41,-.12,-1.34);
  outline.bezierCurveTo(-1.14,-.75,-1.13,-.25,-1.13,.73);
  outline.quadraticCurveTo(-1.13,.89,-1.01,.92);
  outline.bezierCurveTo(-.72,1.02,-.47,1.06,-.12,1.27);
  const shield=new Group();
  const back=plate(outline,0,.1,.055);
  const rim=plate(outline,1,.12,.064);
  const front=plate(outline,2,.12,.055);
  front.scale.set(.89,.89,1);
  const check=new Shape();
  check.moveTo(-.52,.04);
  check.lineTo(-.18,-.30);
  check.quadraticCurveTo(-.11,-.37,-.04,-.30);
  check.lineTo(.56,.34);
  check.bezierCurveTo(.65,.45,.51,.58,.41,.49);
  check.lineTo(-.11,-.063);
  check.lineTo(-.37,.19);
  check.bezierCurveTo(-.48,.29,-.62,.14,-.52,.04);
  const mark=plate(check,3,.038,.023);
  mark.position.z=.19;
  front.add(mark);
  shield.add(back,rim,front);
  return {shield,front,back};
}

export function mount(canvas: HTMLCanvasElement, section: HTMLElement) {
  const gl = canvas.getContext("webgl2", { alpha:true, antialias:true, powerPreference:"low-power" });
  if (!gl) return;
  const renderer = new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.2,2.2,1.76,-1.76,.1,20);
  camera.position.z = 6;
  const {shield,front,back} = model();
  scene.add(shield);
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
    const open = reduced.matches ? .28 : .5-.5*Math.cos(t*1.05);
    front.position.z=.22+open*.44;
    back.position.z=-.29-open*.48;
    shield.rotation.set(.16+.16*pointer.y,-.48-.10*Math.sin(t*.92)+.47*pointer.x,-.075,"YXZ");
    shield.position.y=.05+.055*Math.sin(t*1.05);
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
    shield.traverse(mesh => { if (mesh instanceof Mesh) { mesh.geometry.dispose(); mesh.material.dispose(); } });
    renderer.dispose();
  };
}

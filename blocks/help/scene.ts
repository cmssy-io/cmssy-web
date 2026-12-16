import {
  CatmullRomCurve3, Group, Mesh, OrthographicCamera, Scene, ShaderMaterial,
  TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";

const tau = Math.PI * 2;

// Studio reflections stay fixed while the ring tilts beneath them.
function finish(kind: number) {
  return new ShaderMaterial({
    uniforms: { kind: { value: kind } },
    vertexShader: `
      varying vec3 n;
      varying vec3 p;
      varying vec2 st;
      void main() {
        n = normalMatrix * normal;
        p = position;
        st = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n;
      varying vec3 p;
      varying vec2 st;
      uniform float kind;
      void main(){
        vec3 N = normalize(n);
        vec3 R = reflect(vec3(0.,0.,-1.),N);
        float key = max(0., dot(N,normalize(vec3(-.44,.85,.58))));
        float light = clamp(.2 + .55 * key + .28*N.y + .22*N.z,0.,1.);
        vec3 white = mix(vec3(.32,.45,.63),vec3(.99,1.,1.),sqrt(light));
        vec3 blue = mix(vec3(.015,.16,.53),vec3(.02,.81,1.),light);
        vec3 col = kind < .5 ? white : blue;
        if(kind > 1.5) {
          float twist = cos(6.283185*(st.x*164.+st.y*3.));
          col = white*(.83+.14*twist);
        } else {
          float inner = smoothstep(.57,1.02,length(p.xy));
          col *= mix(vec3(.64,.76,.9),vec3(1.),inner);
          if(kind < .5) {
            float edge = abs(cos(2.*atan(p.y,p.x)));
            col *= 1.-.24*smoothstep(.70,.80,edge);
          }
          float streak = dot(R,normalize(vec3(-.55,.9,.28)));
          col += vec3(.74,.93,1.)*(.46*smoothstep(.958,1.,streak)
              + .35*pow(max(0.,dot(R,normalize(vec3(.8,.35,.55)))),42.));
          col += vec3(.06,.17,.27)*pow(1.-max(0.,N.z),2.);
        }
        gl_FragColor = vec4(col,1.);
      }`,
  });
}

function lifebuoy() {
  const ring = new Group();
  const white = finish(0), blue = finish(1), rope = finish(2);
  ring.add(new Mesh(new TorusGeometry(1,.414,64,160),white));

  // Each band wraps around the body with a rolled edge at either end.
  for (let i=0; i<4; i++) {
    const angle = i*tau/4;
    const band = new Mesh(new TorusGeometry(1,.427,64,40,.64),blue);
    band.rotation.z = angle-.32;
    ring.add(band);
    for (const sign of [-1,1]) {
      const seam = new Mesh(new TorusGeometry(.416,.012,8,64),blue);
      const a = angle + sign*.32;
      seam.rotation.set(Math.PI/2,0,a,"ZXY");
      seam.position.set(Math.cos(a),Math.sin(a),0);
      ring.add(seam);
    }
    const loop = new Mesh(new TorusGeometry(.088,.046,16,40),blue);
    loop.rotation.z = angle;
    loop.position.set(1.465*Math.cos(angle),1.465*Math.sin(angle),0);
    ring.add(loop);
  }
  const points = Array.from({length:96},(_,i)=>{
    const a = tau*i/96;
    const r = 1.472+.085*Math.sin(2*a)**2;
    return new Vector3(r*Math.cos(a),r*Math.sin(a),.045*Math.sin(4*a));
  });
  ring.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(points,true),320,.032,12,true),rope));
  return ring;
}

export function mount(canvas: HTMLCanvasElement, section: HTMLElement) {
  const gl = canvas.getContext("webgl2", { alpha:true, antialias:true, powerPreference:"low-power" });
  if (!gl) return;
  const renderer = new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.2,2.2,1.76,-1.76,.1,20);
  camera.position.z = 6;
  const ring = lifebuoy();
  scene.add(ring);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const aim = new Vector2();
  const pointer = new Vector2();
  let frame = 0, last = 0, elapsed = 0;
  let visible = false;
  let focus = 0;
  const input = section.querySelector("input");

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
    const active = document.activeElement === input && !reduced.matches;
    focus += (Number(active)-focus)*(1-Math.exp(-6*dt));
    const wave = Math.sin(t*1.35);
    ring.position.y = .11 + .05*wave + .025*focus;
    ring.rotation.set(.63-.15*focus+.08*Math.sin(t*1.35+.6)+.32*pointer.y,
      -.49+.11*Math.sin(t*.83)+.44*pointer.x, .44+.14*focus+.10*Math.sin(t*.9), "XYZ");
    renderer.render(scene,camera);
    canvas.parentElement?.style.setProperty("--lift",String(wave));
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
    ring.traverse(mesh => { if (mesh instanceof Mesh) { mesh.geometry.dispose(); mesh.material.dispose(); } });
    renderer.dispose();
  };
}

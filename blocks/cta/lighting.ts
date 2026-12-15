// Both meshes use the same camera-space studio lights and surface finish.
export const vertexShader = `
varying vec3 n;
varying vec3 p;
void main() {
  n = normalMatrix * normal;
  p = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

export const fragmentShader = `
varying vec3 n;
varying vec3 p;
uniform bool blue;
uniform vec2 offset;
uniform float pulse;

void main() {
  vec3 N = normalize(n);
  vec3 R = reflect(vec3(0.,0.,-1.),N);
  float key = max(0.,dot(N,normalize(vec3(.48,.81,.56))));
  float front = smoothstep(.38,.88,N.z);
  float height = clamp((p.y-p.x*.34+2.)*.25,0.,1.);
  vec3 enamel = mix(vec3(.32,.49,.73),vec3(.99,1.,1.),height);
  vec3 azure = mix(vec3(.001,.065,.63),vec3(.015,.66,1.),clamp((p.y-.45)*.94,0.,1.));
  vec3 color = (blue ? azure : enamel) * (.06+.55*key+.43*front+.24*height);
  vec3 strip = vec3(.8,.92,1.) * smoothstep(.89,.998,dot(R,normalize(vec3(.4,.96,-.3))));
  float rim = pow(1.-max(0.,N.z),3.);
  // A cool softbox on the left keeps the bevel legible against the side.
  color *= mix(vec3(.48,.68,.94),vec3(1.),smoothstep(-.94,-.35,N.x));
  color += strip*.62 + rim*vec3(.1,.23,.39);
  color += vec3(.48,.72,1.) * pow(max(0.,dot(R,normalize(vec3(-.72,.35,.72)))),32.);
  // Contact darkening and blue light bounced into the recess.
  vec2 delta = blue ? p.xy + offset - .49 : .49 + offset - p.xy;
  float separation = blue ? max(.0,min(delta.x,delta.y)) : length(max(delta,vec2(0.)));
  float occlusion = exp(-separation*8.) * (1.-smoothstep(.42,.55,p.z));
  color *= 1.-occlusion*.65;
  if (!blue) color += vec3(.0,.19,.52)*exp(-separation*2.7)*smoothstep(-.54,.5,p.z);
  color += pulse*vec3(.22,.85,1.3)*exp(-separation*5.);
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}`;

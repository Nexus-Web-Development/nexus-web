import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  Group,
  HalfFloatType,
  HemisphereLight,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { createPace } from "../lib/pace.js";
import {
  DOME,
  GATE,
  HALF,
  drawGround,
  drawLight,
  freeSpace,
  fromDome,
  fromGate,
  random,
} from "./ground.js";
import { DOME_Y, buildCampus, samplePoints } from "./model.js";
import { roads } from "./plan.js";
import { buildSatellite } from "./satellite.js";
import { NOISE, SCAN, reveal } from "./shaders.js";

/*
 * The campus, from orbit to the dome. Everything follows one number, the
 * progress of the flight from 0 to 1: a satellite sends down points of light,
 * the points become a laser scan, the scan turns solid at sunset, night falls,
 * and the dome opens. Units are metres; x is east and z is south.
 */

const { clamp, lerp, smoothstep } = MathUtils;
const over = (p, from, to) => smoothstep(p, from, to);

/** [progress, camera x y z, looking at x y z] */
const past = (side, along, y) => {
  const [x, z] = fromGate(side, along);
  return [x, y, z];
};
const before = (side, out, y) => {
  const [x, z] = fromDome(side, out);
  return [x, y, z];
};
const FLIGHT = [
  [0, 330, 980, 860, 20, 0, 60],
  [0.1, 40, 640, 860, 0, 0, 70],
  [0.19, -470, 330, 560, -40, 0, 70],
  [0.26, -455, 96, 372, -200, 12, 190],
  // Down to the avenue between the hostels, and along it.
  [0.33, -330, 30, 292, -150, 12, 205],
  [0.39, ...past(-1, -165, 11), ...past(-3, -60, 5)],
  [0.44, ...past(-4.6, -84, 5), ...past(-6, 0, 5.4)],
  // Over the highway, and in through the main gate.
  [0.49, ...past(-6.2, -44, 4.4), ...past(-7.4, 6, 5)],
  [0.55, ...past(-8.2, -17, 3.6), ...past(-9, 30, 5.6)],
  [0.59, ...past(-8.2, 6, 3.4), ...past(-14, 50, 7.4)],
  [0.64, ...past(-7, 40, 5), ...past(-26, 88, 9)],
  [0.69, ...past(-2, 84, 13), ...past(-34, 150, 7)],
  // Around the administrative block to the gate in front of the dome.
  [0.73, -8, 30, 178, 64, 14, 140],
  [0.77, 22, 34, 268, 100, 22, 176],
  [0.81, 118, 15, 332, 106, 19, 180],
  [0.845, ...before(-4.6, 136, 5), 104, 18, 176],
  [0.88, ...before(-2.6, 108, 3.7), 104, 21, 175],
  [0.91, ...before(-6, 92, 3.8), 103, 27, 172],
  [1, 110, 4.6, 254, 103, 70, 171],
];
const path = new CatmullRomCurve3(
  FLIGHT.map(([, x, y, z]) => new Vector3(x, y, z)),
  false,
  "centripetal",
);
const gaze = new CatmullRomCurve3(
  FLIGHT.map(([, , , , x, y, z]) => new Vector3(x, y, z)),
  false,
  "centripetal",
);
/** Where on the curves the camera is at this progress. */
function along(p) {
  const last = FLIGHT.length - 1;
  let i = 0;
  while (i < last - 1 && FLIGHT[i + 1][0] < p) i++;
  const [from] = FLIGHT[i];
  const [to] = FLIGHT[i + 1];
  return (i + clamp((p - from) / (to - from), 0, 1)) / last;
}

const SUN = new Vector3(-0.78, 0.36, 0.52).normalize();

const SKY_FRAG = `
uniform float uDay,uNight,uTime;
uniform vec3 uSun,uHaze;
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d=normalize(vDir);
  float up=max(d.y,0.);
  float side=dot(normalize(d.xz+1e-4),normalize(uSun.xz))*.5+.5;
  vec3 day=mix(vec3(.95,.48,.2),vec3(.62,.42,.42),pow(1.-side,1.2));
  day=mix(day,vec3(.16,.25,.46),1.-exp(-up*4.6));
  day=mix(day,vec3(.045,.085,.21),1.-exp(-up*1.5));
  day+=vec3(1.,.55,.22)*pow(max(dot(d,uSun),0.),9.)*.55;
  vec3 dusk=mix(vec3(.30,.13,.12)*(.35+side),vec3(.028,.05,.115),1.-exp(-up*7.));
  dusk=mix(dusk,vec3(.0035,.006,.018),1.-exp(-up*2.6));
  float c=fbm(d.xz/(up+.16)*1.1+vec2(uTime*.004,0.));
  float cloud=smoothstep(.42,.74,c)*smoothstep(0.,.16,up)*smoothstep(1.,.3,up);
  day=mix(day,mix(vec3(1.,.55,.33),vec3(.42,.3,.38),1.-side),cloud*.75);
  dusk=mix(dusk,vec3(.12,.07,.1)*(.3+side),cloud*.35);
  vec3 col=mix(mix(day,dusk,uNight)*uDay,uHaze,exp(-up*16.));
  // Stars.
  vec3 q=d*250.;
  vec3 cell=floor(q);
  float h=hash1(cell.xy+cell.z*17.3);
  float star=step(.9972,h)*smoothstep(.36,.05,length(fract(q)-.5));
  star*=.65+.35*sin(uTime*(1.+h*3.)+h*400.);
  col+=vec3(.8,.9,1.)*star*(1.-cloud)*max(uNight*smoothstep(.02,.35,up),1.-uDay)*1.1;
  gl_FragColor=vec4(col,1.);
}`;

const DIR_VERT = `
varying vec3 vDir;
void main(){
  vDir=position;
  vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);
  gl_Position=p.xyww;
}`;

const GROUND_PAINT = `
{
  vec2 g=vW.xz,uv=g/${(HALF * 2).toFixed(1)}+.5;
  uv.y=1.-uv.y;
  float inMap=smoothstep(${HALF.toFixed(1)},${(HALF - 90).toFixed(1)},max(abs(g.x),abs(g.y)));
  float n=fbm(g*.09),fine=fbm(g*1.3),wide=fbm(g*.006);
  vec2 field=floor(g/vec2(150.,110.)+wide*.8);
  vec3 far=mix(vec3(.17,.118,.066),vec3(.085,.09,.036),smoothstep(.35,.75,hash1(field)*.6+wide*.55));
  vec3 col=mix(far*(.7+.6*n),texture2D(uMap,uv).rgb,inMap);
  col*=mix(1.,.72+.56*fine,smoothstep(500.,60.,distance(cameraPosition,vW)))*(.84+.32*n);
  diffuseColor.rgb=col;
  rough=.95;
  /* The avenue behind the gate, drawn sharp because the camera flies low. */
  vec2 a=g-vec2(${GATE.x.toFixed(1)},${GATE.z.toFixed(1)});
  float on=dot(a,vec2(.9377,-.3476)),side=dot(a,vec2(.3476,.9377));
  float near=smoothstep(130.,40.,distance(cameraPosition,vW));
  if(near>0.&&abs(side)<20.&&on>-62.&&on<140.){
    vec2 w=vec2(fwidth(side),fwidth(on))+.012;
    #define BAND(v,c,h,e) (1.-smoothstep((h)-(e),(h)+(e),abs((v)-(c))))
    float road=on<-3.?1.:step(abs(side),11.2);
    float grit=vnoise(g*9.)*.6+vnoise(g*23.)*.4;
    diffuseColor.rgb*=mix(1.,.78+.44*grit,near*smoothstep(60.,10.,distance(cameraPosition,vW)));
    vec3 paint=vec3(.62,.58,.5)*(.75+.35*grit);
    float bars=BAND(mod(side,1.1),.55,.27,w.x)*step(abs(side),14.3);
    float cross=max(BAND(on,-12.,1.6,w.y),BAND(on,-33.,1.6,w.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,paint,bars*cross*near*.9);
    float bump=max(BAND(on,-5.6,.28,w.y),BAND(on,-4.6,.28,w.y))*BAND(abs(side),8.2,3.9,w.x);
    vec3 tone=mix(vec3(.55,.33,.02),vec3(.03),step(.5,fract(side*.8)));
    diffuseColor.rgb=mix(diffuseColor.rgb,tone,bump*near);
    /* Kerbs in black and white. */
    float kerb=BAND(abs(side),11.3,.16,w.x)*step(2.,on)*step(on,136.);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.6,.57,.5),vec3(.035),step(.5,fract(on*.5))),kerb*near);
    /* Joints between the paving stones of the footpaths. */
    vec2 t=abs(fract(vec2(side,on)/1.2)-.5)*1.2;
    float joint=max(BAND(t.x,.6,.02,w.x),BAND(t.y,.6,.02,w.y))*(1.-road);
    diffuseColor.rgb*=1.-joint*near*.4*smoothstep(.12,.03,w.y);
  }
  vec3 pool=texture2D(uLight,uv).rgb*inMap;
  glow+=pool*(.05+col*3.4)*uNight;
}`;

const POINT_VERT = `
uniform float uRain,uScan,uTime,uSize,uFade;
uniform vec3 uFrom;
attribute vec3 color;
attribute vec3 chance;
varying vec3 vColor;
varying float vGlow;
void main(){
  float t=clamp((uRain*1.9-chance.x)/.9,0.,1.);
  t=t*t*(3.-2.*t);
  vec3 start=uFrom+(chance-.5)*vec3(46.,30.,46.);
  vec3 p=mix(start,position,t);
  float air=t*(1.-t)*4.;
  float a=chance.y*6.283+uTime*.35+t*5.;
  p+=vec3(cos(a),0.,sin(a))*air*(30.+90.*chance.z);
  p.y+=air*60.*(chance.z-.5)+sin(uTime*1.4+chance.y*40.)*.25;
  float front=uScan-dot(position.xz,vec2(${SCAN[0]},${SCAN[1]}));
  float solid=smoothstep(-6.,34.,front);
  // Points leap up as the scan passes through them.
  p.y+=sin(solid*3.1416)*(8.+30.*chance.z);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  float near=exp(-abs(front)/20.);
  gl_PointSize=clamp(uSize*(1.+near*1.4)*(.7+.7*chance.y)/-mv.z,1.,9.);
  float twinkle=.75+.25*sin(uTime*3.+chance.y*90.);
  vGlow=(1.-solid)*(.42+air*.4+near*1.5)*twinkle*smoothstep(0.,.03,t)*uFade;
  vColor=mix(vec3(.35,.78,1.),color,t);
  // Points that no longer glow are moved out of view.
  if(vGlow<.004)gl_Position=vec4(2.,2.,2.,1.);
}`;
const POINT_FRAG = `
varying vec3 vColor;
varying float vGlow;
void main(){
  float d=length(gl_PointCoord-.5);
  gl_FragColor=vec4(vColor*vGlow*smoothstep(.5,.12,d),0.);
}`;

const UV_VERT = `
varying vec2 vUv;
varying vec3 vN,vV;
void main(){
  vUv=uv;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  vN=normalize(normalMatrix*normal);
  vV=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}`;
const BEAM_FRAG = `
uniform float uPower,uTime;
varying vec2 vUv;
varying vec3 vN,vV;
void main(){
  float core=pow(abs(dot(normalize(vN),normalize(vV))),2.2);
  float pulse=.6+.5*pow(.5+.5*sin(vUv.y*46.-uTime*4.),4.);
  float ends=smoothstep(0.,.015,vUv.y)*smoothstep(1.,.55,vUv.y);
  gl_FragColor=vec4(vec3(.22,.68,1.)*core*pulse*ends*uPower,0.);
}`;

const light = (vertexShader, fragmentShader, uniforms, extra) =>
  new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: AdditiveBlending,
    ...extra,
  });

/** Cars on the highway: white lights one way, red the other. */
function buildTraffic() {
  const routes = roads
    .filter(([kind, width, ...p]) => kind === 0 && width > 100 && p.length > 20)
    .map(([, , ...p]) => {
      const curve = new CatmullRomCurve3(
        Array.from(
          { length: p.length / 2 },
          (_, i) => new Vector3(p[i * 2] / 10, 0, p[i * 2 + 1] / 10),
        ),
        false,
        "centripetal",
      );
      return { curve, length: curve.getLength() };
    });
  const rand = random(3);
  const cars = routes.flatMap((route) =>
    Array.from({ length: Math.round(route.length / 30) }, () => ({
      ...route,
      at: rand(),
      way: rand() < 0.5 ? 1 : -1,
      speed: 11 + rand() * 8,
    })),
  );
  const position = new BufferAttribute(new Float32Array(cars.length * 6), 3);
  const colour = new Float32Array(cars.length * 6);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", new BufferAttribute(colour, 3));
  const p = new Vector3();
  const t = new Vector3();
  const places = cars.map(() => [0, 0, 0, 0]);
  function move(time, camera) {
    cars.forEach((car, i) => {
      const u = MathUtils.euclideanModulo(
        car.at + (car.way * car.speed * time) / car.length,
        1,
      );
      car.curve.getPointAt(u, p);
      car.curve.getTangentAt(u, t).multiplyScalar(car.way);
      const x = p.x - t.z * 3;
      const z = p.z + t.x * 3;
      Object.assign(places[i], [x, z, t.x, t.z]);
      const towards = (camera.x - x) * t.x + (camera.z - z) * t.z > 0;
      const c = towards ? [1, 0.86, 0.66] : [1, 0.09, 0.05];
      for (const k of [0, 1]) {
        const s = k ? 0.75 : -0.75;
        const nose = towards ? 2 : -2;
        position.setXYZ(
          i * 2 + k,
          x - t.z * s + t.x * nose,
          0.8,
          z + t.x * s + t.z * nose,
        );
        colour.set(c, (i * 2 + k) * 3);
      }
    });
    position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    return places;
  }
  return { geometry, move, count: cars.length };
}

const LIGHTS_VERT = `
uniform float uNight,uScan,uSize;
attribute vec3 color;
varying vec3 vColor;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(uSize*2.4/-mv.z,1.4,26.);
  float front=uScan-dot(position.xz,vec2(${SCAN[0]},${SCAN[1]}));
  vColor=color*uNight*step(0.,front)*exp(mv.z*.0011);
}`;
const LIGHTS_FRAG = `
varying vec3 vColor;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float a=exp(-d*d*7.)*1.5+exp(-d*2.6)*.22*(1.-smoothstep(.7,1.,d));
  gl_FragColor=vec4(vColor*a,0.);
}`;

/** The rings and nodes of the Nexus symbol, drawn in light above the dome. */
function buildSymbol(power) {
  const group = new Group();
  const glow = (colour) =>
    light(
      "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      "uniform vec3 uColor;uniform float uPower;void main(){gl_FragColor=vec4(uColor*uPower,0.);}",
      { uColor: { value: new Color(colour) }, uPower: power },
    );
  const orbits = [
    ["#ffffff", 0.72],
    ["#36a9ff", -0.72],
  ].map(([colour, tilt]) => {
    const orbit = new Group();
    orbit.rotation.z = tilt;
    const line = new Mesh(new TorusGeometry(1, 0.011, 8, 160), glow(colour));
    line.scale.set(1, 0.42, 1);
    orbit.add(line);
    const nodes = [0, 1, 2].map((k) => {
      const node = new Mesh(
        new SphereGeometry(k ? 0.034 : 0.052, 14, 10),
        line.material,
      );
      orbit.add(node);
      return node;
    });
    group.add(orbit);
    return { nodes };
  });
  return {
    group,
    turn(time) {
      orbits.forEach(({ nodes }, o) =>
        nodes.forEach((node, k) => {
          const a = time * (o ? -0.5 : 0.42) + k * 2.1;
          node.position.set(Math.cos(a), Math.sin(a) * 0.42, 0);
        }),
      );
    },
  };
}

/** Lets the page answer between two slow steps. */
const breathe = () =>
  new Promise((done) => {
    if (document.hidden) setTimeout(done, 0);
    else requestAnimationFrame(() => setTimeout(done, 0));
  });

/**
 * host: the element the canvas fills.
 * places: [{ element, x, y, z }] labels to keep over places on the ground.
 * small: use less detail (phones).
 * onFrame(progress, altitude): called after each drawn frame.
 * Returns { go(progress) }.
 */
export async function createCampus({
  host,
  places,
  small,
  onFrame,
  onLost,
  signal,
}) {
  const renderer = new WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const trash = [];
  const camera = new PerspectiveCamera(42, 1, 1, 9000);

  const uniforms = {
    uScan: { value: -900 },
    uNight: { value: 0 },
    uDay: { value: 0 },
    uTime: { value: 0 },
    uOpen: { value: 0 },
    uSun: { value: SUN },
    uHaze: { value: new Color("#000") },
  };

  function free() {
    scene.traverse(({ geometry, material }) => {
      geometry?.dispose();
      material?.dispose();
    });
    trash.forEach((thing) => thing.dispose());
    renderer.dispose();
    canvas.remove();
  }

  try {
    /* ----- Sky and light ----- */
    const sky = new Mesh(
      new SphereGeometry(4000, 48, 32),
      new ShaderMaterial({
        vertexShader: DIR_VERT,
        fragmentShader: SKY_FRAG,
        uniforms,
        side: BackSide,
        depthWrite: false,
      }),
    );
    sky.frustumCulled = false;
    const studio = new Scene();
    studio.add(sky);
    uniforms.uDay.value = 1;
    const pmrem = new PMREMGenerator(renderer);
    const around = pmrem.fromScene(studio, 0.02, 1, 8000);
    pmrem.dispose();
    trash.push(around);
    uniforms.uDay.value = 0;
    scene.environment = around.texture;
    scene.add(sky);
    scene.fog = new FogExp2("#000", 0.0004);

    const sun = new DirectionalLight("#ffb978", 4);
    sun.position.copy(SUN).multiplyScalar(900);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
    Object.assign(sun.shadow.camera, {
      left: -430,
      right: 430,
      top: 330,
      bottom: -330,
      near: 200,
      far: 1700,
    });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.5;
    const ambient = new HemisphereLight("#a9bfe8", "#6b4a30", 0.6);
    scene.add(sun, ambient);

    // Floodlights on the front of the dome, and the light inside it.
    const floods = [
      [-30, 84, 1, 12, 34, 0.5, 6200, "#ffb469"],
      [30, 84, 1, 12, 34, 0.5, 6200, "#ffb469"],
      [-70, 60, 2, 8, 8, 0.7, 4200, "#ff9d55"],
      [70, 60, 2, 8, 8, 0.7, 4200, "#ff9d55"],
    ].map(([side, out, y, toY, toOut, angle, full, colour], i) => {
      const [x, z] = fromDome(side, out);
      const [tx, tz] = fromDome(i > 1 ? side * 0.8 : 0, toOut);
      const flood = new SpotLight(colour, 0, 0, angle, 0.9, 2);
      flood.position.set(x, y, z);
      flood.target.position.set(tx, toY, tz);
      flood.userData.full = full;
      scene.add(flood, flood.target);
      return flood;
    });
    const core = new PointLight("#3cb4ff", 0, 90, 1.7);
    core.position.set(DOME.x, DOME_Y + 5, DOME.z);
    scene.add(core);

    /* ----- The campus ----- */
    const route = path.getPoints(220).filter((p) => p.y < 34);
    const clear = (x, z) =>
      // Nothing may hide the dome on the way to its gate.
      Math.hypot(x - 134, z - 318) > 46 &&
      !route.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 110);
    const low = (x, z) =>
      route.some((p) => p.y < 60 && (p.x - x) ** 2 + (p.z - z) ** 2 < 8000);
    const isFree = freeSpace();
    await breathe();
    if (signal.aborted) throw new DOMException("Stopped", "AbortError");
    const traffic = buildTraffic();
    const made = buildCampus({
      small,
      moving: traffic.count,
      uniforms,
      free: isFree,
      clear,
      low,
      trees: small ? 900 : 2600,
    });
    scene.add(made.solids);
    trash.push(...made.maps);
    await breathe();
    if (signal.aborted) throw new DOMException("Stopped", "AbortError");

    const texture = (drawn, colour) => {
      const t = new CanvasTexture(drawn);
      t.colorSpace = colour;
      t.minFilter = LinearMipmapLinearFilter;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      trash.push(t);
      return t;
    };
    const groundUniforms = {
      ...uniforms,
      uMap: { value: texture(drawGround(small ? 2048 : 4096), SRGBColorSpace) },
      uLight: { value: texture(drawLight(1024, made.lamps), SRGBColorSpace) },
    };
    const ground = new Mesh(
      new PlaneGeometry(7000, 7000).rotateX(-Math.PI / 2),
      reveal(new MeshStandardMaterial({ roughness: 0.95 }), groundUniforms, {
        head: "uniform sampler2D uMap,uLight;",
        paint: GROUND_PAINT,
      }),
    );
    ground.receiveShadow = true;
    scene.add(ground);
    await breathe();
    if (signal.aborted) throw new DOMException("Stopped", "AbortError");

    /* ----- Points of light ----- */
    const count = small ? 70000 : 240000;
    const cloud = samplePoints(made, count);
    const chance = new Float32Array(count * 3);
    const rand = random(41);
    for (let i = 0; i < chance.length; i++) chance[i] = rand();
    const dust = new BufferGeometry();
    dust.setAttribute("position", new BufferAttribute(cloud.position, 3));
    dust.setAttribute("color", new BufferAttribute(cloud.colour, 3));
    dust.setAttribute("chance", new BufferAttribute(chance, 3));
    const rain = {
      ...uniforms,
      uRain: { value: 0 },
      uSize: { value: 1000 },
      uFade: { value: 1 },
      uFrom: { value: new Vector3() },
    };
    const points = new Points(dust, light(POINT_VERT, POINT_FRAG, rain));
    points.frustumCulled = false;
    scene.add(points);

    /* ----- Lamps, towns far away, traffic ----- */
    const glows = { ...uniforms, uSize: rain.uSize };
    const spark = [];
    const sparkColour = [];
    for (const [x, z] of made.lamps) {
      spark.push(x, 5.5, z);
      sparkColour.push(1, 0.62, 0.3);
    }
    for (let i = 0; i < 1500; i++) {
      const a = rand() * Math.PI * 2;
      const r = 700 + rand() ** 0.7 * 2700;
      const town = rand() < 0.7 ? Math.sin(a * 5) * 120 : 0;
      spark.push(Math.cos(a) * (r + town), 3 + rand() * 8, Math.sin(a) * r);
      const b = 0.35 + rand() * 0.7;
      sparkColour.push(b, b * (0.55 + rand() * 0.35), b * 0.35);
    }
    const lampGeometry = new BufferGeometry();
    lampGeometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(spark), 3),
    );
    lampGeometry.setAttribute(
      "color",
      new BufferAttribute(new Float32Array(sparkColour), 3),
    );
    for (const geometry of [lampGeometry, traffic.geometry]) {
      const lights = new Points(
        geometry,
        light(LIGHTS_VERT, LIGHTS_FRAG, glows, { fog: false }),
      );
      lights.frustumCulled = false;
      scene.add(lights);
    }

    /* ----- The satellite, its beam, and the symbol over the dome ----- */
    const craft = buildSatellite(renderer);
    const satellite = craft.group;
    trash.push(...craft.trash);
    scene.add(satellite);
    const power = { value: 0 };
    const beam = new Mesh(
      new CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0),
      light(
        UV_VERT,
        BEAM_FRAG,
        { uPower: power, uTime: uniforms.uTime },
        { side: DoubleSide },
      ),
    );
    beam.position.set(DOME.x, DOME_Y, DOME.z);
    beam.frustumCulled = false;
    scene.add(beam);
    const symbolPower = { value: 0 };
    const symbol = buildSymbol(symbolPower);
    symbol.group.position.set(DOME.x, DOME_Y + 25, DOME.z);
    symbol.group.rotation.y = DOME.turn;
    scene.add(symbol.group);

    /* ----- Finish ----- */
    const target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      samples: small ? 2 : 4,
    });
    const composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.4, 0.55, 0.92);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    trash.push(composer, bloom, target);

    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    /* ----- One frame ----- */
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const pace = createPace();
    const eye = new Vector3();
    const look = new Vector3();
    const spot = new Vector3();
    const right = new Vector3();
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const FOG_DAY = new Color("#b58672");
    const FOG_NIGHT = new Color("#0d0f1a");
    let wide = 1;
    let high = 1;
    let goal = 0;
    let p = -1;
    let raf = 0;
    let last = 0;
    let visible = false;

    function pose(now) {
      const time = still.matches ? 8 : now / 1000;
      const arrive = over(p, 0.09, 0.24);
      const night = over(p, 0.59, 0.81);
      const open = over(p, 0.9, 0.97);
      uniforms.uTime.value = time;
      uniforms.uScan.value =
        lerp(-700, 1500, Math.pow(arrive, 1.2)) -
        (1 - over(p, 0.075, 0.105)) * 3500 +
        over(p, 0.235, 0.28) * 6000;
      uniforms.uNight.value = night;
      uniforms.uDay.value = over(p, 0.13, 0.235);
      uniforms.uOpen.value = open;
      rain.uRain.value = 0.5 + over(p, -0.05, 0.1) * 0.5;
      points.visible = arrive < 1;

      const day = uniforms.uDay.value;
      sun.intensity = lerp(4.4, 0, over(p, 0.58, 0.75)) * lerp(0.35, 1, day);
      ambient.intensity = lerp(0.75, 0.32, night);
      ambient.color.set("#b4c3ea").lerp(new Color("#3a5aa8"), night);
      ambient.groundColor.set("#7d5535").lerp(new Color("#2a2030"), night);
      scene.environmentIntensity = lerp(0.42, 0.05, night);
      scene.fog.color.copy(FOG_DAY).lerp(FOG_NIGHT, night).multiplyScalar(day);
      scene.fog.density = lerp(0.0003, 0.00095, over(p, 0.18, 0.31));
      uniforms.uHaze.value.copy(scene.fog.color);
      floods.forEach(
        (flood) => (flood.intensity = flood.userData.full * night),
      );
      core.intensity = open * 1500;
      bloom.strength = lerp(0.3, 0.34, night);

      // Petals open in three waves.
      made.dome.petals.forEach((hinge, i) => {
        const t = clamp(open * 1.3 - (i % 3) * 0.12, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        hinge.rotation.x = eased * 1.62;
      });
      made.dome.finial.position.y = DOME_Y + 8.3 + over(p, 0.89, 0.945) * 9;
      made.dome.finial.scale.setScalar(1 - over(p, 0.895, 0.92) * 0.999);

      // The satellite sends the points, then waits over the dome.
      const home = over(p, 0.35, 0.75);
      satellite.position.set(
        lerp(176, DOME.x - 20, home),
        lerp(690, 222, home),
        lerp(560, DOME.z - 95, home),
      );
      satellite.scale.setScalar(lerp(37, 23, home));
      satellite.rotation.set(
        lerp(0.42, -0.1, home),
        0.62 + Math.sin(time * 0.16) * 0.22,
        lerp(0.26, 0.16, home),
      );
      craft.move(time, lerp(0.72, 3.2, home));
      satellite.visible = p < 0.235 || p > 0.72;
      rain.uFrom.value.copy(satellite.position);
      spot.copy(satellite.position).sub(beam.position);
      const reach = over(p, 0.93, 0.988);
      beam.visible = reach > 0;
      beam.scale.set(2.3, Math.max(spot.length() * reach, 0.01), 2.3);
      beam.quaternion.setFromUnitVectors(camera.up, spot.normalize());
      power.value = reach * 1.15;

      const shown = over(p, 0.94, 0.996);
      symbol.group.visible = shown > 0;
      symbol.group.scale.setScalar(lerp(4, 21, shown));
      symbol.group.rotation.y = DOME.turn + Math.sin(time * 0.3) * 0.35;
      symbolPower.value = shown * 1.5;
      symbol.turn(time);

      // Camera.
      const u = along(p);
      path.getPoint(u, eye);
      gaze.getPoint(u, look);
      const narrow = wide < high;
      camera.fov = (narrow ? 58 : 42) + over(p, 0.89, 1) * 8;
      if (narrow) eye.y += over(p, 0.9, 1) * 2;
      const drift = clamp(eye.distanceTo(look) * 0.05, 3, 16);
      right.subVectors(look, eye).cross(camera.up).normalize();
      eye.addScaledVector(right, pointer.sx * drift);
      eye.y = Math.max(eye.y - pointer.sy * drift * 0.45, 2.6);
      camera.position.copy(eye);
      camera.lookAt(look);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      made.life.drive(traffic.move(time, eye));
      made.life.walk(time, eye.y < 130);
      // Each gate opens as the camera comes up to it.
      made.gates.main.swing(over(p, 0.475, 0.555));
      made.gates.dome.swing(over(p, 0.822, 0.876));
    }

    const labelShown = places.map(() => false);
    function placeLabels() {
      const shown = over(p, 0.15, 0.195) * (1 - over(p, 0.235, 0.265));
      for (let i = 0; i < places.length; i++) {
        const { element, x, y, z } = places[i];
        if (!element) continue;
        if (shown <= 0.02) {
          if (labelShown[i]) {
            labelShown[i] = false;
            element.style.opacity = 0;
          }
          continue;
        }
        spot.set(x, y, z).project(camera);
        const seen = Math.abs(spot.x) < 0.94 && Math.abs(spot.y) < 0.8;
        if (!seen) {
          if (labelShown[i]) {
            labelShown[i] = false;
            element.style.opacity = 0;
          }
          continue;
        }
        labelShown[i] = true;
        element.style.opacity = shown;
        element.style.transform = `translate(${((spot.x + 1) / 2) * wide}px, ${((1 - spot.y) / 2) * high}px)`;
      }
    }

    function draw(now) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      p =
        p < 0 || still.matches
          ? goal
          : p + (goal - p) * (1 - Math.exp(-dt * 5));
      const ease = 1 - Math.exp(-dt * 3);
      pointer.sx += (pointer.x - pointer.sx) * ease;
      pointer.sy += (pointer.y - pointer.sy) * ease;
      pose(now);
      composer.render(dt);
      placeLabels();
      onFrame(p, camera.position.y);
    }

    function resize() {
      wide = host.clientWidth || 1;
      high = host.clientHeight || 1;
      const budget = Math.sqrt((small ? 1.5e6 : 3.6e6) / (wide * high));
      const ratio = Math.min(devicePixelRatio, 2, budget) * pace.quality;
      renderer.setPixelRatio(ratio);
      renderer.setSize(wide, high, false);
      composer.setPixelRatio(ratio);
      composer.setSize(wide, high);
      camera.aspect = wide / high;
      rain.uSize.value = high * ratio * 1.55;
    }
    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      draw(now);
      if (pace(now)) resize();
      if (!still.matches) raf = requestAnimationFrame(loop);
    }
    const redraw = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };

    const options = { signal };
    document.addEventListener("visibilitychange", redraw, options);
    host.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        const box = host.getBoundingClientRect();
        pointer.x = ((e.clientX - box.left) / box.width) * 2 - 1;
        pointer.y = ((e.clientY - box.top) / box.height) * 2 - 1;
      },
      options,
    );
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      redraw();
    });
    const sized = new ResizeObserver(() => {
      resize();
      redraw();
    });
    const stop = () => {
      cancelAnimationFrame(raf);
      visible = false;
      seen.disconnect();
      sized.disconnect();
      free();
    };
    signal.addEventListener("abort", stop, { once: true });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (signal.aborted) return;
      signal.removeEventListener("abort", stop);
      stop();
      onLost();
    });

    resize();
    pose(performance.now());
    // Compile before the first frame so that scrolling stays smooth.
    await renderer.compileAsync(scene, camera);
    // Some work only happens when a thing is first drawn. Do it now, one
    // chapter at a time, while the still image is showing.
    for (const chapter of [
      0.05, 0.17, 0.23, 0.33, 0.44, 0.55, 0.64, 0.73, 0.83, 0.97,
    ]) {
      if (signal.aborted) return null;
      p = chapter;
      pose(performance.now());
      composer.render(0);
      await breathe();
    }
    p = -1;
    if (signal.aborted) return null;
    host.append(canvas);
    seen.observe(host);
    sized.observe(host);
    return {
      go(progress) {
        goal = progress;
        redraw();
      },
    };
  } catch (error) {
    if (!signal.aborted || canvas.isConnected) free();
    if (error.name === "AbortError") return null;
    throw error;
  }
}

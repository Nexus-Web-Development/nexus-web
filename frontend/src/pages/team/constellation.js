import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  DirectionalLight,
  DynamicDrawUsage,
  Euler,
  Group,
  HemisphereLight,
  ImageBitmapLoader,
  InstancedMesh,
  LatheGeometry,
  LineSegments,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Points,
  Quaternion,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  LinearMipmapLinearFilter,
  MathUtils,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createPace } from "../home/lib/pace.js";

/*
 * Nine satellites, one per committee, over a photographic Earth.
 *
 * Earth has a radius of 10 and is centred on the origin, with north up and
 * India facing +z. The ground comes from NASA's Blue Marble, the city lights
 * from Black Marble and the clouds from one real VIIRS pass. The satellites
 * are built from primitives and drawn as instances, so the whole fleet costs a
 * handful of draw calls. Nothing renders while the scene is off screen.
 */

const EARTH = 10;
const ORBIT = 11;
const REGION = { west: 17, south: -45, size: 120, centre: 77 };
const rad = MathUtils.degToRad;

/** Longitude and latitude to a unit vector. */
function onGlobe(lon, lat) {
  const l = rad(lon - REGION.centre);
  const p = rad(lat);
  return new Vector3(
    Math.cos(p) * Math.sin(l),
    Math.sin(p),
    Math.cos(p) * Math.cos(l),
  );
}

/** A low sun in the west: day on the left, night and city lights ahead. */
const SUN = onGlobe(-1, 6);

/* ---------- Procedural textures ---------- */

function draw(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** A small repeatable random source, so every visit builds the same craft. */
function random(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Crumpled foil: flat facets, each tilted its own way. */
function foilNormals() {
  const next = random(11);
  const facets = Array.from({ length: 340 }, () => [
    next() * 256,
    next() * 256,
    (next() - 0.5) * 0.95,
    (next() - 0.5) * 0.95,
  ]);
  return draw(256, 256, (ctx, w, h) => {
    const image = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let best = 1e9;
        let second = 1e9;
        let a = facets[0];
        let b = a;
        for (const facet of facets) {
          const dx = Math.min(
            Math.abs(x - facet[0]),
            w - Math.abs(x - facet[0]),
          );
          const dy = Math.min(
            Math.abs(y - facet[1]),
            h - Math.abs(y - facet[1]),
          );
          const d = dx * dx + dy * dy * 1.6;
          if (d < best) {
            second = best;
            b = a;
            best = d;
            a = facet;
          } else if (d < second) {
            second = d;
            b = facet;
          }
        }
        // Soften the crease between the two nearest facets.
        const gap = Math.sqrt(second) - Math.sqrt(best);
        const mix = Math.max(0, 0.5 - gap / 5);
        const nx = a[2] * (1 - mix) + b[2] * mix;
        const ny = a[3] * (1 - mix) + b[3] * mix;
        const i = (y * w + x) * 4;
        const length = Math.hypot(nx, ny, 1);
        image.data[i] = (nx / length) * 127 + 128;
        image.data[i + 1] = (ny / length) * 127 + 128;
        image.data[i + 2] = (1 / length) * 127 + 128;
        image.data[i + 3] = 255;
      }
    ctx.putImageData(image, 0, 0);
  });
}

/** Solar cells with clipped corners, busbars and slight colour variation. */
function solarCells() {
  const next = random(5);
  const texture = draw(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#9fb0c4";
    ctx.fillRect(0, 0, w, h);
    const n = 8;
    const s = w / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const shade = next();
        ctx.fillStyle = `rgb(${10 + shade * 8},${20 + shade * 16},${58 + shade * 34})`;
        const [l, t, r, b, c] = [
          x * s + 1.5,
          y * s + 1.5,
          (x + 1) * s - 1.5,
          (y + 1) * s - 1.5,
          7,
        ];
        ctx.beginPath();
        ctx.moveTo(l + c, t);
        ctx.lineTo(r - c, t);
        ctx.lineTo(r, t + c);
        ctx.lineTo(r, b - c);
        ctx.lineTo(r - c, b);
        ctx.lineTo(l + c, b);
        ctx.lineTo(l, b - c);
        ctx.lineTo(l, t + c);
        ctx.fill();
        ctx.fillStyle = "rgba(190,208,230,.5)";
        for (const at of [0.25, 0.5, 0.75])
          ctx.fillRect(x * s + s * at, t, 1, b - t);
      }
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Painted panels: seams, fasteners and access hatches. */
function panelLines() {
  const next = random(23);
  const texture = draw(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#e9ebee";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(${next() > 0.5 ? "255,255,255" : "120,128,140"},${next() * 0.22})`;
      ctx.fillRect(next() * w, next() * h, 20 + next() * 70, 14 + next() * 60);
    }
    ctx.strokeStyle = "rgba(40,46,56,.6)";
    for (let i = 0; i <= 4; i++) {
      ctx.strokeRect(i * 64 + 0.5, -2, 64, h + 4);
      ctx.strokeRect(-2, i * 64 + 0.5, w + 4, 64);
    }
    ctx.fillStyle = "rgba(50,56,66,.75)";
    for (let y = 8; y < h; y += 16)
      for (let x = 8; x < w; x += 64) {
        ctx.fillRect(x - 4, y, 2, 2);
        ctx.fillRect(x + 44, y, 2, 2);
      }
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/* ---------- The satellite ---------- */

const place = (geometry, [x, y, z], [rx, ry, rz] = [0, 0, 0]) =>
  geometry.applyMatrix4(
    new Matrix4()
      .makeRotationFromEuler(new Euler(rx, ry, rz))
      .setPosition(x, y, z),
  );
const box = (w, h, d, at, turn) => place(new BoxGeometry(w, h, d), at, turn);
const rod = (r, length, at, turn, r2 = r, sides = 10) =>
  place(new CylinderGeometry(r, r2, length, sides), at, turn);

/** A strut between two points. */
function strut(r, from, to) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const turn = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    b.clone().sub(a).normalize(),
  );
  return new CylinderGeometry(r, r, a.distanceTo(b), 6)
    .applyQuaternion(turn)
    .translate(...a.add(b).multiplyScalar(0.5));
}

/** Body parts by material. +y points away from Earth and +z is forward. */
function bodyParts() {
  const corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x, z]));
  const dish = new LatheGeometry(
    Array.from({ length: 15 }, (_, i) => {
      const r = (i / 14) * 0.115;
      return new Vector2(r + 0.0001, r * r * 2.9);
    }),
    40,
  );
  const tilt = [0.95, 0, 0];
  const at = [0.01, 0.06, 0.19];
  return {
    foil: [
      box(0.2, 0.25, 0.2, [0, 0, 0]),
      box(0.13, 0.07, 0.13, [0, -0.155, 0]),
      box(0.07, 0.09, 0.05, [0.05, 0.02, -0.12]),
    ],
    white: [
      box(0.075, 0.06, 0.03, [-0.05, -0.06, 0.112]),
      box(0.05, 0.09, 0.022, [0.055, -0.045, 0.108]),
      box(0.04, 0.03, 0.03, [-0.06, 0.075, 0.11]),
      box(0.012, 0.075, 0.15, [0.103, 0.075, 0]),
      box(0.012, 0.075, 0.15, [-0.103, 0.075, 0]),
      box(0.012, 0.05, 0.1, [0.103, -0.075, 0.02]),
      box(0.012, 0.05, 0.1, [-0.103, -0.075, 0.02]),
      box(0.15, 0.012, 0.15, [0, 0.131, 0]),
      // Phased array facing Earth.
      box(0.17, 0.012, 0.1, [0, -0.13, 0.1], [0.35, 0, 0]),
      rod(0.022, 0.05, [-0.06, 0.16, -0.05]),
      rod(0.022, 0.05, [0.0, 0.16, -0.05]),
    ],
    dark: [
      // Edge frame.
      ...corners.map(([x, z]) =>
        box(0.011, 0.262, 0.011, [x * 0.101, 0, z * 0.101]),
      ),
      ...[-1, 1].flatMap((y) =>
        [-1, 1].flatMap((s) => [
          box(0.21, 0.011, 0.011, [0, y * 0.127, s * 0.101]),
          box(0.011, 0.011, 0.21, [s * 0.101, y * 0.127, 0]),
        ]),
      ),
      // Dish mount, feed and tripod.
      strut(0.008, [0.01, 0.05, 0.1], [0.01, 0.06, 0.19]),
      ...[0, 2.1, 4.2].map((a) =>
        place(
          strut(
            0.0022,
            [Math.sin(a) * 0.105, 0.032, Math.cos(a) * 0.105],
            [0, 0.112, 0],
          ),
          at,
          tilt,
        ),
      ),
      place(
        new CylinderGeometry(0.009, 0.014, 0.024, 12).translate(0, 0.108, 0),
        at,
        tilt,
      ),
      // Telescope barrel and baffle.
      rod(0.044, 0.1, [0, -0.23, 0], undefined, 0.05, 28),
      place(
        new TorusGeometry(0.049, 0.005, 8, 28),
        [0, -0.28, 0],
        [Math.PI / 2, 0, 0],
      ),
      // Star trackers, whip antennas and thrusters.
      rod(0.015, 0.045, [0.07, 0.155, 0.055], [0.5, 0, -0.5], 0.01),
      rod(0.015, 0.045, [-0.07, 0.155, 0.055], [0.5, 0, 0.5], 0.01),
      strut(0.0024, [0.08, 0.13, -0.08], [0.15, 0.34, -0.14]),
      strut(0.0024, [-0.08, 0.13, -0.08], [-0.15, 0.34, -0.14]),
      ...corners.map(([x, z]) =>
        rod(0.006, 0.026, [x * 0.075, -0.137, z * 0.085], undefined, 0.014),
      ),
      // Cable runs and a small propellant line along the body.
      strut(0.0032, [0.088, -0.11, 0.106], [0.088, 0.11, 0.106]),
      strut(0.0032, [0.08, -0.11, 0.106], [0.08, 0.11, 0.106]),
      strut(0.004, [-0.092, -0.11, 0.107], [-0.092, 0.03, 0.107]),
      box(0.05, 0.016, 0.02, [0.02, -0.105, 0.11]),
      // Solar array drives.
      rod(0.017, 0.05, [0.125, 0, 0], [0, 0, Math.PI / 2], 0.017, 16),
      rod(0.017, 0.05, [-0.125, 0, 0], [0, 0, Math.PI / 2], 0.017, 16),
    ],
    dish: [
      place(dish, at, tilt),
      place(
        new TorusGeometry(0.115, 0.0022, 6, 48),
        [0, 0.0385, 0],
        [Math.PI / 2, 0, 0],
      ).applyMatrix4(new Matrix4().makeRotationX(0.95).setPosition(...at)),
    ],
    glass: [
      rod(0.043, 0.002, [0, -0.27, 0], undefined, 0.043, 28),
      rod(0.012, 0.003, [0.081, 0.175, 0.066], [0.5, 0, -0.5]),
      rod(0.012, 0.003, [-0.081, 0.175, 0.066], [0.5, 0, 0.5]),
    ],
  };
}

/** Two wings of three hinged panels, turning about x to follow the sun. */
function wingParts() {
  const cells = [];
  const back = [];
  const frame = [];
  for (const side of [-1, 1]) {
    const yoke = 0.21 * side;
    frame.push(
      strut(0.004, [0.15 * side, 0, 0], [yoke, 0, 0.07]),
      strut(0.004, [0.15 * side, 0, 0], [yoke, 0, -0.07]),
    );
    for (let i = 0; i < 3; i++) {
      const x = side * (0.277 + i * 0.139);
      cells.push(box(0.128, 0.0025, 0.17, [x, 0.0022, 0]));
      back.push(box(0.13, 0.003, 0.172, [x, -0.0008, 0]));
      for (const z of [-0.0875, 0.0875])
        frame.push(box(0.133, 0.0065, 0.004, [x, 0, z]));
      for (const edge of [-0.0665, 0.0665])
        frame.push(box(0.004, 0.0065, 0.178, [x + edge, 0, 0]));
      if (i)
        for (const z of [-0.05, 0.05])
          frame.push(box(0.014, 0.008, 0.01, [x - side * 0.0695, 0, z]));
    }
  }
  return { cells, back, frame };
}

/* ---------- Shaders ---------- */

const pointVert = `
varying vec3 vPos;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vPos=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const earthFrag = `
uniform sampler2D uDay,uNight,uCloud;
uniform vec3 uSun;
uniform float uDrift;
varying vec3 vPos;
float hash(vec2 p){p=fract(p*vec2(.1031,.1373));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){
  float v=0.,a=.5;
  for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.17+7.3;a*=.5;}
  return v;
}
// The photograph gives the weather; noise adds the billows it is too coarse for.
float weather(vec2 uv,float billow){
  float c=texture2D(uCloud,uv).r;
  return clamp(c+(billow-.47)*1.5*smoothstep(.02,.3,c)*(1.-c*.55),0.,1.);
}
vec2 region(vec3 n){
  float lon=degrees(atan(n.x,n.z))+${REGION.centre.toFixed(1)};
  float lat=degrees(asin(clamp(n.y,-1.,1.)));
  return vec2(lon-${REGION.west.toFixed(1)},lat-(${REGION.south.toFixed(1)}))/${REGION.size.toFixed(1)};
}
void main(){
  vec3 n=normalize(vPos);
  vec3 v=normalize(cameraPosition-vPos);
  vec2 uv=region(n);
  // Fade the added detail out before it is smaller than a pixel.
  float fine=1.-smoothstep(.0006,.003,length(fwidth(uv)));
  float grain=fbm(uv*1500.)*fine;
  vec3 ground=texture2D(uDay,uv).rgb;
  ground*=1.+(grain-.47*fine)*.5;
  // Clouds float above the ground, so they shift with the view.
  vec3 t=v-n*dot(v,n);
  vec2 cuv=region(normalize(n+t*.0016))+vec2(uDrift,0.);
  float billow=mix(.47,fbm(cuv*620.),fine);
  float cloud=weather(cuv,billow);
  vec3 st=uSun-n*dot(uSun,n);
  vec2 suv=region(normalize(n+st*.0035))+vec2(uDrift,0.);
  float shade=weather(suv,mix(.47,fbm(suv*620.),fine));
  // Light the cloud tops from the side.
  float relief=clamp((cloud-shade)*1.3,-.35,.6);

  float mu=dot(n,uSun);
  float day=smoothstep(-.03,.34,mu);
  float low=exp(-pow((mu-.03)/.09,2.));
  vec3 sunlight=mix(vec3(1.,.62,.38),vec3(1.,.96,.9),smoothstep(.0,.22,mu));

  float ocean=smoothstep(.0,.035,ground.b-ground.r)*(1.-smoothstep(.08,.22,ground.g));
  float grey=dot(ground,vec3(.3,.59,.11));
  ground=mix(ground,vec3(grey)*vec3(.55,.85,1.25),ocean*.45);
  vec3 surf=pow(ground,vec3(1.08))*2.*(1.-.62*shade*(1.-cloud));
  vec3 h=normalize(uSun+v);
  float glint=pow(max(dot(n,h),0.),90.)*ocean*(1.-cloud);
  surf+=vec3(1.,.8,.55)*glint*2.6;
  surf=mix(surf,vec3(.92,.95,1.)*(1.+relief),cloud*.94);
  vec3 col=surf*sunlight*day*1.25;

  // Moonlit night side and city lights, dimmed by cloud.
  float dark=1.-smoothstep(-.12,.1,mu);
  col+=(ground*vec3(.35,.55,1.)*.05+vec3(.012,.017,.03)*cloud)*dark;
  float l=texture2D(uNight,uv).r;
  col+=(vec3(1.,.6,.26)*pow(l,1.55)*4.2+vec3(1.,.85,.62)*pow(l,5.)*4.)*dark*(1.-cloud*.8);

  // Air gathers towards the limb and reddens at the terminator.
  float rim=1.-max(dot(n,v),0.);
  vec3 air=mix(vec3(.16,.4,1.),vec3(1.,.5,.28),low*.3);
  float lit=smoothstep(-.22,.3,mu);
  col=mix(col,air*(.04+.95*lit),pow(rim,3.)*.62);
  col+=air*pow(rim,9.)*(.1+.9*lit)*.8;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const airFrag = `
uniform vec3 uSun;
varying vec3 vPos;
void main(){
  vec3 d=normalize(vPos-cameraPosition);
  float along=-dot(cameraPosition,d);
  vec3 p=cameraPosition+d*max(along,0.);
  float alt=length(p)-${EARTH.toFixed(1)};
  float mu=dot(normalize(p),uSun);
  float lit=smoothstep(-.3,.25,mu);
  float low=exp(-pow((mu+.02)/.14,2.));
  vec3 blue=mix(vec3(.2,.5,1.),vec3(1.,.5,.22),low*.6*exp(-max(alt,0.)/.05));
  float a=exp(-max(alt,0.)/.042)*1.05+exp(-max(alt,0.)/.16)*.24;
  // A thin green airglow layer survives on the night side.
  float glow=exp(-pow((alt-.15)/.022,2.))*.07;
  vec3 col=blue*a*(.09+1.1*lit)+vec3(.35,.8,.4)*glow;
  gl_FragColor=vec4(col,clamp(max(col.r,max(col.g,col.b)),0.,1.));
  gl_FragColor.rgb/=max(gl_FragColor.a,.001);
}`;

/** What metal reflects: black space, a bright limb and cloudy Earth below. */
const surroundFrag = `
uniform vec3 uSun;
varying vec3 vPos;
float hash(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}
void main(){
  vec3 d=normalize(vPos);
  float below=smoothstep(-.32,-.46,d.y);
  float limb=exp(-pow((d.y+.38)/.07,2.));
  float patches=.5+.5*sin(d.x*11.+sin(d.z*9.)*2.)*sin(d.z*13.+d.x*5.);
  float west=smoothstep(-.9,.9,dot(d,uSun));
  vec3 col=vec3(.004,.005,.008);
  col+=mix(vec3(.03,.07,.18),vec3(.5,.62,.8),patches*west)*below*(.15+west);
  col+=vec3(.25,.55,1.2)*limb*(.25+1.6*west);
  col+=vec3(1.,.86,.66)*pow(max(dot(d,uSun),0.),24.)*22.;
  gl_FragColor=vec4(col,1.);
}`;

/* ---------- The scene ---------- */

/** Rejects when the browser cannot draw the scene, and the still image stays. */
export async function createConstellation({
  host,
  labels,
  teams,
  links,
  active,
  maps,
  onSelect,
  onLost,
  signal,
}) {
  const small = host.clientWidth < 700;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const loader = new ImageBitmapLoader().setOptions({
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const bitmaps = await Promise.all(maps.map((url) => loader.loadAsync(url)));
  if (signal.aborted) return bitmaps.forEach((bitmap) => bitmap.close());

  let renderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (error) {
    bitmaps.forEach((bitmap) => bitmap.close());
    throw error;
  }
  const pace = createPace();
  const ratio = Math.min(devicePixelRatio, small ? 1.75 : 2);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const canvas = renderer.domElement;
  host.prepend(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.05, 80);
  const trash = [];
  const keep = (item) => (trash.push(item), item);
  const cap = renderer.capabilities.getMaxAnisotropy();

  const [day, night, cloud] = bitmaps.map((bitmap, i) => {
    const texture = keep(new Texture(bitmap));
    texture.flipY = false;
    texture.generateMipmaps = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = Math.min(cap, 12);
    if (i === 0) texture.colorSpace = SRGBColorSpace;
    else texture.format = RedFormat;
    texture.needsUpdate = true;
    return texture;
  });

  /* Earth and its air */
  const time = { value: 0 };
  const sun = { value: SUN };
  const earth = new Mesh(
    keep(new SphereGeometry(EARTH, 160, 120, 0, Math.PI, 0.1, 2.6)),
    keep(
      new ShaderMaterial({
        vertexShader: pointVert,
        fragmentShader: earthFrag,
        uniforms: {
          uDay: { value: day },
          uNight: { value: night },
          uCloud: { value: cloud },
          uSun: sun,
          uDrift: { value: 0 },
        },
      }),
    ),
  );
  const air = new Mesh(
    keep(new SphereGeometry(EARTH * 1.09, 96, 64)),
    keep(
      new ShaderMaterial({
        vertexShader: pointVert,
        fragmentShader: airFrag,
        uniforms: { uSun: sun },
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  );
  scene.add(earth, air);

  /* Stars and the sun's glare */
  const next = random(77);
  const count = small ? 700 : 1500;
  const starAt = new Float32Array(count * 3);
  const starSize = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const z = next() * 2 - 1;
    const a = next() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    starAt.set([r * Math.cos(a) * 60, r * Math.sin(a) * 60, z * 60], i * 3);
    starSize[i] = 0.7 + Math.pow(next(), 9) * 2.6;
  }
  const starGeometry = keep(new BufferGeometry());
  starGeometry.setAttribute("position", new BufferAttribute(starAt, 3));
  starGeometry.setAttribute("size", new BufferAttribute(starSize, 1));
  const scale = { value: 1 };
  const stars = new Points(
    starGeometry,
    keep(
      new ShaderMaterial({
        uniforms: { uScale: scale },
        vertexShader: `attribute float size;uniform float uScale;varying float vA;
          void main(){vA=min(1.,.35+size*.25);gl_PointSize=size*uScale;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.86,.92,1.,smoothstep(.5,.1,d)*vA);}`,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  );
  scene.add(stars);

  const glareGeometry = keep(new BufferGeometry());
  glareGeometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(SUN.clone().multiplyScalar(58)), 3),
  );
  scene.add(
    new Points(
      glareGeometry,
      keep(
        new ShaderMaterial({
          uniforms: { uScale: scale },
          vertexShader: `uniform float uScale;void main(){gl_PointSize=min(420.*uScale,1000.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
            float core=smoothstep(.05,.02,r);
            float halo=.035/(r*r*9.+.03)*smoothstep(1.,.2,r);
            float streak=exp(-abs(p.y)*70.)*smoothstep(1.,.0,abs(p.x))*.4;
            float a=clamp(core+halo+streak,0.,1.);
            gl_FragColor=vec4(mix(vec3(1.,.72,.42),vec3(1.),core+halo*.6),a);}`,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
        }),
      ),
    ),
  );

  /* Light: one hard sun, blue earthshine and a reflected surrounding */
  const key = new DirectionalLight("#fff0da", 4.6);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024);
  Object.assign(key.shadow.camera, {
    left: -0.75,
    right: 0.75,
    top: 0.75,
    bottom: -0.75,
    near: 0.5,
    far: 4,
  });
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.002;
  const shine = new HemisphereLight("#26324a", "#7fa6dc", 2.3);
  scene.add(key, key.target, shine);

  const surround = new Scene();
  const dome = new Mesh(
    new SphereGeometry(5, 48, 32),
    new ShaderMaterial({
      vertexShader: pointVert,
      fragmentShader: surroundFrag,
      // The sun as seen by a satellite over the middle of the fleet.
      uniforms: { uSun: { value: new Vector3(SUN.x, SUN.z, -SUN.y) } },
      side: BackSide,
    }),
  );
  surround.add(dome);
  const pmrem = new PMREMGenerator(renderer);
  const reflections = keep(pmrem.fromScene(surround, 0.01));
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  scene.environment = reflections.texture;
  scene.environmentIntensity = 1.5;

  /* The fleet */
  const crinkle = keep(foilNormals());
  crinkle.repeat.set(2, 2);
  const paint = keep(panelLines());
  const cells = keep(solarCells());
  const metal = (options) => keep(new MeshStandardMaterial(options));
  const looks = {
    foil: metal({
      color: "#ffb347",
      metalness: 1,
      roughness: 0.4,
      normalMap: crinkle,
      normalScale: new Vector2(0.34, 0.34),
    }),
    white: metal({
      color: "#b9bec6",
      map: paint,
      roughness: 0.55,
      metalness: 0.05,
    }),
    dish: metal({
      color: "#d5dae0",
      roughness: 0.38,
      metalness: 0.1,
      side: DoubleSide,
    }),
    dark: metal({ color: "#4a4f57", roughness: 0.42, metalness: 0.85 }),
    glass: metal({ color: "#0b1430", roughness: 0.06, metalness: 0.9 }),
    cells: metal({ map: cells, roughness: 0.24, metalness: 0.55 }),
    back: metal({
      color: "#b9834a",
      roughness: 0.5,
      metalness: 0.6,
      normalMap: crinkle,
      normalScale: new Vector2(0.25, 0.25),
    }),
    frame: metal({ color: "#b8bec7", roughness: 0.35, metalness: 0.9 }),
  };
  const craft = teams.map(({ x, y, look }) => ({
    up: onGlobe(REGION.centre + (x - 215) * 0.16, 15 - (y - 180) * 0.16),
    look,
    body: new Matrix4(),
    wing: new Matrix4(),
  }));
  for (const one of craft) one.at = one.up.clone().multiplyScalar(ORBIT);
  // Dishes point back towards the viewer and the arrays spread across the view.
  for (const one of craft)
    one.right = craft[one.look].at
      .clone()
      .sub(one.at)
      .cross(one.up)
      .normalize();

  const fleet = new Group();
  const meshes = { body: [], wing: [] };
  for (const [kind, parts] of [
    ["body", bodyParts()],
    ["wing", wingParts()],
  ])
    for (const [look, list] of Object.entries(parts)) {
      const mesh = new InstancedMesh(
        keep(mergeGeometries(list)),
        looks[look],
        craft.length,
      );
      list.forEach((geometry) => geometry.dispose());
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      keep(mesh);
      meshes[kind].push(mesh);
      fleet.add(mesh);
    }
  scene.add(fleet);

  /* Laser links, with a pulse running along each one */
  const ends = new Float32Array(links.length * 6);
  const run = new Float32Array(links.length * 2);
  const which = new Float32Array(links.length * 2);
  links.forEach(([a, b], i) => {
    ends.set([...craft[a].at, ...craft[b].at], i * 6);
    run.set([0, 1], i * 2);
    which.set([i, i], i * 2);
  });
  const linkGeometry = keep(new BufferGeometry());
  linkGeometry.setAttribute("position", new BufferAttribute(ends, 3));
  linkGeometry.setAttribute("run", new BufferAttribute(run, 1));
  linkGeometry.setAttribute("which", new BufferAttribute(which, 1));
  const lit = { value: new Float32Array(links.length) };
  const lasers = new LineSegments(
    linkGeometry,
    keep(
      new ShaderMaterial({
        uniforms: { uTime: time, uLit: lit },
        vertexShader: `attribute float run,which;varying float vRun,vLit,vWhich;uniform float uLit[${links.length}];
          void main(){vRun=run;vWhich=which;vLit=uLit[int(which+.5)];gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying float vRun,vLit,vWhich;uniform float uTime;
          void main(){float p=fract(uTime*.28+vWhich*.37);
            float d=min(abs(vRun-p),abs(vRun-fract(p+.5)));
            float pulse=exp(-d*d*900.);
            float a=mix(.16,.62,vLit)+pulse*mix(.35,1.,vLit);
            gl_FragColor=vec4(mix(vec3(.24,.78,1.),vec3(1.),pulse*.8),a);}`,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  );
  lasers.frustumCulled = false;
  scene.add(lasers);

  /* ---------- Camera ---------- */

  /** Where to stand to frame one satellite with the next one ahead. */
  function pose(i) {
    const { up, at, look } = craft[i];
    const ahead = craft[look].at.clone().sub(at);
    ahead.addScaledVector(up, -ahead.dot(up)).normalize();
    return { up: up.clone(), ahead };
  }
  let from = pose(active);
  let to = from;
  let view = { up: from.up.clone(), ahead: from.ahead.clone(), lift: 0 };
  let flight = 1;
  let current = active;
  const turn = { x: 0, y: 0, tx: 0, ty: 0 };
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };

  const side = new Vector3();
  const eye = new Vector3();
  const aim = new Vector3();
  const middle = new Vector3();
  const spin = new Quaternion();
  const basis = new Matrix4();

  function frameCamera() {
    side.crossVectors(view.ahead, view.up).normalize();
    middle.copy(view.up).multiplyScalar(ORBIT);
    const back = (small ? 2.7 : 2.5) * (1 + view.lift * 0.6);
    eye
      .copy(view.ahead)
      .multiplyScalar(-0.78)
      .addScaledVector(side, 0.6)
      .addScaledVector(view.up, 0.2 + view.lift * 0.3)
      .normalize();
    // Drag looks around the craft; the pointer adds a small lean.
    eye.applyQuaternion(spin.setFromAxisAngle(view.up, turn.x + lean.x * 0.12));
    side.crossVectors(view.up, eye).normalize();
    eye.applyQuaternion(spin.setFromAxisAngle(side, turn.y + lean.y * 0.07));
    camera.position.copy(middle).addScaledVector(eye, back);
    camera.up.copy(view.up);
    aim.copy(middle).addScaledVector(view.up, -0.13);
    camera.lookAt(aim);
    camera.updateMatrixWorld();

    key.target.position.copy(middle);
    key.position.copy(middle).addScaledVector(SUN, 2);
    shine.position.copy(view.up);
    basis.makeBasis(
      side.set(1, 0, 0).cross(view.up).negate().cross(view.up).normalize(),
      view.up,
      eye.crossVectors(side, view.up),
    );
    scene.environmentRotation.setFromRotationMatrix(basis);
  }

  const right = new Vector3();
  const forward = new Vector3();
  const normal = new Vector3();
  const shift = new Vector3();
  function placeFleet(t) {
    craft.forEach((one, i) => {
      const sway = calm.matches ? 0 : 1;
      const yaw = 0.02 + (i % 3) * 0.1 + Math.sin(t * 0.13 + i) * 0.07 * sway;
      right.copy(one.right).applyAxisAngle(one.up, yaw);
      forward.crossVectors(right, one.up).normalize();
      shift
        .copy(one.at)
        .addScaledVector(one.up, Math.sin(t * 0.5 + i * 2) * 0.006 * sway);
      one.body.makeBasis(right, one.up, forward).setPosition(shift);
      // Turn the arrays about their axis until they face the sun.
      normal.copy(SUN).addScaledVector(right, -SUN.dot(right)).normalize();
      forward.crossVectors(right, normal).normalize();
      one.wing.makeBasis(right, normal, forward).setPosition(shift);
      for (const mesh of meshes.body) mesh.setMatrixAt(i, one.body);
      for (const mesh of meshes.wing) mesh.setMatrixAt(i, one.wing);
    });
    for (const mesh of [...meshes.body, ...meshes.wing])
      mesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Labels ---------- */

  const spot = new Vector3();
  const seen = craft.map(() => null);
  let width = 1;
  let height = 1;
  function placeLabels() {
    // Keep small labels off the craft in front.
    spot.copy(craft[current].at).project(camera);
    const midX = ((spot.x + 1) / 2) * width;
    const midY = ((1 - spot.y) / 2) * height;
    const span = height * 0.4;
    craft.forEach((one, i) => {
      spot.copy(one.at);
      // Hidden when the planet is in the way.
      const reach = spot.distanceTo(camera.position);
      const dir = spot.clone().sub(camera.position).normalize();
      const along = -camera.position.dot(dir);
      const clear =
        along < 0 ||
        along > reach ||
        camera.position.lengthSq() - along * along > EARTH * EARTH;
      const scaleHere = 0.33 / reach;
      spot
        .addScaledVector(camera.up, i === current ? 0.4 : 0.22)
        .project(camera);
      const x = ((spot.x + 1) / 2) * width;
      const y = ((1 - spot.y) / 2) * height;
      const inside =
        clear &&
        spot.z < 1 &&
        x > 8 &&
        x < width - 8 &&
        y > 40 &&
        y < height - 20;
      seen[i] = inside
        ? { x, y: y + scaleHere * height * 0.4, near: reach }
        : null;
      const label = labels[i];
      label.style.opacity = inside
        ? i === current
          ? flight > 0.75
            ? 1
            : 0
          : Math.abs(x - midX) < span && Math.abs(y - midY) < span * 0.5
            ? 0
            : MathUtils.clamp(1.25 - reach / 7, 0.25, 0.85)
        : 0;
      label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    });
  }

  /* ---------- Loop ---------- */

  let frame = 0;
  let last = 0;
  let clock = 0;
  let visible = false;

  function step(dt) {
    clock += dt;
    time.value = clock;
    if (flight < 1) {
      flight = calm.matches ? 1 : Math.min(1, flight + dt / 1.9);
      const e =
        flight < 0.5 ? 4 * flight ** 3 : 1 - Math.pow(-2 * flight + 2, 3) / 2;
      view.up.copy(from.up).lerp(to.up, e).normalize();
      // Turn by the shorter way, staying level with the ground.
      const angle =
        Math.atan2(
          middle.crossVectors(from.ahead, to.ahead).dot(view.up),
          from.ahead.dot(to.ahead),
        ) * e;
      view.ahead
        .copy(from.ahead)
        .applyAxisAngle(view.up, angle)
        .addScaledVector(view.up, -view.ahead.dot(view.up))
        .normalize();
      view.lift = Math.sin(Math.PI * e);
    }
    const ease = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
    for (const v of [turn, lean]) {
      v.x += (v.tx - v.x) * ease;
      v.y += (v.ty - v.y) * ease;
    }
    links.forEach(([a, b], i) => {
      const goal = a === current || b === current ? 1 : 0;
      lit.value[i] += (goal - lit.value[i]) * ease;
    });
    earth.material.uniforms.uDrift.value = clock * 0.000035;
    placeFleet(clock);
    frameCamera();
    renderer.render(scene, camera);
    placeLabels();
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(ratio * pace.quality);
    renderer.setSize(width, height, false);
    scale.value = ratio * pace.quality;
    camera.aspect = width / height;
    // Narrow screens need a wider lens to keep the arrays in the frame.
    camera.fov = camera.aspect < 0.95 ? 42 : 34;
    // On wide screens the list covers the left side, so sit to the right.
    if (small) camera.clearViewOffset();
    else camera.setViewOffset(width, height, -width * 0.1, 0, width, height);
    camera.updateProjectionMatrix();
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    // Trade sharpness for speed on slower graphics.
    if (pace(now)) resize();
    step(dt);
  }
  function wake() {
    const run = visible && !document.hidden && !calm.matches;
    if (run && !frame) {
      last = 0;
      frame = requestAnimationFrame(loop);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    if (visible && calm.matches) step(0);
  }

  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  const fit = new ResizeObserver(() => {
    resize();
    if (!frame) step(0);
  });

  /* ---------- Pointer ---------- */

  let grab = null;
  const near = (event) => {
    const rect = host.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let best = -1;
    let distance = 46;
    seen.forEach((at, i) => {
      if (!at || i === current) return;
      const d = Math.hypot(at.x - x, at.y - y);
      if (d < distance) [best, distance] = [i, d];
    });
    return best;
  };
  const listen = (target, type, handler) =>
    target.addEventListener(type, handler, { signal });
  listen(host, "pointerdown", (event) => {
    grab = { x: event.clientX, y: event.clientY, tx: turn.tx, ty: turn.ty };
    grab.moved = false;
  });
  listen(window, "pointermove", (event) => {
    if (grab) {
      const dx = event.clientX - grab.x;
      const dy = event.clientY - grab.y;
      if (Math.hypot(dx, dy) > 6) grab.moved = true;
      turn.tx = grab.tx - dx * 0.006;
      turn.ty = MathUtils.clamp(grab.ty - dy * 0.004, -0.5, 0.7);
      if (calm.matches && visible) step(0);
      return;
    }
    if (event.pointerType !== "mouse" || !visible) return;
    lean.tx = event.clientX / innerWidth - 0.5;
    lean.ty = event.clientY / innerHeight - 0.5;
    if (host.contains(event.target))
      host.style.cursor = near(event) < 0 ? "grab" : "pointer";
  });
  listen(window, "pointerup", (event) => {
    if (grab && !grab.moved && host.contains(event.target)) {
      const hit = near(event);
      if (hit >= 0) onSelect(hit);
    }
    grab = null;
  });
  listen(window, "pointercancel", () => (grab = null));
  listen(document, "visibilitychange", wake);
  listen(calm, "change", wake);
  listen(canvas, "webglcontextlost", (event) => {
    event.preventDefault();
    onLost();
  });

  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    watch.disconnect();
    fit.disconnect();
    trash.forEach((item) => item.dispose());
    bitmaps.forEach((bitmap) => bitmap.close());
    key.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  signal.addEventListener("abort", dispose, { once: true });

  try {
    resize();
    await renderer.compileAsync(scene, camera);
  } catch (error) {
    dispose();
    throw error;
  }
  if (signal.aborted) return;
  step(0);
  fit.observe(host);
  watch.observe(host);

  return {
    select(i) {
      if (i === current) return;
      from = { up: view.up.clone(), ahead: view.ahead.clone() };
      to = pose(i);
      current = i;
      flight = 0;
      turn.tx = turn.ty = 0;
      if (!frame) {
        flight = 0.999;
        step(1);
      }
    },
  };
}

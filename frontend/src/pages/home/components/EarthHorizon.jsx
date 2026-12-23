import { useEffect, useRef } from "react";
import { canDraw3d } from "../../../lib/graphics.js";
import { createPace } from "../lib/pace.js";
import cloudLarge from "../assets/earth/hero-cloud-3k.webp";
import cloudSmall from "../assets/earth/hero-cloud-1k.webp";
import dayLarge from "../assets/earth/hero-day-4k.webp";
import daySmall from "../assets/earth/hero-day-2k.webp";
import nightLarge from "../assets/earth/hero-night-3k.webp";
import nightSmall from "../assets/earth/hero-night-1k.webp";

/*
 * Earth rising from the bottom of the hero, rendered per pixel in WebGL from
 * NASA's Blue Marble (ground), Black Marble (city lights) and one real VIIRS
 * pass (clouds). The textures cover only what the hero can show, 29-107° E and
 * 15° S-44° N, so keep the camera within that range.
 *
 * The planet is a large disc whose top edge is the horizon. Each pixel inside
 * the disc becomes a point on the sphere, is turned into latitude and
 * longitude and lit by a low sun: daylight with ocean glint on the left, city
 * lights on the night side, a blue atmosphere along the limb. India sits just
 * below the horizon and the planet sways slowly.
 */

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uCloud;
uniform vec2 uRes;
uniform vec3 uDisc;   // centre x, centre y (px, GL coords), radius (px)
uniform mat3 uBasis;  // screen right, up, out -> Earth coordinates
uniform vec3 uSun;    // in screen space
uniform float uTime;
uniform float uFade;

const float PI=3.14159265;

float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){
  float v=0.,a=.5;
  for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}
  return v;
}

void main(){
  vec2 frag=gl_FragCoord.xy;
  vec2 q=(frag-uDisc.xy)/uDisc.z;
  float r=length(q);
  float px=1.5/uDisc.z;
  vec3 col=vec3(0.);
  float alpha=0.;

  // Faint violet nebula drifting in the sky above the limb.
  vec2 s=frag/uRes;
  float sky=1.-smoothstep(1.-px*2.,1.,r);
  if(sky>0.){
    vec2 np=s*vec2(2.6,1.6)+vec2(uTime*.004,0.);
    float band=exp(-pow((s.y-.62+.35*(s.x-.75))*4.2,2.))*smoothstep(.2,.95,s.x);
    // Most of the sky is outside the band, so skip the noise there.
    float w=band>.01?fbm(np+fbm(np*1.7+uTime*.01)*1.6):0.;
    float neb=pow(w,3.2)*band*1.4;
    vec3 nc=mix(vec3(.16,.08,.32),vec3(.55,.42,.95),pow(w,4.)*1.6);
    col+=nc*neb*sky;
  }

  // Atmosphere glow outside the limb, brightest towards the sun.
  vec2 limbDir=normalize(q+1e-5);
  float litLimb=clamp(dot(vec3(limbDir,0.),uSun)*.75+.45,0.,1.);
  float out_=max(r-1.,0.)*uDisc.z;
  float glow=exp(-out_/(uRes.y*.022))*.85+exp(-out_/(uRes.y*.12))*.22;
  col+=vec3(.32,.62,1.)*glow*litLimb*sky;

  if(r<1.+px){
    float z=sqrt(max(0.,1.-r*r));
    vec3 n=vec3(q,z);
    vec3 e=normalize(uBasis*n);
    float lat=asin(clamp(e.y,-1.,1.));
    float lon=atan(e.x,e.z);
    vec2 uv=(vec2(degrees(lon),-degrees(lat))-vec2(29.,-44.))/vec2(78.,59.);
    vec2 cuv=uv+vec2(uTime*.00006,0.);

    // Break up the edges of the clouds so they stay crisp up close.
    float grain=fbm(uv*vec2(620.,470.));
    float cloud=texture2D(uCloud,cuv).r;
    cloud=clamp(cloud+(grain-.48)*cloud*(1.-cloud)*2.2,0.,1.);
    // The sun is up and to the left, so shadows fall down and to the right.
    float shade=texture2D(uCloud,cuv+vec2(-.0032,-.0026)).r;

    vec3 day=texture2D(uDay,uv).rgb;
    float water=smoothstep(.03,.16,day.b-day.r)*(1.-smoothstep(.4,.6,day.g));
    day=pow(day,vec3(1.08))*(.93+.14*grain);
    day=mix(day,day*vec3(.5,.78,.86)+vec3(0.,.012,.02),water);
    float night=texture2D(uNight,uv).r;

    float ndl=dot(n,uSun);
    float lit=smoothstep(-.12,.32,ndl);
    vec3 warm=mix(vec3(1.,.66,.42),vec3(1.),smoothstep(-.02,.34,ndl));

    vec3 surf=day*(.05+1.6*max(ndl,0.))*lit*warm*(1.-shade*.55*(1.-cloud));
    vec3 h=normalize(uSun+vec3(0.,0.,1.));
    float gloss=pow(max(dot(n,h),0.),60.)+.18*pow(max(dot(n,h),0.),9.);
    surf+=vec3(1.,.93,.82)*gloss*water*lit*.8*(1.-shade*.6);
    vec3 top=vec3(.95,.97,1.)*(.05+1.02*pow(max(ndl,0.),.8))*lit*warm;
    surf=mix(surf,top*(.86+.2*grain),cloud*.94);

    float dark=1.-smoothstep(-.18,.12,ndl);
    float lights=night*dark*(1.-cloud*.75);
    surf+=vec3(1.,.72,.38)*lights*1.7;

    // Rayleigh tint and haze thickening towards the limb.
    float fres=pow(1.-z,2.6);
    surf=mix(surf,vec3(.36,.6,1.)*(.1+.9*lit),fres*.62);
    surf+=vec3(.25,.5,1.)*pow(1.-z,7.)*(.25+.75*lit)*.8;

    // Cinematic falloff into the bottom of the frame.
    surf*=mix(.66,1.,smoothstep(0.,.5,s.y));

    float edge=1.-smoothstep(1.-px,1.+px,r);
    col=mix(col,surf,edge);
    alpha=max(alpha,edge);
  }

  float a=clamp(max(alpha,max(col.r,max(col.g,col.b))),0.,1.);
  // A little noise hides banding in the dark sky.
  col+=(hash(frag+uTime)-.5)/255.*step(.004,a);
  gl_FragColor=vec4(max(col,0.)*uFade,a*uFade);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}

function decode(url) {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  return img.decode().then(() => img);
}

/* Upload only once the effect knows it is still live: a discarded run
   sharing the same context must never touch the bound texture units. */
function upload(gl, unit, img) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  // Keeps the ground sharp where it tilts away near the horizon.
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso)
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}

const rad = (d) => (d * Math.PI) / 180;

/** Screen axes (right, up, out) expressed in Earth coordinates, column-major. */
function basis(lat, lon) {
  const [sa, ca, so, co] = [
    Math.sin(lat),
    Math.cos(lat),
    Math.sin(lon),
    Math.cos(lon),
  ];
  const east = [co, 0, -so];
  const north = [-sa * so, ca, -sa * co];
  const out = [ca * so, sa, ca * co];
  return new Float32Array([...east, ...north, ...out]);
}

/**
 * hostRef: the element whose pointer moves tilt the view a little.
 * limb: where the horizon sits, as a fraction of the canvas height from the top.
 * onStatus: called with "ready" once the planet is drawn, or "failed".
 */
export default function EarthHorizon({ hostRef, limb = 0.64, onStatus }) {
  const canvasRef = useRef(null);
  const statusRef = useRef(onStatus);
  statusRef.current = onStatus;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    if (!canDraw3d()) {
      statusRef.current?.("failed");
      return;
    }
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    });
    if (!gl) {
      statusRef.current?.("failed");
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let program;
    let vs;
    let fs;
    try {
      program = gl.createProgram();
      vs = compile(gl, gl.VERTEX_SHADER, VERT);
      fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error("link");
    } catch {
      gl.deleteProgram(program);
      statusRef.current?.("failed");
      return;
    } finally {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
    }
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    for (const n of [
      "uDay",
      "uNight",
      "uCloud",
      "uRes",
      "uDisc",
      "uBasis",
      "uSun",
      "uTime",
      "uFade",
    ])
      u[n] = gl.getUniformLocation(program, n);

    const sun = [-0.56, 0.44, 0.7];
    const len = Math.hypot(...sun);
    gl.uniform3f(u.uSun, sun[0] / len, sun[1] / len, sun[2] / len);

    const pace = createPace();
    const st = {
      w: 1,
      h: 1,
      dpr: 1,
      raf: 0,
      visible: true,
      ready: false,
      disposed: false,
      start: 0,
      tilt: [0, 0],
      tiltTarget: [0, 0],
      textures: [],
    };

    function layout() {
      const b = canvas.getBoundingClientRect();
      let dpr = Math.min(window.devicePixelRatio || 1, 2) * pace.quality;
      const budget = 4.4e6;
      if (b.width * b.height * dpr * dpr > budget)
        dpr = Math.max(0.75, Math.sqrt(budget / (b.width * b.height)));
      st.dpr = dpr;
      st.w = Math.max(1, Math.round(b.width * dpr));
      st.h = Math.max(1, Math.round(b.height * dpr));
      canvas.width = st.w;
      canvas.height = st.h;
      gl.viewport(0, 0, st.w, st.h);
      gl.uniform2f(u.uRes, st.w, st.h);
      const R = Math.max(st.w * 1.28, st.h * 1.12);
      const apex = st.h * (1 - limb);
      gl.uniform3f(u.uDisc, st.w / 2, apex - R, R);
      if (st.ready && (reduced.matches || !st.visible)) draw(performance.now());
    }

    function draw(now) {
      const t = reduced.matches ? 0 : (now - st.start) / 1000;
      st.tilt[0] += (st.tiltTarget[0] - st.tilt[0]) * 0.04;
      st.tilt[1] += (st.tiltTarget[1] - st.tilt[1]) * 0.04;
      // Disc centre over the southern Indian Ocean puts India near the limb.
      const lat = rad(-50 + st.tilt[1] * 2.5);
      const lon = rad(68 + Math.sin(t * 0.05) * 5 + st.tilt[0] * 4);
      gl.uniformMatrix3fv(u.uBasis, false, basis(lat, lon));
      gl.uniform1f(u.uTime, t);
      gl.uniform1f(u.uFade, Math.min(1, reduced.matches ? 1 : t / 1.6));
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function loop(now) {
      st.raf = 0;
      if (st.disposed || !st.visible || document.hidden) return;
      draw(now);
      if (pace(now)) layout();
      if (!reduced.matches) st.raf = requestAnimationFrame(loop);
    }
    const startLoop = () => {
      if (!st.raf && st.ready && !st.disposed)
        st.raf = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const b = host.getBoundingClientRect();
      st.tiltTarget = [
        (e.clientX - b.left) / b.width - 0.5,
        (e.clientY - b.top) / b.height - 0.5,
      ];
    };
    const ro = new ResizeObserver(layout);
    const io = new IntersectionObserver(([en]) => {
      st.visible = en.isIntersecting;
      if (st.visible) startLoop();
    });
    const onVis = () => !document.hidden && startLoop();
    const onLoss = () => {
      st.ready = false;
      statusRef.current?.("failed");
    };
    canvas.addEventListener("webglcontextlost", onLoss);

    const big =
      gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 &&
      window.innerWidth > 900 &&
      !navigator.connection?.saveData;
    const maps = big
      ? [dayLarge, nightLarge, cloudLarge]
      : [daySmall, nightSmall, cloudSmall];
    Promise.all(maps.map(decode))
      .then((images) => {
        if (st.disposed || gl.isContextLost()) return;
        st.textures = images.map((img, unit) => upload(gl, unit, img));
        gl.uniform1i(u.uDay, 0);
        gl.uniform1i(u.uNight, 1);
        gl.uniform1i(u.uCloud, 2);
        st.ready = true;
        st.start = performance.now();
        layout();
        ro.observe(canvas);
        io.observe(canvas);
        host.addEventListener("pointermove", onMove);
        document.addEventListener("visibilitychange", onVis);
        draw(performance.now());
        statusRef.current?.("ready");
        startLoop();
      })
      .catch(() => statusRef.current?.("failed"));

    return () => {
      canvas.removeEventListener("webglcontextlost", onLoss);
      st.disposed = true;
      cancelAnimationFrame(st.raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      st.textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [hostRef, limb]);

  return <canvas ref={canvasRef} className="nx-earth" aria-hidden="true" />;
}

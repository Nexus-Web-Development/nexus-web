import { useEffect, useRef } from "react";
import { canDraw3d } from "../../../lib/graphics.js";
import wordmarkUrl from "../assets/nexus-wordmark.webp";

/*
 * The NEXUS wordmark (the logo's own letterforms) as a living glyph matrix.
 *
 * Every cell of a grid samples the logo and draws a monospace glyph whose
 * density follows the logo's coverage, tinted with the logo's own colours.
 * It fades in over the solid wordmark. Near the pointer a lens
 * magnifies the grid, splits it into RGB and reveals the crisp logo beneath.
 */

const RAMP = " .:-=+*#%@"; // density ramp, index 0 is empty
const NOISE = "01<>/\\|[]{}+=NEXUS$&?#*%@:;~^";
const GLYPHS = (RAMP + NOISE).slice(0, 32); // 32 glyphs × 64 px = 2048 px atlas
const GLYPH_SIZE = 64;

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
uniform sampler2D uLogo;
uniform sampler2D uAtlas;
uniform vec4 uRect;
uniform vec2 uRes;
uniform float uCell;
uniform float uTime;
uniform vec2 uMouse;
uniform float uHover;
uniform float uRadius;
uniform float uMotion;

const float GLYPHS = 32.0;
const float RAMP = 10.0;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}

vec4 logoAt(vec2 px){
  vec2 uv=(px-uRect.xy)/uRect.zw;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec4(0.);
  return texture2D(uLogo,vec2(uv.x,1.-uv.y));
}

float glyph(float i,vec2 c){
  if(c.x<0.||c.x>1.)return 0.;
  return texture2D(uAtlas,vec2((i+c.x)/GLYPHS,1.-c.y)).r;
}

void main(){
  vec2 frag=gl_FragCoord.xy;
  vec2 cid=floor(frag/uCell);
  vec2 cuv=fract(frag/uCell);
  vec2 center=(cid+.5)*uCell;

  vec2 d=center-uMouse;
  float lens=uHover*(1.-smoothstep(0.,uRadius,length(d)));
  vec2 samplePx=center-d*lens*.32;

  vec4 L=logoAt(samplePx);
  float cover=L.a;
  float h=hash(cid);

  vec2 mid=uRect.xy+uRect.zw*.5;

  float gi=floor(clamp(cover*1.15,0.,.999)*RAMP);
  float tick=floor(uTime*7.+h*31.);
  float flick=hash(cid+tick)*uMotion;
  if(cover>.04&&flick>.986-lens*.3)gi=RAMP+floor(hash(cid+tick*1.73)*(GLYPHS-RAMP));

  float split=.07+lens*.22;
  vec3 g=vec3(glyph(gi,cuv+vec2(split,0.)),glyph(gi,cuv),glyph(gi,cuv-vec2(split,0.)));

  vec3 tint=L.a>.01?L.rgb:vec3(.6,.8,1.);
  vec3 col=min(g*1.7,1.)*tint*(.45+.75*cover);

  float dotm=1.-smoothstep(.05,.13,length(cuv-.5));
  float wave=.5+.5*sin(cid.x*.13+cid.y*.09-uTime*.7);
  vec2 rv=(frag-mid)/(uRect.zw*vec2(.6,2.2));
  float vig=1.-smoothstep(.5,1.,length(rv));
  float amb=dotm*(.05+.09*wave+lens*.35)*(1.-step(.04,cover))*vig;
  col+=vec3(.55,.75,1.)*amb;

  vec4 crisp=logoAt(frag-(frag-uMouse)*lens*.32);
  float reveal=smoothstep(.15,.9,lens)*.92;
  // A solid base under the glyphs keeps the letterforms sharp.
  col=max(col,crisp.rgb*crisp.a*.5);
  col=mix(col,crisp.rgb*crisp.a,reveal*step(.01,crisp.a));

  float a=clamp(max(col.r,max(col.g,col.b)),0.,1.);
  gl_FragColor=vec4(col,a);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}

function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = GLYPHS.length * GLYPH_SIZE;
  c.height = GLYPH_SIZE;
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `700 ${GLYPH_SIZE * 0.78}px "JetBrains Mono Variable", ui-monospace, monospace`;
  [...GLYPHS].forEach((ch, i) =>
    x.fillText(ch, i * GLYPH_SIZE + GLYPH_SIZE / 2, GLYPH_SIZE * 0.54),
  );
  return c;
}

function texture(gl, source, mipmap) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (mipmap) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  return t;
}

/**
 * hostRef: the element the canvas covers and that receives pointer input.
 * slotRef: the box inside it where the artwork is drawn.
 * src, aspect: the artwork and its width / height ratio.
 * cols: how many glyph cells span the artwork's width.
 * onStatus: called with "ready" after the first frame or "failed".
 */
export default function LogoMatrix({
  hostRef,
  slotRef,
  onStatus,
  src = wordmarkUrl,
  aspect = 1336 / 194,
  cols = 210,
}) {
  const canvasRef = useRef(null);
  const statusRef = useRef(onStatus);
  statusRef.current = onStatus;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    const slot = slotRef.current;
    if (!canvas || !host || !slot) return;

    if (!canDraw3d()) {
      statusRef.current?.("failed");
      return;
    }
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: "high-performance",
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
    for (const name of [
      "uLogo",
      "uAtlas",
      "uRect",
      "uRes",
      "uCell",
      "uTime",
      "uMouse",
      "uHover",
      "uRadius",
      "uMotion",
    ])
      u[name] = gl.getUniformLocation(program, name);

    const state = {
      dpr: 1,
      w: 0,
      h: 0,
      rect: [0, 0, 1, 1],
      cell: 8,
      mouse: [-9999, -9999],
      target: [-9999, -9999],
      hover: 0,
      hoverTarget: 0,
      visible: true,
      raf: 0,
      textures: [],
      disposed: false,
    };

    function layout() {
      const hb = host.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      const budget = 3.4e6;
      if (hb.width * hb.height * dpr * dpr > budget)
        dpr = Math.max(1, Math.sqrt(budget / (hb.width * hb.height)));
      state.dpr = dpr;
      state.w = Math.max(1, Math.round(hb.width * dpr));
      state.h = Math.max(1, Math.round(hb.height * dpr));
      canvas.width = state.w;
      canvas.height = state.h;
      // Fit the artwork inside the slot.
      let lw = sb.width;
      let lh = lw / aspect;
      if (lh > sb.height) {
        lh = sb.height;
        lw = lh * aspect;
      }
      const lx = sb.left - hb.left + (sb.width - lw) / 2;
      const ly = sb.top - hb.top + (sb.height - lh) / 2;
      state.rect = [lx * dpr, (hb.height - ly - lh) * dpr, lw * dpr, lh * dpr];
      state.cell = Math.max(4, Math.round(lw / cols)) * dpr;
      gl.viewport(0, 0, state.w, state.h);
      if (reduced.matches) draw(performance.now());
    }

    function draw(now) {
      const motion = reduced.matches ? 0 : 1;
      state.mouse[0] += (state.target[0] - state.mouse[0]) * 0.16;
      state.mouse[1] += (state.target[1] - state.mouse[1]) * 0.16;
      state.hover += (state.hoverTarget - state.hover) * 0.08;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4fv(u.uRect, state.rect);
      gl.uniform2f(u.uRes, state.w, state.h);
      gl.uniform1f(u.uCell, state.cell);
      gl.uniform1f(u.uTime, motion ? now / 1000 : 0);
      gl.uniform2fv(u.uMouse, state.mouse);
      gl.uniform1f(u.uHover, state.hover);
      gl.uniform1f(u.uRadius, state.rect[2] * 0.16);
      gl.uniform1f(u.uMotion, motion);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function loop(now) {
      state.raf = 0;
      if (state.disposed || !state.visible || document.hidden) return;
      draw(now);
      if (!reduced.matches) state.raf = requestAnimationFrame(loop);
    }
    function start() {
      if (!state.raf && !state.disposed)
        state.raf = requestAnimationFrame(loop);
    }

    function onMove(e) {
      const hb = host.getBoundingClientRect();
      state.target = [
        (e.clientX - hb.left) * state.dpr,
        (hb.height - (e.clientY - hb.top)) * state.dpr,
      ];
      if (state.hover < 0.01) state.mouse = [...state.target];
      state.hoverTarget = 1;
      if (reduced.matches) {
        state.mouse = [...state.target];
        state.hover = 1;
        draw(performance.now());
      }
    }
    function onLeave() {
      state.hoverTarget = 0;
      if (reduced.matches) {
        state.hover = 0;
        draw(performance.now());
      }
    }

    const ro = new ResizeObserver(layout);
    const io = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      if (state.visible) start();
    });
    const onVisibility = () => !document.hidden && start();

    const img = new Image();
    img.decoding = "async";
    img.src = src;
    Promise.all([
      img.decode(),
      document.fonts?.load('700 40px "JetBrains Mono Variable"') ??
        Promise.resolve(),
    ])
      .then(() => {
        if (state.disposed) return;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE0);
        state.textures.push(texture(gl, img, false));
        gl.activeTexture(gl.TEXTURE1);
        state.textures.push(texture(gl, makeAtlas(), true));
        gl.uniform1i(u.uLogo, 0);
        gl.uniform1i(u.uAtlas, 1);
        layout();
        ro.observe(host);
        ro.observe(slot);
        io.observe(host);
        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerdown", onMove);
        host.addEventListener("pointerleave", onLeave);
        document.addEventListener("visibilitychange", onVisibility);
        statusRef.current?.("ready");
        draw(performance.now());
        start();
      })
      .catch(() => statusRef.current?.("failed"));

    return () => {
      state.disposed = true;
      cancelAnimationFrame(state.raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onMove);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      state.textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [hostRef, slotRef, src, aspect, cols]);

  return <canvas ref={canvasRef} className="nx-matrix" aria-hidden="true" />;
}

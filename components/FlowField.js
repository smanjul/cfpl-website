"use client";

import { useEffect, useRef } from "react";

// Hero background: a real two-dimensional turbulence simulation on the GPU.
//
// Solves the vorticity–streamfunction form of the 2-D Navier–Stokes equations
// on a periodic grid:
//     d(omega)/dt + u . grad(omega) = F - mu * omega,     laplacian(psi) = -omega
// with u = (d psi/dy, -d psi/dx). Vorticity is advected semi-Lagrangian with a
// limited bicubic interpolant (keeps filaments sharp), psi is relaxed by
// warm-started Jacobi sweeps, F is a weak small-scale forcing and mu a linear
// drag. What is drawn is the vorticity field itself.

// <core>
const SPEED = 1.0;        // simulation time units per 1/60 s. Lower = calmer.
const JACOBI = 30;        // Poisson relaxation sweeps per step
const DRAG = 0.0006;      // linear drag (per time unit)
const FORCE = 1.1e-5;     // forcing amplitude per mode
const FORCE_LAMBDA = 26;  // forcing wavelength in grid cells
const OMEGA_SCALE = 0.034; // vorticity that maps to full colour
const N_INIT = 28;
const N_FORCE = 8;

const VS = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform ivec2 uN;
out vec4 o;
ivec2 wrap(ivec2 q){ return (q + uN * 8) % uN; }
float fr(sampler2D t, ivec2 q){ return texelFetch(t, wrap(q), 0).r; }
vec4 cw(float f){
  return vec4(f*(-0.5+f*(1.0-0.5*f)), 1.0+f*f*(-2.5+1.5*f),
              f*(0.5+f*(2.0-1.5*f)), f*f*(-0.5+0.5*f));
}
// Catmull-Rom sample of the red channel; lim > 0.5 clamps to the local cell range
float cubic(sampler2D t, vec2 s, float lim){
  vec2 b = floor(s); vec2 f = s - b; ivec2 i = ivec2(b);
  vec4 wx = cw(f.x), wy = cw(f.y);
  float acc = 0.0;
  for (int j = 0; j < 4; j++) {
    float row = wx.x*fr(t,i+ivec2(-1,j-1)) + wx.y*fr(t,i+ivec2(0,j-1))
              + wx.z*fr(t,i+ivec2(1,j-1))  + wx.w*fr(t,i+ivec2(2,j-1));
    acc += wy[j]*row;
  }
  if (lim > 0.5) {
    float a = fr(t,i), b2 = fr(t,i+ivec2(1,0)), c = fr(t,i+ivec2(0,1)), d = fr(t,i+ivec2(1,1));
    acc = clamp(acc, min(min(a,b2),min(c,d)), max(max(a,b2),max(c,d)));
  }
  return acc;
}`;

const FS_INIT = COMMON + `
uniform vec4 uM[${N_INIT}];
uniform float uPsi;
void main(){
  vec2 x = floor(gl_FragCoord.xy);
  float s = 0.0;
  for (int j = 0; j < ${N_INIT}; j++) {
    vec4 m = uM[j];
    float a = m.w;
    if (uPsi > 0.5) a /= dot(m.xy, m.xy);
    s += a * cos(dot(m.xy, x) + m.z);
  }
  o = vec4(s, 0.0, 0.0, 1.0);
}`;

const FS_JACOBI = COMMON + `
uniform sampler2D uPsiT, uOm;
uniform float uInv;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  float s = fr(uPsiT,p+ivec2(-1,0)) + fr(uPsiT,p+ivec2(1,0))
          + fr(uPsiT,p+ivec2(0,-1)) + fr(uPsiT,p+ivec2(0,1));
  o = vec4((s + texelFetch(uOm,p,0).r) * uInv, 0.0, 0.0, 1.0);
}`;

const FS_VEL = COMMON + `
uniform sampler2D uPsiT;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  float u =  0.5*(fr(uPsiT,p+ivec2(0,1)) - fr(uPsiT,p+ivec2(0,-1)));
  float v = -0.5*(fr(uPsiT,p+ivec2(1,0)) - fr(uPsiT,p+ivec2(-1,0)));
  o = vec4(u, v, 0.0, 1.0);
}`;

const FS_ADVECT = COMMON + `
uniform sampler2D uVel, uOm;
uniform float uDt, uDrag, uFA;
uniform vec4 uF[${N_FORCE}];
vec2 velAt(vec2 s){
  vec2 b = floor(s); vec2 f = s - b; ivec2 i = ivec2(b);
  vec2 a = texelFetch(uVel, wrap(i), 0).xy;
  vec2 b1 = texelFetch(uVel, wrap(i+ivec2(1,0)), 0).xy;
  vec2 c = texelFetch(uVel, wrap(i+ivec2(0,1)), 0).xy;
  vec2 d = texelFetch(uVel, wrap(i+ivec2(1,1)), 0).xy;
  return mix(mix(a,b1,f.x), mix(c,d,f.x), f.y);
}
void main(){
  vec2 x = floor(gl_FragCoord.xy);
  vec2 u0 = texelFetch(uVel, ivec2(x), 0).xy;
  vec2 um = velAt(x - 0.5*uDt*u0);          // midpoint back-trace
  float w = cubic(uOm, x - uDt*um, 1.0);
  float F = 0.0;
  for (int j = 0; j < ${N_FORCE}; j++) F += cos(dot(uF[j].xy, x) + uF[j].z);
  w += uDt * (uFA*F - uDrag*w);
  o = vec4(w, 0.0, 0.0, 1.0);
}`;

const FS_SHOW = COMMON + `
uniform sampler2D uOm;
uniform vec2 uRes;
uniform float uScale;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float w = cubic(uOm, uv*vec2(uN) - 0.5, 0.0) / uScale;
  float m = 1.0 - exp(-1.6*abs(w));
  vec3 bg = vec3(0.010, 0.022, 0.070);
  vec3 lo, mid, hi;
  if (w > 0.0) { lo = vec3(0.42,0.17,0.05); mid = vec3(0.93,0.52,0.16); hi = vec3(1.00,0.93,0.70); }
  else         { lo = vec3(0.04,0.16,0.50); mid = vec3(0.10,0.58,0.95); hi = vec3(0.78,0.97,1.00); }
  vec3 c = mix(bg, lo, smoothstep(0.04, 0.42, m));
  c = mix(c, mid, smoothstep(0.34, 0.76, m));
  c = mix(c, hi,  smoothstep(0.72, 1.0, m));
  o = vec4(c, 1.0);
}`;

function startFlow(canvas, onReady) {
  const gl = canvas.getContext("webgl2", {
    alpha: false, antialias: false, depth: false, stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;
  const hasFloat = !!gl.getExtension("EXT_color_buffer_float");
  if (!hasFloat && !gl.getExtension("EXT_color_buffer_half_float")) return null;
  const IFMT = hasFloat ? gl.RGBA32F : gl.RGBA16F;
  const TYPE = hasFloat ? gl.FLOAT : gl.HALF_FLOAT;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, "aPos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name.replace("[0]", "");
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  let P;
  try {
    P = {
      init: program(FS_INIT), jacobi: program(FS_JACOBI), vel: program(FS_VEL),
      advect: program(FS_ADVECT), show: program(FS_SHOW),
    };
  } catch (e) {
    console.warn("FlowField: shader setup failed", e);
    return null;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // ── Grid: ~2 CSS px per cell on desktop ────────────────────────────────
  const cssW = Math.max(canvas.clientWidth, 1), cssH = Math.max(canvas.clientHeight, 1);
  const small = cssW < 900;
  let NY = small ? 320 : 512;
  let NX = Math.round((NY * cssW) / cssH);
  const maxNX = small ? 512 : 1152;
  if (NX > maxNX) { NY = Math.round((NY * maxNX) / NX); NX = maxNX; }
  NX = Math.max(NX, 96); NY = Math.max(NY, 96);

  const targets = [];
  function target() {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, IFMT, NX, NY, 0, gl.RGBA, TYPE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    targets.push({ tex, fbo });
    return { tex, fbo };
  }
  let om = [target(), target()];
  let psi = [target(), target()];
  const vel = target();
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;

  function use(prog, dst, textures) {
    gl.useProgram(prog.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
    if (dst) gl.viewport(0, 0, NX, NY);
    else gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2i(prog.u.uN, NX, NY);
    let unit = 0;
    for (const name in textures) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, textures[name].tex);
      gl.uniform1i(prog.u[name], unit++);
    }
  }
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  // ── Initial condition: random Fourier modes, psi set consistently ──────
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function mode(lambda) {
    for (;;) {
      const th = Math.random() * TAU;
      const m = Math.round((NX / lambda) * Math.cos(th));
      const n = Math.round((NY / lambda) * Math.sin(th));
      if (m !== 0 || n !== 0) return [(TAU * m) / NX, (TAU * n) / NY];
    }
  }
  const initModes = new Float32Array(N_INIT * 4);
  for (let j = 0; j < N_INIT; j++) {
    const lambda = Math.exp(rnd(Math.log(18), Math.log(Math.min(NX, NY) * 0.3)));
    const [kx, ky] = mode(lambda);
    initModes.set([kx, ky, rnd(0, TAU), 0.0040 * rnd(0.6, 1.4)], j * 4);
  }
  for (const [dst, flag] of [[om[0], 0], [psi[0], 1]]) {
    use(P.init, dst, {});
    gl.uniform4fv(P.init.u.uM, initModes);
    gl.uniform1f(P.init.u.uPsi, flag);
    draw();
  }

  // ── Forcing: a ring of small-scale modes with slowly drifting phases ───
  const force = new Float32Array(N_FORCE * 4);
  const drift = new Float32Array(N_FORCE);
  for (let j = 0; j < N_FORCE; j++) {
    const [kx, ky] = mode(FORCE_LAMBDA * rnd(0.85, 1.2));
    force.set([kx, ky, rnd(0, TAU), 0], j * 4);
    drift[j] = rnd(0.002, 0.006) * (Math.random() < 0.5 ? -1 : 1);
  }

  function step(dt, sweeps) {
    for (let j = 0; j < N_FORCE; j++) force[j * 4 + 2] += drift[j] * dt;
    for (let i = 0; i < sweeps; i++) {
      use(P.jacobi, psi[1], { uPsiT: psi[0], uOm: om[0] });
      gl.uniform1f(P.jacobi.u.uInv, 1 / 4.00002);
      draw();
      psi = [psi[1], psi[0]];
    }
    use(P.vel, vel, { uPsiT: psi[0] });
    draw();
    use(P.advect, om[1], { uVel: vel, uOm: om[0] });
    gl.uniform1f(P.advect.u.uDt, dt);
    gl.uniform1f(P.advect.u.uDrag, DRAG);
    gl.uniform1f(P.advect.u.uFA, FORCE);
    gl.uniform4fv(P.advect.u.uF, force);
    draw();
    om = [om[1], om[0]];
  }

  function show() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    use(P.show, null, { uOm: om[0] });
    gl.uniform2f(P.show.u.uRes, w, h);
    gl.uniform1f(P.show.u.uScale, OMEGA_SCALE);
    draw();
  }

  // ── Main loop ──────────────────────────────────────────────────────────
  // Spin-up: fast-forward (hidden) so the first thing shown is developed
  // turbulence, then run in real time at SPEED.
  const SPIN_STEPS = 420, SPIN_DT = 2.0, SPIN_MAX_MS = 3500;
  const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0, last = 0, spun = 0, t0 = 0, visible = true, dead = false, ready = false;
  let sweeps = JACOBI, slow = 0;

  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (!visible) { last = now; return; }
    if (!t0) { t0 = now; last = now; }
    const el = Math.min(now - last, 50);
    last = now;

    if (!ready) {
      for (let i = 0; i < 4 && spun < SPIN_STEPS; i++, spun++) step(SPIN_DT, sweeps);
      if (spun >= SPIN_STEPS || now - t0 > SPIN_MAX_MS) {
        ready = true;
        show();
        if (onReady) onReady();
        if (still) { cancelAnimationFrame(raf); raf = 0; }
      }
      return;
    }
    // If the device cannot keep up, relax the Poisson solve rather than stutter
    if (el > 34) { if (++slow > 40 && sweeps > 14) { sweeps -= 8; slow = 0; } }
    else if (slow > 0) slow--;

    if (el > 0) step((SPEED * el) / 16.667, sweeps);
    show();
  }
  raf = requestAnimationFrame(frame);

  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
  io.observe(canvas);
  const onLost = (e) => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    grid: [NX, NY],
    gl, step, show,
    read() {
      const out = {};
      for (const [k, t] of [["om", om[0]], ["vel", vel]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
        const a = new Float32Array(NX * NY * 4);
        gl.readPixels(0, 0, NX, NY, gl.RGBA, gl.FLOAT, a);
        out[k] = a;
      }
      return out;
    },
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      // Free GPU memory but keep the context: the canvas may be reused
      for (const t of targets) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
      for (const k in P) gl.deleteProgram(P[k].p);
      gl.deleteBuffer(quad);
    },
  };
}
// </core>

export default function FlowField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let sim = null;
    let aspect = 0;
    let timer = 0;

    function start() {
      aspect = canvas.clientWidth / Math.max(canvas.clientHeight, 1);
      canvas.style.opacity = "0";
      sim = startFlow(canvas, () => { canvas.style.opacity = "1"; });
    }
    start();

    // Rebuild only when the shape of the banner changes a lot (e.g. rotation)
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const a = canvas.clientWidth / Math.max(canvas.clientHeight, 1);
        if (sim && Math.abs(a - aspect) / aspect > 0.2) { sim.stop(); start(); }
      }, 400);
    });
    ro.observe(canvas);

    return () => {
      clearTimeout(timer);
      ro.disconnect();
      if (sim) sim.stop();
    };
  }, []);

  return (
    <div className="w-full h-full" style={{ background: "#03061a" }}>
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: "block", opacity: 0, transition: "opacity 1.6s ease" }}
      />
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";

// Turbulent 2-D flow visualization
// Multi-scale Rankine vortex hierarchy → particle streaklines + vorticity heatmap
export default function FlowField() {
  const canvasRef = useRef(null);
  const animRef  = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0;

    function resize() {
      W = canvas.width  = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // ─── Multi-scale vortex hierarchy ───────────────────────────────────────
    // 4 large + 16 medium + 30 small = 50 total
    const VORTS = [];

    for (let i = 0; i < 4; i++) {
      VORTS.push({
        x: 0.1 + Math.random() * 0.8, y: 0.1 + Math.random() * 0.8,
        G:  (i % 2 === 0 ? 1 : -1) * (0.55 + Math.random() * 0.45),
        rc: 0.09 + Math.random() * 0.06,
        vx: (Math.random() - 0.5) * 0.00008,
        vy: (Math.random() - 0.5) * 0.00008,
        scale: 0,  // large
      });
    }
    for (let i = 0; i < 16; i++) {
      VORTS.push({
        x: Math.random(), y: Math.random(),
        G:  (i % 2 === 0 ? 1 : -1) * (0.14 + Math.random() * 0.18),
        rc: 0.018 + Math.random() * 0.022,
        vx: (Math.random() - 0.5) * 0.00030,
        vy: (Math.random() - 0.5) * 0.00030,
        scale: 1,  // medium
      });
    }
    for (let i = 0; i < 30; i++) {
      VORTS.push({
        x: Math.random(), y: Math.random(),
        G:  (i % 2 === 0 ? 1 : -1) * (0.03 + Math.random() * 0.05),
        rc: 0.005 + Math.random() * 0.008,
        vx: (Math.random() - 0.5) * 0.00070,
        vy: (Math.random() - 0.5) * 0.00070,
        scale: 2,  // small
      });
    }

    // ─── Velocity at a normalised point (nx,ny) ∈ [0,1]² ───────────────────
    function velocity(nx, ny) {
      let u = 0.00010, v = 0;
      for (let k = 0; k < VORTS.length; k++) {
        const vt = VORTS[k];
        const dx = nx - vt.x, dy = ny - vt.y;
        const r2 = dx * dx + dy * dy;
        const fac = vt.G * 0.0028 / (r2 + vt.rc * vt.rc);
        u -= dy * fac;
        v += dx * fac;
      }
      return { u, v };
    }

    // ─── Vorticity magnitude at a normalised point ──────────────────────────
    // Only use the 20 dominant vortices for the background heatmap (speed)
    function vorticity(nx, ny) {
      let omega = 0;
      for (let k = 0; k < 20; k++) {
        const vt = VORTS[k];
        const dx = nx - vt.x, dy = ny - vt.y;
        const r2 = dx * dx + dy * dy;
        const rc2 = vt.rc * vt.rc;
        omega += vt.G * rc2 / ((r2 + rc2) * (r2 + rc2));
      }
      return omega;
    }

    // ─── Accurate turbo colormap ─────────────────────────────────────────────
    // Polynomial fit to Google's turbo LUT (256-entry reference)
    const T_R = [ 0.13572138,  4.61539260, -42.66032258,  132.13108234, -152.94239396,  59.28637943];
    const T_G = [ 0.09140261,  2.19418839,   4.84296658,  -14.18503333,    4.27293530,   2.77079197];
    const T_B = [ 0.10667330, 12.64194608, -60.58204836,  110.36276771,  -89.90310912,  27.34824973];
    function turbo(t) {
      t = Math.max(0, Math.min(1, t));
      const r = T_R[0]+t*(T_R[1]+t*(T_R[2]+t*(T_R[3]+t*(T_R[4]+t*T_R[5]))));
      const g = T_G[0]+t*(T_G[1]+t*(T_G[2]+t*(T_G[3]+t*(T_G[4]+t*T_G[5]))));
      const b = T_B[0]+t*(T_B[1]+t*(T_B[2]+t*(T_B[3]+t*(T_B[4]+t*T_B[5]))));
      return [
        Math.max(0, Math.min(255, Math.round(r * 255))),
        Math.max(0, Math.min(255, Math.round(g * 255))),
        Math.max(0, Math.min(255, Math.round(b * 255))),
      ];
    }

    // Pre-bake 64-entry turbo LUT → RGB strings for fast lookup
    const NUM_BANDS = 64;
    const BAND_STR = [];
    for (let b = 0; b < NUM_BANDS; b++) {
      const [r, g, bv] = turbo((b + 0.5) / NUM_BANDS);
      BAND_STR.push(`rgba(${r},${g},${bv},0.90)`);
    }

    // ─── Particles ───────────────────────────────────────────────────────────
    const N    = 8000;
    const px   = new Float32Array(N);
    const py   = new Float32Array(N);
    const ppx  = new Float32Array(N);
    const ppy  = new Float32Array(N);
    const age  = new Float32Array(N);
    const mage = new Float32Array(N);
    const band = new Int32Array(N);   // color band index

    function spawn(i) {
      ppx[i] = px[i] = Math.random() * W;
      ppy[i] = py[i] = Math.random() * H;
      age[i]  = 0;
      mage[i] = 55 + Math.random() * 90;
      band[i] = 0;
    }
    for (let i = 0; i < N; i++) spawn(i);

    // ─── Vorticity heatmap (background off-screen canvas) ───────────────────
    const BG_W = 240, BG_H = 136;
    const bgC = document.createElement("canvas");
    bgC.width = BG_W; bgC.height = BG_H;
    const bgX = bgC.getContext("2d");

    // omega samples (reused across builds)
    const omegaBuf = new Float32Array(BG_W * BG_H);

    function buildBg() {
      let lo = Infinity, hi = -Infinity;
      for (let row = 0; row < BG_H; row++) {
        for (let col = 0; col < BG_W; col++) {
          const o = vorticity(col / BG_W, row / BG_H);
          omegaBuf[row * BG_W + col] = o;
          if (o < lo) lo = o;
          if (o > hi) hi = o;
        }
      }
      const range = Math.max(hi - lo, 1e-6);
      const img = bgX.createImageData(BG_W, BG_H);
      const d   = img.data;
      for (let j = 0; j < BG_W * BG_H; j++) {
        const t = (omegaBuf[j] - lo) / range;
        const [r, g, bv] = turbo(t);
        const p = j * 4;
        // Keep background dark (28 % of full brightness) to not overpower streaklines
        d[p]   = Math.round(r  * 0.28);
        d[p+1] = Math.round(g  * 0.28);
        d[p+2] = Math.round(bv * 0.28);
        d[p+3] = 255;
      }
      bgX.putImageData(img, 0, 0);
    }
    buildBg();

    // ─── Main animation loop ─────────────────────────────────────────────────
    let frameCount = 0;
    let speedEMA   = 1e-5;   // Exponential moving average of p90 speed

    // Per-band particle index lists (reused every frame, cleared with .length=0)
    const buckets = Array.from({ length: NUM_BANDS }, () => []);

    function frame() {
      frameCount++;

      // 1. Drift vortex cores (bounce off walls)
      for (let k = 0; k < VORTS.length; k++) {
        const vt = VORTS[k];
        vt.x += vt.vx; vt.y += vt.vy;
        if (vt.x < 0.01 || vt.x > 0.99) vt.vx *= -1;
        if (vt.y < 0.01 || vt.y > 0.99) vt.vy *= -1;
      }

      // 2. Rebuild heatmap every 30 frames (~0.5 s)
      if (frameCount % 30 === 0) buildBg();

      // 3. Clear to solid dark background + draw vorticity heatmap
      ctx.fillStyle = "#010409";
      ctx.fillRect(0, 0, W, H);
      // Draw heatmap sharp (nearest-neighbour upscale → visible pixel grid gives a CFD-grid feel)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bgC, 0, 0, W, H);
      ctx.imageSmoothingEnabled = true;

      // 4. Advect particles & compute speed for colour mapping
      let sMax = 0;
      for (let i = 0; i < N; i++) {
        const { u, v } = velocity(px[i] / W, py[i] / H);
        const spd = Math.sqrt(u * u + v * v);
        if (spd > sMax) sMax = spd;
        ppx[i] = px[i]; ppy[i] = py[i];
        px[i] += u * 20000;
        py[i] += v * 20000;
        age[i]++;
        if (age[i] >= mage[i] || px[i] < 0 || px[i] > W || py[i] < 0 || py[i] > H) {
          spawn(i);
        } else {
          // Map speed to colour band
          const t = Math.min(spd / (speedEMA + 1e-10), 1.0);
          band[i] = Math.min(Math.floor(t * NUM_BANDS), NUM_BANDS - 1);
        }
      }
      // Smooth speed normalization (track 90 th-percentile proxy via EMA of max)
      speedEMA = speedEMA * 0.92 + sMax * 0.08;

      // 5. Draw particle streaklines batched by colour band
      //    (1 beginPath + stroke per band → 64 draw calls instead of 8000)
      for (let b = 0; b < NUM_BANDS; b++) buckets[b].length = 0;
      for (let i = 0; i < N; i++) {
        if (age[i] < 2) continue;         // skip just-spawned (no previous position)
        buckets[band[i]].push(i);
      }

      ctx.lineWidth = 1.4;
      ctx.lineCap   = "round";
      for (let b = 0; b < NUM_BANDS; b++) {
        const list = buckets[b];
        if (list.length === 0) continue;
        ctx.strokeStyle = BAND_STR[b];
        ctx.beginPath();
        for (let k = 0; k < list.length; k++) {
          const i = list[k];
          ctx.moveTo(ppx[i], ppy[i]);
          ctx.lineTo(px[i],  py[i]);
        }
        ctx.stroke();
      }

      animRef.current = requestAnimationFrame(frame);
    }

    // 80-frame warm-up: advance particles without rendering
    for (let f = 0; f < 80; f++) {
      for (const vt of VORTS) {
        vt.x += vt.vx; vt.y += vt.vy;
        if (vt.x < 0.01 || vt.x > 0.99) vt.vx *= -1;
        if (vt.y < 0.01 || vt.y > 0.99) vt.vy *= -1;
      }
      for (let i = 0; i < N; i++) {
        const { u, v } = velocity(px[i] / W, py[i] / H);
        ppx[i] = px[i]; ppy[i] = py[i];
        px[i] += u * 20000; py[i] += v * 20000;
        age[i]++;
        if (age[i] >= mage[i] || px[i]<0 || px[i]>W || py[i]<0 || py[i]>H) spawn(i);
      }
    }

    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
      style={{ display: "block", background: "#010409" }}
    />
  );
}

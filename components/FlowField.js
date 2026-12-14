"use client";

import { useEffect, useRef } from "react";

// Sophisticated turbulent flow visualization
// Mimics DNS/LES post-processing: Rankine vortex cores + turbo colormap particle tracers
export default function FlowField() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let W = 0, H = 0;

    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    // --- Vortex cores ---
    const NUM_V = 10;
    const vorts = Array.from({ length: NUM_V }, (_, i) => {
      const sign = i % 2 === 0 ? 1 : -1;
      return {
        x: 0.1 + Math.random() * 0.8,
        y: 0.1 + Math.random() * 0.8,
        G: sign * (0.25 + Math.random() * 0.55),
        rc: 0.04 + Math.random() * 0.07,
        vx: (Math.random() - 0.5) * 0.00025,
        vy: (Math.random() - 0.5) * 0.00025,
      };
    });

    function velocity(nx, ny) {
      let u = 0.00018, v = 0;
      for (const vt of vorts) {
        const dx = nx - vt.x;
        const dy = ny - vt.y;
        const r2 = dx * dx + dy * dy;
        const rc2 = vt.rc * vt.rc;
        const fac = vt.G * 0.0028 / (r2 + rc2);
        u += -dy * fac;
        v +=  dx * fac;
      }
      return { u, v };
    }

    function turboRGB(t) {
      t = Math.max(0, Math.min(1, t));
      let r, g, b;
      if (t < 0.25) {
        r = 48; g = Math.round(18 + t * 4 * 215); b = 255;
      } else if (t < 0.5) {
        r = Math.round((t - 0.25) * 4 * 30); g = 233; b = Math.round(255 - (t - 0.25) * 4 * 230);
      } else if (t < 0.75) {
        r = Math.round(30 + (t - 0.5) * 4 * 220); g = Math.round(233 - (t - 0.5) * 4 * 60); b = Math.round(25 - (t - 0.5) * 4 * 10);
      } else {
        r = 250; g = Math.round(173 - (t - 0.75) * 4 * 160); b = Math.round(15 - (t - 0.75) * 4 * 10);
      }
      return [Math.max(0,Math.min(255,r)), Math.max(0,Math.min(255,g)), Math.max(0,Math.min(255,b))];
    }

    const N = 5500;
    const px   = new Float32Array(N);
    const py   = new Float32Array(N);
    const age  = new Float32Array(N);
    const mage = new Float32Array(N);

    function spawn(i) {
      px[i] = Math.random() * W; py[i] = Math.random() * H;
      age[i] = Math.random() * 120; mage[i] = 90 + Math.random() * 110;
    }
    for (let i = 0; i < N; i++) spawn(i);

    let bgCanvas, bgCtx, bgDirty = true, bgTimer = 0;
    const BG_COLS = 80, BG_ROWS = 45;

    function renderBg() {
      if (!bgCanvas) {
        bgCanvas = document.createElement("canvas");
        bgCanvas.width = BG_COLS; bgCanvas.height = BG_ROWS;
        bgCtx = bgCanvas.getContext("2d");
      }
      const img = bgCtx.createImageData(BG_COLS, BG_ROWS);
      const d = img.data;
      for (let row = 0; row < BG_ROWS; row++) {
        for (let col = 0; col < BG_COLS; col++) {
          const nx = col / BG_COLS, ny = row / BG_ROWS;
          let omega = 0;
          for (const vt of vorts) {
            const dx = nx - vt.x, dy = ny - vt.y;
            const r2 = dx*dx + dy*dy;
            omega += vt.G / (r2 + vt.rc*vt.rc) * vt.rc*vt.rc;
          }
          const [r,g,b] = turboRGB(0.5 + omega * 0.28);
          const idx = (row * BG_COLS + col) * 4;
          d[idx]=r; d[idx+1]=g; d[idx+2]=b; d[idx+3]=42;
        }
      }
      bgCtx.putImageData(img, 0, 0);
      bgDirty = false;
    }

    function frame() {
      for (const vt of vorts) {
        vt.x += vt.vx; vt.y += vt.vy;
        if (vt.x < 0.02 || vt.x > 0.98) vt.vx *= -1;
        if (vt.y < 0.02 || vt.y > 0.98) vt.vy *= -1;
      }

      ctx.fillStyle = "rgba(3, 7, 22, 0.14)";
      ctx.fillRect(0, 0, W, H);

      bgTimer++;
      if (bgTimer % 40 === 0) bgDirty = true;
      if (bgDirty) renderBg();
      if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, W, H);

      for (let i = 0; i < N; i++) {
        const { u, v } = velocity(px[i]/W, py[i]/H);
        const speed = Math.sqrt(u*u + v*v);
        px[i] += u * 22000; py[i] += v * 22000;
        age[i]++;

        if (age[i] > mage[i] || px[i] < 0 || px[i] > W || py[i] < 0 || py[i] > H) {
          spawn(i); continue;
        }

        const alpha = Math.sin((age[i]/mage[i]) * Math.PI) * 0.85;
        const [r,g,b] = turboRGB(Math.min(speed * 7500, 1));
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
        ctx.fillRect(px[i]-0.75, py[i]-0.75, 1.8, 1.8);
      }

      animRef.current = requestAnimationFrame(frame);
    }

    ctx.fillStyle = "#030716";
    ctx.fillRect(0, 0, W, H);
    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
      style={{ display: "block", background: "#030716" }}
    />
  );
}

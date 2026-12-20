// 파티클·플로터·화면 흔들림 시스템 (Canvas 렌더는 game.js가 ctx를 넘겨 그림)
export function createFxSystem() {
  const state = { particles: [], floaters: [], shake: 0, fanAt: -10, clearAt: -10 };

  function reset() {
    state.particles.length = 0;
    state.floaters.length = 0;
    state.shake = 0;
    state.fanAt = -10;
    state.clearAt = -10;
  }
  function addFloater(x, y, text, color = "#7a4300") {
    state.floaters.push({ x, y, text, color, age: 0, life: 0.95 });
  }
  function addShake(v) {
    state.shake = Math.max(state.shake, v);
  }
  function sparkle(x, y, colors, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 95;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        grav: 150,
        drag: 1.8,
        age: 0,
        life: 0.35 + Math.random() * 0.32,
        size: 2.2 + Math.random() * 2.4,
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? "star" : "dot",
        rot: Math.random() * Math.PI * 2,
        vr: -4 + Math.random() * 8,
      });
    }
  }
  function fanBurst(x, y, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = -1.9 + Math.random() * 0.8 + (i % 2 ? 0 : Math.PI);
      const sp = 95 + Math.random() * 135;
      state.particles.push({
        x: x + (Math.random() * 24 - 12),
        y: y + (Math.random() * 32 - 16),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.5,
        grav: 0,
        drag: 2.6,
        age: 0,
        life: 0.25 + Math.random() * 0.22,
        size: 2.5 + Math.random() * 2.6,
        color: i % 2 ? "#fff3c9" : "#ffd166",
        shape: "dot",
        rot: 0,
        vr: 0,
      });
    }
  }
  function dust(x, y, side, count = 10) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: x + (Math.random() * 32 - 16),
        y: y + (Math.random() * 14 - 6),
        vx: -90 + Math.random() * 180 + side * 20,
        vy: -80 + Math.random() * 70,
        grav: 360,
        drag: 1.2,
        age: 0,
        life: 0.4 + Math.random() * 0.32,
        size: 2 + Math.random() * 2.6,
        color: i % 2 ? "#e8d2ad" : "#c7a97c",
        shape: "dot",
        rot: 0,
        vr: 0,
      });
    }
  }
  function confetti(W, H, colors, count = 64) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: Math.random() * W,
        y: -H * 0.4 + Math.random() * H * 0.4,
        vx: -40 + Math.random() * 80,
        vy: 60 + Math.random() * 115,
        grav: 110,
        drag: 0.5,
        age: 0,
        life: 1.4 + Math.random() * 1.1,
        size: 3.5 + Math.random() * 3.6,
        color: colors[i % colors.length],
        shape: "confetti",
        rot: Math.random() * Math.PI * 2,
        vr: -7 + Math.random() * 14,
      });
    }
  }
  function update(dt, ambientCalm = false) {
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.6);
    for (const p of state.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
      const f = Math.max(0, 1 - (p.drag || 1.2) * dt);
      p.vx *= f;
      p.vy *= f;
      p.rot += (p.vr || 0) * dt;
    }
    if (state.particles.length) state.particles = state.particles.filter((p) => p.age < p.life);
    for (const f of state.floaters) {
      f.age += dt;
      f.y -= dt * 28;
    }
    if (state.floaters.length) state.floaters = state.floaters.filter((f) => f.age < f.life);
    void ambientCalm;
  }
  function rrp(ctx, x, y, w, h, r) {
    const q = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + q, y);
    ctx.lineTo(x + w - q, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + q);
    ctx.lineTo(x + w, y + h - q);
    ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
    ctx.lineTo(x + q, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - q);
    ctx.lineTo(x, y + q);
    ctx.quadraticCurveTo(x, y, x + q, y);
    ctx.closePath();
  }
  function draw(ctx, FONT) {
    for (const p of state.particles) {
      const a = Math.max(0, Math.min(1, 1 - p.age / p.life));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      if (p.shape === "confetti") {
        rrp(ctx, -p.size, -p.size * 0.45, p.size * 2, p.size * 0.9, 1.2);
        ctx.fill();
      } else if (p.shape === "star") {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const rr = i % 2 === 0 ? p.size * 1.9 : p.size * 0.7;
          if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const f of state.floaters) {
      const a = Math.max(0, Math.min(1, 1 - f.age / f.life));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 16px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255,248,236,0.92)";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }
  return { state, reset, addFloater, addShake, sparkle, fanBurst, dust, confetti, update, draw };
}

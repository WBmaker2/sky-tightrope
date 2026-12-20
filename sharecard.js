// 결과 공유 카드 (1080×1350 Canvas 2D) — 외부 이미지 없음
import { STAGE_THEMES } from "./stages.js";
import { skinById } from "./cosmetics.js";

const FONT = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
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
function starPath(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function fitFont(ctx, text, weight, maxW, baseSize, family = FONT) {
  let size = baseSize;
  while (size > 18) {
    ctx.font = `${weight} ${Math.round(size)}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 2;
  }
  return size;
}
function wrap(ctx, text, maxW, font) {
  ctx.font = font;
  const words = String(text).split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawMiniWalker(ctx, cx, ropeY, skin) {
  ctx.save();
  ctx.translate(cx, ropeY);
  const s = 1.5;
  ctx.scale(s, s);
  // legs
  ctx.strokeStyle = "#2f3862";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, -44);
  ctx.lineTo(-9, -4);
  ctx.moveTo(6, -44);
  ctx.lineTo(9, -4);
  ctx.stroke();
  ctx.fillStyle = "#231a2b";
  rr(ctx, -18, -7, 18, 8, 4);
  ctx.fill();
  rr(ctx, 1, -7, 18, 8, 4);
  ctx.fill();
  // jacket
  ctx.fillStyle = "#fff7e7";
  ctx.beginPath();
  ctx.moveTo(-13, -86);
  ctx.quadraticCurveTo(-17, -68, -15, -44);
  ctx.lineTo(15, -44);
  ctx.quadraticCurveTo(17, -68, 13, -86);
  ctx.quadraticCurveTo(0, -93, -13, -86);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,40,0.25)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  rr(ctx, -15.5, -56, 31, 7.5, 3.6);
  ctx.fillStyle = skin.sash;
  ctx.fill();
  // pole & fans
  ctx.strokeStyle = "#a87442";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-78, -80);
  ctx.lineTo(78, -80);
  ctx.stroke();
  for (const dir of [-1, 1]) {
    const fx0 = dir * 78;
    ctx.save();
    ctx.translate(fx0, -80);
    ctx.rotate(dir > 0 ? -0.08 : Math.PI + 0.08);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 33, -0.72, 0.72);
    ctx.closePath();
    ctx.fillStyle = dir < 0 ? skin.left : skin.right;
    ctx.fill();
    ctx.strokeStyle = "rgba(90,45,16,0.45)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,247,232,0.65)";
    ctx.lineWidth = 1.8;
    for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29);
      ctx.stroke();
    }
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // head
  ctx.fillStyle = "#f5c9a2";
  ctx.beginPath();
  ctx.arc(0, -100, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a1c2c";
  ctx.beginPath();
  ctx.arc(-4.4, -100, 1.8, 0, Math.PI * 2);
  ctx.arc(4.4, -100, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#2a1c2c";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -96.5, 4, 0.15, Math.PI - 0.15);
  ctx.stroke();
  // gat
  ctx.fillStyle = "#241a2b";
  ctx.beginPath();
  ctx.ellipse(0, -109, 30, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  rr(ctx, -10.5, -124, 21, 17, 5);
  ctx.fill();
  ctx.fillStyle = skin.hatBand;
  ctx.fillRect(-10.5, -113, 21, 3.6);
  // ribbon tails
  ctx.strokeStyle = skin.sash;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, -52);
  ctx.bezierCurveTo(-28, -50, -36, -42, -44, -32);
  ctx.stroke();
  ctx.strokeStyle = skin.right;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, -50);
  ctx.bezierCurveTo(-24, -42, -30, -32, -38, -22);
  ctx.stroke();
  ctx.restore();
}

export function renderShareCard(data) {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  const th = STAGE_THEMES[data.themeKey] || STAGE_THEMES.village;
  const skin = skinById(data.skinId);

  // sky
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, th.skyTop);
  g.addColorStop(0.56, th.skyMid);
  g.addColorStop(1, th.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // sun / moon
  const sunX = 835;
  const sunY = 178;
  const sunR = 92;
  const gl = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.6);
  gl.addColorStop(0, th.sunGlow);
  gl.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = th.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // far hills
  const hill = (base, amp, col, phase) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 30) {
      const y = base + Math.sin(x * 0.006 + phase) * amp + Math.sin(x * 0.014 + phase * 2) * amp * 0.35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  };
  hill(1060, 34, th.farHill, 0.6);
  hill(1100, 40, th.midHill, 2.1);
  hill(1160, 28, th.nearHill, 1.1);
  // ground
  ctx.fillStyle = th.ground;
  ctx.fillRect(0, 1210, W, 140);
  ctx.fillStyle = "rgba(50,30,15,0.12)";
  ctx.fillRect(0, 1210, W, 8);

  // garland
  const gy = 116;
  ctx.strokeStyle = "rgba(60,35,20,0.5)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = -20; x <= W + 20; x += 24) {
    const y = gy + Math.sin(x * 0.008) * 20 + Math.sin(x * 0.017 + 1) * 8;
    if (x === -20) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 120;
    const y = gy + Math.sin(x * 0.008) * 20 + Math.sin(x * 0.017 + 1) * 8;
    const col = th.lantern[i % th.lantern.length];
    ctx.strokeStyle = "rgba(60,35,20,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 16);
    ctx.stroke();
    ctx.fillStyle = col;
    rr(ctx, x - 17, y + 16, 34, 46, 15);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.38)";
    rr(ctx, x - 10, y + 23, 10, 26, 5);
    ctx.fill();
    ctx.fillStyle = "#6b4a2f";
    rr(ctx, x - 12, y + 10, 24, 8, 3);
    ctx.fill();
    rr(ctx, x - 10, y + 62, 20, 7, 3);
    ctx.fill();
  }

  // brand + date
  ctx.fillStyle = "rgba(255,247,233,0.92)";
  rr(ctx, 62, 50, 430, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#3b2416";
  ctx.font = `900 25px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("줄 위의 광대 — 하늘 줄타기", 86, 77);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,247,233,0.9)";
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(data.dateText || "", W - 66, 77);

  // main paper panel
  const px = 66;
  const pw = W - 132;
  const py = 196;
  const ph = 916;
  ctx.save();
  ctx.shadowColor = "rgba(20,10,25,0.35)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#fff8ec";
  rr(ctx, px, py, pw, ph, 44);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(90,52,24,0.18)";
  ctx.lineWidth = 3;
  rr(ctx, px, py, pw, ph, 44);
  ctx.stroke();
  rr(ctx, px + 16, py + 16, pw - 32, ph - 32, 32);
  ctx.strokeStyle = "rgba(160,98,30,0.22)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 9]);
  ctx.stroke();
  ctx.setLineDash([]);

  // content vertical layout
  let y = py + 66;
  const cx = W / 2;
  // eyebrow pill
  const eyebrow = data.eyebrow || "결과";
  ctx.font = `900 28px ${FONT}`;
  const ew = ctx.measureText(eyebrow).width + 56;
  ctx.fillStyle = "#fff0c9";
  rr(ctx, cx - ew / 2, y - 26, ew, 52, 26);
  ctx.fill();
  ctx.strokeStyle = "rgba(190,122,20,0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#8f5500";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(eyebrow, cx, y + 2);
  y += 92;
  // title
  const title = data.title || "";
  const tSize = fitFont(ctx, title, 900, pw - 120, 72);
  ctx.font = `900 ${Math.round(tSize)}px ${FONT}`;
  ctx.fillStyle = "#3b2416";
  ctx.fillText(title, cx, y);
  y += 62;
  // subtitle
  const subFont = `700 27px ${FONT}`;
  const subLines = wrap(ctx, data.subtitle || "", pw - 150, subFont).slice(0, 2);
  ctx.font = subFont;
  ctx.fillStyle = "#6b503d";
  for (const ln of subLines) {
    ctx.fillText(ln, cx, y);
    y += 36;
  }
  y += 10;
  // stars
  if (data.stars !== null && data.stars !== undefined) {
    for (let i = 0; i < 3; i++) {
      const sx = cx + (i - 1) * 96;
      starPath(ctx, sx, y + 18, 38, 17);
      ctx.fillStyle = i < data.stars ? "#ffbe2e" : "#e4d8c6";
      ctx.fill();
      ctx.strokeStyle = i < data.stars ? "#a85f00" : "rgba(90,52,24,0.2)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    y += 106;
  }
  // score
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = "#8a7560";
  ctx.fillText(data.scoreLabel || "점수", cx, y);
  y += 24;
  const scoreText = String(data.scoreText || data.score || "0");
  const scSize = fitFont(ctx, scoreText, 900, pw - 200, 104);
  ctx.font = `900 ${Math.round(scSize)}px ${FONT}`;
  ctx.fillStyle = "#c9482f";
  ctx.fillText(scoreText, cx, y + 62);
  y += 136;
  // badges
  const badges = (data.badges || []).slice(0, 3);
  if (badges.length) {
    ctx.font = `900 23px ${FONT}`;
    const ws = badges.map((b) => ctx.measureText(b).width + 42);
    const total = ws.reduce((a, b) => a + b, 0) + (badges.length - 1) * 14;
    let bx = cx - total / 2;
    for (let i = 0; i < badges.length; i++) {
      const bg = i === 0 ? "#ffe6a6" : i === 1 ? "#d5f5eb" : "#e6e0ff";
      const fg = i === 0 ? "#7a4300" : i === 1 ? "#125245" : "#3b2e87";
      ctx.fillStyle = bg;
      rr(ctx, bx, y - 20, ws[i], 42, 21);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.fillText(badges[i], bx + ws[i] / 2, y + 2);
      bx += ws[i] + 14;
    }
    y += 64;
  }
  // stats
  const stats = (data.stats || []).slice(0, 4);
  if (stats.length) {
    const gap = 14;
    const n = stats.length;
    const cols = n <= 2 ? n : n === 3 ? 3 : 4;
    const bw = (pw - 110 - gap * (cols - 1)) / cols;
    const bh = 102;
    const sx0 = px + 55;
    for (let i = 0; i < n; i++) {
      const bx = sx0 + i * (bw + gap);
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      rr(ctx, bx, y, bw, bh, 20);
      ctx.fill();
      ctx.strokeStyle = "rgba(90,52,24,0.13)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `800 21px ${FONT}`;
      ctx.fillStyle = "#8a7560";
      ctx.fillText(stats[i].label, bx + bw / 2, y + 28);
      const val = String(stats[i].value);
      let fs = 32;
      ctx.font = `900 ${fs}px ${FONT}`;
      while (ctx.measureText(val).width > bw - 24 && fs > 17) {
        fs -= 2;
        ctx.font = `900 ${fs}px ${FONT}`;
      }
      ctx.fillStyle = "#3b2416";
      ctx.fillText(val, bx + bw / 2, y + 68);
    }
    y += bh + 32;
  }
  // notes
  const note = data.note || "";
  if (note) {
    const nf = `800 24px ${FONT}`;
    const nl = wrap(ctx, note, pw - 140, nf).slice(0, 2);
    ctx.font = nf;
    ctx.fillStyle = "#7a4300";
    for (const ln of nl) {
      ctx.fillText(ln, cx, Math.min(y, py + ph - 66));
      y += 32;
    }
  }

  // rope & mini walker
  const ropeY = 1236;
  ctx.strokeStyle = "rgba(35,20,10,0.3)";
  ctx.lineWidth = 12;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 20) {
    const yy = ropeY + Math.sin(x * 0.01) * 6;
    if (x === 0) ctx.moveTo(x, yy + 4);
    else ctx.lineTo(x, yy + 4);
  }
  ctx.stroke();
  ctx.strokeStyle = "#f0d9ab";
  ctx.lineWidth = 8;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 20) {
    const yy = ropeY + Math.sin(x * 0.01) * 6;
    if (x === 0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  drawMiniWalker(ctx, cx, ropeY - 4, skin);

  // footer URL pill
  ctx.font = `900 26px ${FONT}`;
  const ftext = data.footer || "wbmaker2.github.io/sky-tightrope";
  const fw = ctx.measureText(ftext).width + 62;
  ctx.fillStyle = "rgba(36,22,56,0.72)";
  rr(ctx, cx - fw / 2, H - 74, fw, 46, 23);
  ctx.fill();
  ctx.fillStyle = "#fff3d6";
  ctx.fillText(ftext, cx, H - 49);
  return cv;
}

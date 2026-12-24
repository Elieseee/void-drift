import { getOrbPositions } from "./engine";
import type { Enemy, GameState } from "./types";

interface Star {
  x: number;
  y: number;
  size: number;
  depth: number;
  alpha: number;
}

export interface CameraState {
  x: number;
  y: number;
}

export function createStarfield(count = 160): Star[] {
  const stars: Star[] = [];
  let s = 42019;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const depth = rand() < 0.55 ? 0.18 : rand() < 0.85 ? 0.35 : 0.6;
    stars.push({
      x: rand() * 2400,
      y: rand() * 1600,
      size: depth > 0.5 ? 2.0 : depth > 0.3 ? 1.4 : 0.9,
      depth,
      alpha: 0.25 + rand() * 0.65,
    });
  }
  return stars;
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cam: CameraState,
  stars: readonly Star[],
): void {
  ctx.fillStyle = "#050811";
  ctx.fillRect(0, 0, w, h);

  // Subtle deep-space nebula gradients
  const g1 = ctx.createRadialGradient(w * 0.22, h * 0.25, 20, w * 0.22, h * 0.25, w * 0.48);
  g1.addColorStop(0, "rgba(34, 211, 238, 0.08)");
  g1.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.8, h * 0.72, 20, w * 0.8, h * 0.72, w * 0.42);
  g2.addColorStop(0, "rgba(139, 92, 246, 0.08)");
  g2.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Parallax starfield
  for (const star of stars) {
    const sx = ((star.x - cam.x * star.depth) % w + w) % w;
    const sy = ((star.y - cam.y * star.depth) % h + h) % h;
    ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha})`;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
}

function drawArenaGrid(ctx: CanvasRenderingContext2D, state: GameState): void {
  const step = 90;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.055)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= state.worldWidth; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, state.worldHeight);
  }
  for (let y = 0; y <= state.worldHeight; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(state.worldWidth, y);
  }
  ctx.stroke();

  // Glowing tactical perimeter
  ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, state.worldWidth - 24, state.worldHeight - 24);
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
  // Sniper telegraph laser
  if (e.kind === "interceptor" && e.telegraphTimer > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.4 + Math.sin(e.telegraphTimer * 40) * 0.25})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.telegraphAngle) * 760, e.y + Math.sin(e.telegraphAngle) * 760);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  const fill = e.hitFlash > 0 ? "#ffffff" : e.chillTimer > 0 ? "#38bdf8" : null;

  if (e.kind === "drone") {
    ctx.fillStyle = fill ?? "#fb7185";
    ctx.strokeStyle = "#fda4af";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(e.radius + 3, 0);
    ctx.lineTo(-e.radius, -e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.45, 0);
    ctx.lineTo(-e.radius, e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === "interceptor") {
    ctx.fillStyle = fill ?? "#e11d48";
    ctx.strokeStyle = "#fecdd3";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(e.radius + 5, 0);
    ctx.lineTo(0, -e.radius * 0.78);
    ctx.lineTo(-e.radius, 0);
    ctx.lineTo(0, e.radius * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === "splitter") {
    ctx.fillStyle = fill ?? "#f97316";
    ctx.strokeStyle = "#fed7aa";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius : e.radius * 0.74;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === "turret") {
    ctx.fillStyle = fill ?? "#7c3aed";
    ctx.strokeStyle = "#ddd6fe";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
      else ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#c4b5fd";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Boss: Void Dreadnought
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 22;
    ctx.fillStyle = fill ?? "#31102f";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius : e.radius * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Mini HP bar for damaged non-boss heavy enemies
  if (e.kind !== "boss" && e.hp < e.maxHp) {
    const bw = e.radius * 1.9;
    const pct = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(e.x - bw / 2, e.y - e.radius - 10, bw, 4);
    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(e.x - bw / 2, e.y - e.radius - 10, bw * pct, 4);
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState): void {
  const p = state.player;

  // Dash ghost afterimages
  for (const img of p.afterimages) {
    ctx.save();
    ctx.translate(img.x, img.y);
    ctx.rotate(img.angle);
    ctx.globalAlpha = img.alpha * 0.6;
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.moveTo(p.radius + 5, 0);
    ctx.lineTo(-p.radius, -p.radius * 0.78);
    ctx.lineTo(-p.radius * 0.5, 0);
    ctx.lineTo(-p.radius, p.radius * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Orbital Aegis orbs
  for (const orb of getOrbPositions(p)) {
    ctx.save();
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Ship hull
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  // Thruster flame
  const flameLen = 10 + Math.sin(state.stats.timeSurvived * 45) * 4 + (p.dashTimer > 0 ? 16 : 0);
  ctx.fillStyle = p.dashTimer > 0 ? "#67e8f9" : "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(-p.radius * 0.55, -5);
  ctx.lineTo(-p.radius - flameLen, 0);
  ctx.lineTo(-p.radius * 0.55, 5);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = "#22d3ee";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#0f172a";
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(p.radius + 6, 0);
  ctx.lineTo(-p.radius, -p.radius * 0.85);
  ctx.lineTo(-p.radius * 0.5, 0);
  ctx.lineTo(-p.radius, p.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cockpit core
  ctx.fillStyle = "#67e8f9";
  ctx.beginPath();
  ctx.arc(3, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  w: number,
  h: number,
  cam: CameraState,
  stars: readonly Star[],
  pointerScreen: { x: number; y: number } | null,
): void {
  drawBackground(ctx, w, h, cam, stars);

  const shakeX = state.shake > 0.2 ? (Math.sin(state.stats.timeSurvived * 90) * state.shake) : 0;
  const shakeY = state.shake > 0.2 ? (Math.cos(state.stats.timeSurvived * 110) * state.shake) : 0;

  ctx.save();
  ctx.translate(w / 2 - cam.x + shakeX, h / 2 - cam.y + shakeY);

  drawArenaGrid(ctx, state);

  // XP orbs
  for (const orb of state.orbs) {
    ctx.save();
    ctx.shadowColor = "#34d399";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#6ee7b7";
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Shockwaves
  for (const sw of state.shockwaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.8;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Particles
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const pt of state.particles) {
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Projectiles
  for (const proj of state.projectiles) {
    ctx.save();
    const color = proj.friendly
      ? proj.homing
        ? "#facc15"
        : proj.crit
          ? "#fde047"
          : proj.cryo
            ? "#67e8f9"
            : "#22d3ee"
      : "#fb7185";
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    const ang = Math.atan2(proj.vy, proj.vx);
    ctx.translate(proj.x, proj.y);
    ctx.rotate(ang);
    ctx.fillRect(-proj.radius * 1.9, -proj.radius * 0.65, proj.radius * 3.4, proj.radius * 1.3);
    ctx.restore();
  }

  for (const e of state.enemies) drawEnemy(ctx, e);
  drawPlayer(ctx, state);

  // Floating combat numbers
  for (const ft of state.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = ft.crit
      ? "800 14px ui-monospace, SFMono-Regular, Menlo, monospace"
      : "700 11.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = ft.color;
    ctx.textAlign = "center";
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // Custom tactical reticle during gameplay
  if (state.phase === "playing" && pointerScreen) {
    const { x, y } = pointerScreen;
    ctx.save();
    ctx.strokeStyle = "rgba(34, 211, 238, 0.85)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x - 7, y);
    ctx.moveTo(x + 7, y);
    ctx.lineTo(x + 16, y);
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x, y - 7);
    ctx.moveTo(x, y + 7);
    ctx.lineTo(x, y + 16);
    ctx.stroke();
    ctx.restore();
  }
}

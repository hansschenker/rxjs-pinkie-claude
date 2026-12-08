import {
  COIN_RADIUS,
  GROUND_Y,
  PINKY_HEIGHT,
  PINKY_WIDTH,
  PINKY_X,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from './constants.ts';
import type { Coin, Obstacle, Pinky, World } from './types.ts';
import { isGameOver, isWaitingToStart } from './world.ts';

/** Material Pink, with #C2185B (Pink 700) as the accent. */
const palette = {
  skyTop: '#FCE4EC',
  skyBottom: '#FFF7FA',
  cloud: 'rgba(255, 255, 255, 0.95)',
  ground: '#880E4F',
  groundEdge: '#C2185B',
  groundMark: '#AD1457',
  body: '#F48FB1',
  mane: '#C2185B',
  hoof: '#AD1457',
  eye: '#4A0A24',
  eyeWhite: '#FFFFFF',
  coin: '#FFC107',
  coinEdge: '#FF8F00',
  coinShine: '#FFECB3',
  obstacle: '#4A0A24',
  obstacleEdge: '#E91E63',
  crashVeil: 'rgba(136, 14, 79, 0.18)',
} as const;

export type Renderer = (world: World) => void;

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas rendering is not available');
  canvas.width = STAGE_WIDTH;
  canvas.height = STAGE_HEIGHT;

  return (world) => {
    drawSky(ctx);
    drawClouds(ctx, world.distance);
    drawGround(ctx, world.distance);
    for (const obstacle of world.obstacles) drawObstacle(ctx, obstacle);
    for (const coin of world.coins) drawCoin(ctx, coin, world.time);
    drawPinky(ctx, world.pinky, world.time, poseOf(world));
    if (isGameOver(world)) {
      ctx.fillStyle = palette.crashVeil;
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    }
  };
}

function drawSky(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, palette.skyTop);
  gradient.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
}

const CLOUDS: readonly { x: number; y: number; scale: number }[] = [
  { x: 80, y: 70, scale: 1 },
  { x: 380, y: 120, scale: 0.7 },
  { x: 640, y: 50, scale: 1.2 },
];

function drawClouds(ctx: CanvasRenderingContext2D, distance: number): void {
  const span = STAGE_WIDTH + 200;
  ctx.fillStyle = palette.cloud;
  for (const cloud of CLOUDS) {
    const x = ((((cloud.x - distance * 0.25) % span) + span) % span) - 100;
    puff(ctx, x, cloud.y, 24 * cloud.scale);
    puff(ctx, x + 26 * cloud.scale, cloud.y - 12 * cloud.scale, 30 * cloud.scale);
    puff(ctx, x + 56 * cloud.scale, cloud.y, 22 * cloud.scale);
  }
}

function puff(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(ctx: CanvasRenderingContext2D, distance: number): void {
  ctx.fillStyle = palette.ground;
  ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, STAGE_HEIGHT - GROUND_Y);
  ctx.fillStyle = palette.groundEdge;
  ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, 6);

  ctx.fillStyle = palette.groundMark;
  const spacing = 48;
  for (let x = -(distance % spacing); x < STAGE_WIDTH; x += spacing) {
    ctx.fillRect(x, GROUND_Y + 24, 20, 4);
  }
}

/** A thorn bush: a jagged silhouette standing on the ground line. */
function drawObstacle(ctx: CanvasRenderingContext2D, obstacle: Obstacle): void {
  const { x, width, height } = obstacle;
  const base = GROUND_Y + 2;

  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x + width * 0.18, base - height * 0.62);
  ctx.lineTo(x + width * 0.34, base - height * 0.36);
  ctx.lineTo(x + width * 0.5, base - height);
  ctx.lineTo(x + width * 0.66, base - height * 0.42);
  ctx.lineTo(x + width * 0.82, base - height * 0.72);
  ctx.lineTo(x + width, base);
  ctx.closePath();
  ctx.fillStyle = palette.obstacle;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.obstacleEdge;
  ctx.stroke();
}

function drawCoin(ctx: CanvasRenderingContext2D, coin: Coin, time: number): void {
  const cx = coin.x;
  const cy = GROUND_Y - coin.y;
  const spin = Math.abs(Math.cos(time * 5 + coin.id));
  const rx = Math.max(2, COIN_RADIUS * spin);

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, COIN_RADIUS, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.coin;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.coinEdge;
  ctx.stroke();

  if (spin > 0.4) {
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.25, cy - 4, rx * 0.3, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.coinShine;
    ctx.fill();
  }
}

const LEGS: readonly { dx: number; phase: number }[] = [
  { dx: 14, phase: 0 },
  { dx: 22, phase: Math.PI },
  { dx: 38, phase: Math.PI },
  { dx: 46, phase: 0 },
];

/** How Pinky carries herself: still on the start screen, galloping, in the air, or knocked over. */
type Pose = 'idle' | 'galloping' | 'airborne' | 'crashed';

function poseOf(world: World): Pose {
  if (isGameOver(world)) return 'crashed';
  if (!world.pinky.grounded) return 'airborne';
  return isWaitingToStart(world) ? 'idle' : 'galloping';
}

function drawPinky(ctx: CanvasRenderingContext2D, pinky: Pinky, time: number, pose: Pose): void {
  const x = PINKY_X;
  const top = GROUND_Y - PINKY_HEIGHT - pinky.y;
  const gallop = time * 16;
  const crashed = pose === 'crashed';

  ctx.save();
  if (crashed) {
    // Knocked back on her haunches.
    const cx = x + PINKY_WIDTH / 2;
    const cy = top + PINKY_HEIGHT;
    ctx.translate(cx, cy);
    ctx.rotate(-0.45);
    ctx.translate(-cx, -cy);
  }

  // Tail
  ctx.fillStyle = palette.mane;
  ctx.beginPath();
  ctx.ellipse(x + 8, top + 28, 7, 13, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Legs (drawn before the body so the body covers their tops)
  for (const leg of LEGS) {
    const lift = pose === 'galloping' ? Math.max(0, Math.sin(gallop + leg.phase)) * 6 : 0;
    const splay = pose === 'airborne' || crashed ? (leg.dx < 30 ? -4 : 4) : 0;
    const legX = x + leg.dx + splay;
    const legHeight = PINKY_HEIGHT - 36 - lift;
    ctx.fillStyle = palette.body;
    roundRect(ctx, legX, top + 36, 8, legHeight, 3);
    ctx.fillStyle = palette.hoof;
    ctx.fillRect(legX, top + 36 + legHeight - 4, 8, 4);
  }

  // Body, neck and head
  ctx.fillStyle = palette.body;
  roundRect(ctx, x + 10, top + 18, 40, 24, 11);
  roundRect(ctx, x + 40, top + 6, 22, 24, 9);
  roundRect(ctx, x + 56, top + 18, 10, 9, 4);

  // Ear
  ctx.beginPath();
  ctx.moveTo(x + 48, top + 8);
  ctx.lineTo(x + 52, top - 2);
  ctx.lineTo(x + 56, top + 8);
  ctx.closePath();
  ctx.fill();

  // Mane
  ctx.fillStyle = palette.mane;
  roundRect(ctx, x + 34, top + 2, 16, 12, 6);
  roundRect(ctx, x + 32, top + 10, 10, 18, 5);

  // Eye: open while running, a little cross after a crash
  if (crashed) {
    ctx.strokeStyle = palette.eye;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 52.5, top + 12);
    ctx.lineTo(x + 58.5, top + 18);
    ctx.moveTo(x + 58.5, top + 12);
    ctx.lineTo(x + 52.5, top + 18);
    ctx.stroke();
  } else {
    ctx.fillStyle = palette.eyeWhite;
    ctx.beginPath();
    ctx.arc(x + 55, top + 15, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.eye;
    ctx.beginPath();
    ctx.arc(x + 56, top + 15, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

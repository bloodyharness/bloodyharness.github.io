// Small pixel pictures beside the feature sections, in the hero's colours, and the blood that runs down from the
// band of numbers.
//   <canvas data-scene="models|projects|agents|team|machines|reports|speed"></canvas>   <canvas data-drips></canvas>
import { BLOOD, LEATHER, METAL, beat, dot, play } from "./pixels";

const W = 112;
const H = 84;
type Shade = [palette: number[][], light: number];
type Scene = (x: number, y: number, t: number) => Shade;

const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const glow = (x: number, y: number, cx: number, cy: number, r: number) => Math.max(0, 1 - Math.hypot(x - cx, y - cy) / r) * 0.3;

/** A lit drop, as in the hero but small. Null outside it. */
function drop(x: number, y: number, cx: number, cy: number, size: number): Shade | null {
  const v = (y - cy) / (size * 1.12);
  if (v <= -1 || v >= 1) return null;
  const angle = Math.acos(-v);
  const r = 0.98 * Math.sin(angle) * Math.sin(angle / 2) ** 1.25;
  const u = (x - cx) / size;
  if (Math.abs(u) > r) return null;
  const z = Math.sqrt(r * r - u * u);
  const facing = -u * 0.5 - (v - 0.3) * 0.5 + z * 0.75;
  return [BLOOD, 0.24 + 0.55 * Math.max(0, facing) + 0.3 * Math.max(0, facing) ** 8];
}

/** Distance to the line from a to b, and how far along it. */
function line(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const [dx, dy] = [bx - ax, by - ay];
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return [Math.hypot(x - ax - k * dx, y - ay - k * dy), k] as const;
}

const HOSTS = [[17, 17], [95, 23], [20, 68], [93, 66]] as const;

const scenes: Record<string, Scene> = {
  // Many drops run into one.
  models(x, y, t) {
    let [field, gx, gy] = [0, 0, 0];
    const add = (cx: number, cy: number, r: number) => {
      const [dx, dy] = [x - cx, y - cy];
      const d = dx * dx + dy * dy + 1;
      const f = (r * r) / d;
      field += f;
      gx += (f * dx) / d;
      gy += (f * dy) / d;
    };
    let swell = 0;
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.16 + i / 5) % 1;
      const angle = i * 2.51 + p * 1.6;
      const far = 60 * (1 - p) ** 1.3;
      add(W / 2 + Math.cos(angle) * far * 1.15, H / 2 + Math.sin(angle) * far * 0.8, 6 * Math.min(1, p * 5));
      swell += Math.exp(-((p - 0.97) ** 2) / 0.002);
    }
    add(W / 2, H / 2, 15 + swell);
    if (field < 1) return [BLOOD, field ** 2 * 0.34];
    const n = 1 / (Math.hypot(gx, gy) + 0.012);
    const facing = (gx * -0.55 + gy * -0.6) * -n;
    return [BLOOD, 0.5 - 0.34 * facing + (field > 3 ? 0.08 : 0)];
  },

  // Lines are written, one is taken out, and the cursor goes on.
  projects(x, y, t) {
    const row = Math.floor((y - 6) / 8);
    const inRow = (((y - 6) % 8) + 8) % 8 < 4;
    const written = (t * 26) % 560;
    if (row < 0 || row > 8) return [BLOOD, 0];
    const start = row * 50;
    const indent = 10 + [0, 6, 12, 12, 12, 12, 6, 6, 0][row]! + 4;
    const length = 26 + Math.floor(hash(row + 3) * 40);
    const reached = Math.min(length, (written - start) * 1.6);
    const at = x - indent;
    if (inRow && written > start && reached < length && at >= reached && at < reached + 4) return [METAL, 0.75];
    if (!inRow || at < 0 || at >= reached) return [BLOOD, row === 3 && written > 260 && at >= -6 && at < 86 ? 0.13 : 0];
    if ((at + row * 5) % 13 > 10) return [BLOOD, 0];
    if (row === 3 && written > 260) return [BLOOD, 0.3];
    return row === 4 || row === 5 ? [BLOOD, 0.68] : [METAL, 0.12 + 0.12 * hash(row * 9 + Math.floor((at + row * 5) / 13))];
  },

  // Three drops in one harness, which beat in turn.
  agents(x, y, t) {
    for (let i = 0; i < 3; i++) {
      const cx = 20 + i * 36;
      const ring = Math.hypot(x - cx, y - 54);
      const strap = Math.abs(y - (54 + 3 * Math.cos((x - 20) / 5.73)));
      if (ring > 3.2 && ring < 6.2) return [METAL, 0.55 + (cx - x - y + 54) * 0.05];
      if (strap < 2.2 && ring >= 6.2) return strap < 0.6 && x % 4 < 2 ? [METAL, 0.4] : [LEATHER, 0.75];
      const body = drop(x, y, cx, 44, 21 * (1 + 0.07 * beat(t - i * 0.5)));
      if (body) return body;
    }
    return [BLOOD, Math.max(...[0, 1, 2].map((i) => glow(x, y, 20 + i * 36, 44, 27) * (0.7 + 0.6 * beat(t - i * 0.5))))];
  },

  // Three drops, each a step lower. Work waits at the gate between two of them until it is let through.
  team(x, y, t) {
    const at = [[19, 24], [56, 40], [93, 56]] as const;
    const step = Math.floor(t / 2.1) % 2;
    const p = (t % 2.1) / 2.1;
    const k = p < 0.3 ? p / 0.6 : p < 0.65 ? 0.5 : Math.min(1, 0.5 + (p - 0.65) / 0.5);
    for (let i = 0; i < 3; i++) {
      const body = drop(x, y, at[i]![0], at[i]![1], 13 * (1 + 0.06 * beat(t - i * 0.4)));
      if (body) return body;
    }
    let light = Math.max(...at.map(([cx, cy]) => glow(x, y, cx, cy, 22)));
    for (let i = 0; i < 2; i++) {
      const [ax, ay] = [at[i]![0] + 11, at[i]![1] + 8];
      const [bx, by] = [at[i + 1]![0] - 11, at[i + 1]![1]];
      const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
      if (i === step && Math.hypot(x - ax - (bx - ax) * k, y - ay - (by - ay) * k) < 2.2) return [METAL, 0.9];
      const open = i === step && p > 0.62 ? 5 : 0;
      const high = Math.abs(y - my);
      if (Math.abs(x - mx) < 1.6 && high >= open && high < 9 + open) return [LEATHER, 0.85];
      if (line(x, y, ax, ay, bx, by)[0] < 0.7) light = 0.34;
    }
    return [BLOOD, light];
  },

  // Work goes out to the machines, and answers come back.
  machines(x, y, t) {
    const body = drop(x, y, W / 2, 40, 15 * (1 + 0.05 * beat(t)));
    if (body) return body;
    for (let i = 0; i < 4; i++) {
      const [hx, hy] = HOSTS[i]!;
      const [dx, dy] = [Math.abs(x - hx), y - hy];
      if (dx < 12 && Math.abs(dy) < 11) {
        const shelf = Math.floor((dy + 11) / 7);
        if ((dy + 11) % 7 < 1 || dx > 10.5) return [METAL, 0.12];
        if (x - hx > 4 && x - hx < 8 && (dy + 11) % 7 > 2 && (dy + 11) % 7 < 5) return [BLOOD, Math.sin(t * (3 + hash(i * 3 + shelf) * 5) + i) > -0.2 ? 0.72 : 0.25];
        return [LEATHER, 0.6 + (dy + 11 < 1 ? 0.3 : 0)];
      }
    }
    let light = glow(x, y, W / 2, 44, 42);
    for (let i = 0; i < 4; i++) {
      const [hx, hy] = HOSTS[i]!;
      const [d, k] = line(x, y, W / 2, 44, hx, hy);
      const there = (t * 0.45 + i * 0.27) % 1;
      const back = 1 - ((t * 0.45 + i * 0.27 + 0.5) % 1);
      if (d < 2 && Math.abs(k - back) < 0.035) return [METAL, 0.8];
      if (d < 2 && Math.abs(k - there) < 0.05) return [BLOOD, 0.8];
      if (d < 0.7) light = 0.34;
    }
    return [BLOOD, light];
  },

  // Columns that breathe.
  reports(x, y, t) {
    const i = Math.floor((x - 5) / 8);
    if (y === H - 7) return [METAL, 0.12];
    if (i < 0 || i > 12 || (x - 5) % 8 > 5 || y > H - 8) return [BLOOD, 0];
    const height = 14 + 46 * (0.5 + 0.28 * Math.sin(i * 0.9 + t * 0.8) + 0.22 * Math.sin(i * 2.3 - t * 0.5));
    const top = H - 7 - height;
    if (y < top) return [BLOOD, 0];
    return y < top + 2 ? [BLOOD, 0.88] : [BLOOD, 0.72 - (0.55 * (y - top)) / 62];
  },

  // A pulse that runs across and fades behind itself.
  speed(x, y, t) {
    const pulse = (at: number) => {
      const p = ((at % 56) + 56) % 56;
      const bump = (c: number, w: number, h: number) => h * Math.exp(-((p - c) ** 2) / w);
      return 46 - bump(14, 14, 5) + bump(21, 2, 7) - bump(25, 3.5, 34) + bump(29, 3, 15) - bump(41, 22, 8);
    };
    const head = (t * 62) % (W + 30);
    const age = (((head - x) % (W + 30)) + W + 30) % (W + 30);
    const [a, b] = [pulse(x), pulse(x + 1)];
    const off = Math.max(Math.min(a, b) - y, y - Math.max(a, b), 0);
    const left = Math.max(0, 1 - age / 105);
    if (age < 3 && off < 2.5) return [METAL, 0.95];
    if (off < 1) return [BLOOD, 0.1 + 0.66 * left];
    return [BLOOD, off < 9 ? 0.3 * left * (1 - off / 9) : x % 14 === 0 || y % 14 === 0 ? 0.07 : 0];
  },
};

export function initScenes(root: ParentNode) {
  root.querySelectorAll<HTMLCanvasElement>("canvas[data-scene]:not([data-ready])").forEach((canvas) => {
    const shade = scenes[canvas.dataset.scene!];
    if (!shade) return;
    canvas.dataset.ready = "";
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(W, H);
    play(canvas, 12.6, (t) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dot(image, x, y, ...shade(x, y, t));
      ctx.putImageData(image, 0, 0);
    });
  });

  root.querySelectorAll<HTMLCanvasElement>("canvas[data-drips]:not([data-ready])").forEach((canvas) => {
    canvas.dataset.ready = "";
    const ctx = canvas.getContext("2d")!;
    const size = 3; // CSS pixels for each of ours.
    const high = 48;
    canvas.height = high;
    play(canvas, 7, (t) => {
      const wide = Math.max(1, Math.ceil(canvas.clientWidth / size));
      if (canvas.width !== wide) canvas.width = wide;
      const image = ctx.createImageData(wide, high);
      const put = (x: number, y: number, light: number) => {
        if (x >= 0 && x < wide && y >= 0 && y < high) dot(image, x, y, BLOOD, light);
      };
      for (let x = 0; x < wide; x++) {
        const edge = 3 + 2 * Math.sin(x * 0.11) + 1.5 * Math.sin(x * 0.047 + 2);
        for (let y = 0; y < edge; y++) put(x, y, 4 / 6);
      }
      for (let i = 0; i * 17 < wide; i++) {
        const cx = Math.round(i * 17 + hash(i) * 13);
        const half = 1 + Math.floor(hash(i + 50) * 2.6);
        // It swells for a while, then a drop lets go and the rest draws back.
        const p = (t / (7 + hash(i + 9) * 8) + hash(i + 21)) % 1;
        const full = 9 + hash(i + 33) * 17;
        const length = full * (p < 0.8 ? 0.4 + 0.6 * (p / 0.8) ** 2 : 1 - 0.6 * ((p - 0.8) / 0.2) ** 0.5);
        const draw = (from: number, to: number, r: number) => {
          for (let y = Math.max(0, Math.floor(from)); y < to; y++)
            for (let dx = -r; dx <= r; dx++) {
              const over = y - (to - r - 1);
              if (over > 0 && dx * dx + over * over > r * r + 1) continue;
              put(cx + dx, y, dx === -r && r > 1 && y > 6 ? 5 / 6 : dx === r && y > 6 ? 3 / 6 : 4 / 6);
            }
        };
        draw(0, length, half);
        if (p > 0.8) {
          const fall = full + ((p - 0.8) / 0.2) ** 2 * high;
          draw(fall - half * 2, fall + 1, half);
        }
      }
      ctx.putImageData(image, 0, 0);
    });
  });
}

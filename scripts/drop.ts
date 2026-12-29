// The hero's picture: the drop of the icon as a solid body, held by its harness, drawn in few pixels with
// ordered dithering. It beats, and turns a little towards the pointer.
//   <canvas data-drop></canvas>

import { BLOOD, LEATHER, METAL, beat, dot, play } from "./pixels";

const W = 240;
const H = 260;
function draw(image: ImageData, t: number, turn: number, tilt: number) {
  const thump = beat(t);
  const size = 98 * (1 + 0.022 * thump);
  const middle = 134;
  for (let y = 0; y < H; y++) {
    // -1 at the tip, 1 at the bottom.
    const v = (y - middle) / (size * 1.12);
    const inside = v > -1 && v < 1;
    const angle = inside ? Math.acos(-v) : 0;
    const half = Math.sin(angle / 2);
    const r = inside ? 0.98 * Math.sin(angle) * half ** 1.25 : 0;
    // How fast the outline widens, for the light.
    const near = Math.acos(-Math.min(0.999, v + 0.01));
    const slope = inside ? (0.98 * Math.sin(near) * Math.sin(near / 2) ** 1.25 - r) / 0.01 : 0;
    const sway = Math.sin(t * 0.9 - v) * 1.4 * (1 - v);
    for (let x = 0; x < W; x++) {
      const u = (x - W / 2 - sway) / size;
      let palette = BLOOD;
      let light: number;
      if (Math.abs(u) < r) {
        const z = Math.sqrt(r * r - u * u);
        const ny = -r * Math.max(-3, Math.min(3, slope)) * 0.8;
        const n = 1 / Math.hypot(u, ny, z);
        const facing = (u * (-0.5 + turn * 0.5) + ny * (-0.55 + tilt * 0.3) + z * 0.68) * n;
        // Broad on the round part, thin on the tip.
        const shine = Math.max(0, facing) ** 40 * Math.min(1, r * 1.1);
        // Light from below right, so that the dark side keeps its edge.
        const rim = Math.max(0, (u * 0.6 - ny * -0.7) * n) ** 3 * (1 - z * n);
        light = 0.2 + 0.5 * Math.max(0, facing) + 0.42 * shine + 0.5 * rim;
        // Around the body, as the straps run.
        const around = Math.asin(u / r) - turn * 0.45;
        const down = v - 0.3 - tilt * 0.05;
        const ring = Math.hypot(around * Math.max(r, 0.5), down * 1.1);
        const strap = Math.abs(Math.abs(down) - Math.abs(around) * (down < 0 ? 0.44 : 0.5)) / 1.12;
        if (ring > 0.125 && ring < 0.225) {
          palette = METAL;
          light = 0.25 + 0.75 * Math.max(0, facing) + (ring < 0.16 ? -0.2 : 0);
        } else if (ring >= 0.225 && (strap < 0.075 || ring < 0.255)) {
          palette = LEATHER;
          light = 0.2 + 0.6 * Math.max(0, facing) * (strap > 0.05 ? 1.5 : 0.7);
          // Stitches along the middle.
          if (strap < 0.012 && Math.floor(ring * 26) % 2 === 0) { palette = METAL; light = 0.15 + 0.5 * Math.max(0, facing); }
        } else if (strap < 0.1 && ring >= 0.225) light *= 0.6; // It cuts in.
      } else {
        const far = Math.hypot((x - W / 2) / 118, (y - 148) / 126);
        light = Math.max(0, 1 - far) * (0.36 + 0.12 * thump);
      }
      dot(image, x, y, palette, light);
    }
  }
}

export function initDrop(root: ParentNode) {
  root.querySelectorAll<HTMLCanvasElement>("canvas[data-drop]:not([data-ready])").forEach((canvas) => {
    canvas.dataset.ready = "";
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(W, H);
    let [turn, tilt, toTurn, toTilt] = [0, 0, 0, 0];

    const look = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      toTurn = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / (innerWidth / 2)));
      toTilt = Math.max(-1, Math.min(1, (e.clientY - box.top - box.height / 2) / (innerHeight / 2)));
    };
    addEventListener("pointermove", look, { passive: true });
    play(canvas, 0.8, (t) => {
      turn += (toTurn - turn) * 0.12;
      tilt += (toTilt - tilt) * 0.12;
      draw(image, t, turn, tilt);
      ctx.putImageData(image, 0, 0);
    }, () => removeEventListener("pointermove", look));
  });
}

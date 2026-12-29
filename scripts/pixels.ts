// What all pixel pictures share: the colours, ordered dithering, and a clock that only runs while the picture is
// on screen, and not at all if the user wants less motion.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16 - 0.5);
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export const BLOOD = ["#0b0a0c", "#3d0715", "#7d1027", "#c01b3a", "#ef2b4b", "#ff6f80", "#ffe3dc"].map(rgb);
export const LEATHER = ["#0b0a0c", "#0b0a0c", "#1d191e", "#39323a"].map(rgb);
export const METAL = ["#3a3230", "#8d8177", "#f1e9dd", "#ffffff"].map(rgb);

/** Sets one pixel to the step of the palette that is nearest to `light`, from 0 to 1. */
export function dot(image: ImageData, x: number, y: number, palette: number[][], light: number) {
  const steps = palette.length - 1;
  const dither = BAYER[(y & 3) * 4 + (x & 3)]!;
  const c = palette[Math.max(0, Math.min(steps, Math.round(light * steps + dither * 0.95)))]!;
  const i = (y * image.width + x) * 4;
  image.data[i] = c[0]!;
  image.data[i + 1] = c[1]!;
  image.data[i + 2] = c[2]!;
  image.data[i + 3] = 255;
}

/** Two quick thumps, then rest. */
export function beat(t: number) {
  const p = ((t % 1.5) + 1.5) % 1.5;
  return Math.exp(-((p - 0.15) ** 2) / 0.004) + 0.6 * Math.exp(-((p - 0.42) ** 2) / 0.006);
}

export const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Paints the canvas some 25 times a second while it is seen. `still` is the moment to show without motion. */
export function play(canvas: HTMLCanvasElement, still: number, paint: (seconds: number) => void, onStop = () => {}) {
  let [last, frame, visible] = [0, 0, false];
  const tick = (now: number) => {
    frame = 0;
    if (!canvas.isConnected) return stop();
    if (now - last > 40) {
      last = now;
      paint(now / 1000);
    }
    go();
  };
  const go = () => {
    if (visible && !calm.matches && !frame) frame = requestAnimationFrame(tick);
  };
  const seen = new IntersectionObserver((all) => {
    visible = all.at(-1)!.isIntersecting;
    go();
  });
  const stop = () => {
    seen.disconnect();
    calm.removeEventListener("change", go);
    onStop();
  };
  paint(still);
  seen.observe(canvas);
  calm.addEventListener("change", go);
}

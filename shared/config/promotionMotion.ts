/*
 * How a promotion's picture moves, for the app and the preview in the admin.
 * "worklet" lets the app run it on the screen's own thread; the website
 * ignores the word.
 */
export type PromotionMotion =
  | "ride" | "swing" | "toss" | "lid" | "bounce" | "steam" | "flicker"
  | "beat" | "float" | "turn" | "spin" | "ring" | "flip";

/* One round of the animation. */
export const MOTION_ROUND_MS = 4200;

export interface MotionStep {
  y: number;
  /* In degrees. */
  rotate: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
}

/* From 0 to 1 while `now` goes from `start` to `end`. */
function ramp(now: number, start: number, end: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (now - start) / (end - start)));
}

/* Up to 1 at `top` and back to 0. */
function peak(now: number, start: number, top: number, end: number): number {
  "worklet";
  return ramp(now, start, top) - ramp(now, top, end);
}

/* `now` goes from 0 to 1 in each round. At 0 the picture is as it was drawn. */
export function motionAt(motion: PromotionMotion, now: number): MotionStep {
  "worklet";
  const step = {y: 0, rotate: 0, scaleX: 1, scaleY: 1, opacity: 1};
  /* A wave that comes `times` times in a round. */
  const wave = (times: number) => Math.sin(now * times * 2 * Math.PI);
  if (motion === "ride") {
    step.y = -Math.abs(wave(4)) * 3;
    step.rotate = wave(4) * 1.5;
  } else if (motion === "swing") {
    step.rotate = wave(2) * 12;
  } else if (motion === "ring") {
    step.rotate = wave(12) * 14 * (ramp(now, 0, 0.08) - ramp(now, 0.4, 0.58));
  } else if (motion === "toss") {
    /* Thrown up, once around, and caught. */
    const flight = ramp(now, 0.1, 0.55);
    const caught = peak(now, 0.55, 0.6, 0.68);
    step.y = -Math.sin(flight * Math.PI) * 30 + caught * 5;
    step.rotate = flight * 360;
    step.scaleY = 1 - caught * 0.12;
  } else if (motion === "lid") {
    /* It shakes, jumps up and closes. */
    const shake = ramp(now, 0, 0.1) - ramp(now, 0.32, 0.36);
    const open = ramp(now, 0.36, 0.46) - ramp(now, 0.7, 0.8);
    step.y = -open * 16;
    step.rotate = wave(20) * 3 * shake - open * 12;
  } else if (motion === "bounce") {
    const hop = (now * 2) % 1;
    const land = peak(hop, 0.55, 0.65, 0.8);
    step.y = -Math.sin(ramp(hop, 0, 0.55) * Math.PI) * 14;
    step.scaleX = 1 + land * 0.06;
    step.scaleY = 1 - land * 0.1;
  } else if (motion === "steam") {
    const rise = (1 - Math.cos(now * 4 * Math.PI)) / 2;
    step.y = -rise * 8;
    step.opacity = 1 - rise * 0.75;
  } else if (motion === "flicker") {
    step.rotate = wave(4) * 3;
    step.scaleX = 1 - wave(6) * 0.04;
    step.scaleY = 1 + wave(6) * 0.12;
  } else if (motion === "beat") {
    const beat = (now * 3) % 1;
    const size = 1 + peak(beat, 0, 0.12, 0.28) * 0.12 + peak(beat, 0.3, 0.42, 0.6) * 0.07;
    step.scaleX = size;
    step.scaleY = size;
  } else if (motion === "float") {
    step.y = -wave(1) * 5;
    step.rotate = wave(2) * 4;
  } else if (motion === "turn") {
    step.rotate = now * 180;
  } else if (motion === "spin") {
    step.rotate = now * 360;
  } else {
    /* A coin seen from the side is never quite gone. */
    step.scaleX = Math.max(0.08, Math.abs(Math.cos(now * 2 * Math.PI)));
  }
  return step;
}

import {describe, expect, it} from "vitest";
import {viewOfBoth} from "@/utils/mapView";

const frame = {width: 350, height: 210, top: 70, bottom: 30, side: 46};
const store = {latitude: 41.93, longitude: -91.72};
const home = {latitude: 41.91, longitude: -91.66};

describe("viewOfBoth", () => {
  it("keeps both places inside the free part of the picture", () => {
    const {first, second, zoom} = viewOfBoth(store, home, frame);
    for (const {x, y} of [first, second]) {
      expect(x).toBeGreaterThanOrEqual(frame.side - 0.01);
      expect(x).toBeLessThanOrEqual(frame.width - frame.side + 0.01);
      expect(y).toBeGreaterThanOrEqual(frame.top - 0.01);
      expect(y).toBeLessThanOrEqual(frame.height - frame.bottom + 0.01);
    }
    /* West is left and north is up. */
    expect(first.x).toBeLessThan(second.x);
    expect(first.y).toBeLessThan(second.y);
    expect(zoom).toBeLessThan(15.5);
  });

  it("doesn't come too close when both are the same place", () => {
    const {first, zoom, center} = viewOfBoth(store, store, frame);
    expect(zoom).toBeCloseTo(15.5);
    expect(first.x).toBeCloseTo(175);
    expect(first.y).toBeCloseTo(125);
    expect(center.longitude).toBeCloseTo(store.longitude);
  });
});

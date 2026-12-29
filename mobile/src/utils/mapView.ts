export interface MapPlace {
  latitude: number;
  longitude: number;
}

/* The whole world is this wide at zoom 0, and twice as wide at every next one. */
const WORLD = 512;
const MAX_ZOOM = 15.5;

/* A place on the flat map, from 0 to 1 both ways. */
function flat({latitude, longitude}: MapPlace) {
  const sine = Math.sin(latitude * Math.PI / 180);
  return {x: longitude / 360 + 0.5, y: 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)};
}

function unflat({x, y}: {x: number; y: number}): MapPlace {
  return {longitude: (x - 0.5) * 360, latitude: Math.atan(Math.sinh((0.5 - y) * 2 * Math.PI)) * 180 / Math.PI};
}

/*
 * The closest view with two places in it, and where each one is on the
 * picture, so pins and a line can be drawn over the map.
 */
export function viewOfBoth(first: MapPlace, second: MapPlace, {width, height, top, bottom, side}: {
  width: number;
  height: number;
  /* Space to keep free along the edges. */
  top: number;
  bottom: number;
  side: number;
}) {
  const [a, b] = [flat(first), flat(second)];
  const scale = Math.min(
    (width - 2 * side) / Math.max(Math.abs(a.x - b.x), 1e-9),
    (height - top - bottom) / Math.max(Math.abs(a.y - b.y), 1e-9),
    WORLD * 2 ** MAX_ZOOM,
  );
  const middle = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + (bottom - top) / 2 / scale};
  const onPicture = ({x, y}: {x: number; y: number}) =>
    ({x: width / 2 + (x - middle.x) * scale, y: height / 2 + (y - middle.y) * scale});
  return {center: unflat(middle), zoom: Math.log2(scale / WORLD), first: onPicture(a), second: onPicture(b)};
}

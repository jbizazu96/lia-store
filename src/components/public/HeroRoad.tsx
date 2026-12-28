import type {CSSProperties} from "react";
import {Bike, House, Store, type LucideIcon} from "lucide-react";

interface RoadDrawing {
  viewBox: string;
  path: string;
  /** Where the first and last stops sit, as a share of the path's length. */
  trip: [start: string, end: string];
  stops: {icon: LucideIcon; label: string; x: number; y: number}[];
}

/* The LIA road from sign-in, drawn once for wide screens and once for phones. */
const WIDE: RoadDrawing = {
  viewBox: "0 0 1440 760",
  path: "M-900 640 C -500 600, -200 650, 0 670 C 250 695, 520 675, 700 610 C 920 530, 940 330, 1130 270 C 1250 232, 1400 225, 1700 225 L 2600 225",
  trip: ["39.1%", "59.5%"],
  stops: [
    {icon: Store, label: "Store", x: 520, y: 659},
    {icon: Bike, label: "Driver", x: 926, y: 432},
    {icon: House, label: "Your door", x: 1130, y: 270},
  ],
};
const NARROW: RoadDrawing = {
  viewBox: "0 0 390 300",
  path: "M-900 230 C -400 200, -150 235, 0 235 C 70 235, 120 222, 180 168 C 235 118, 270 82, 325 72 C 370 64, 420 66, 520 70 L 1400 70",
  trip: ["41.1%", "54.3%"],
  stops: [
    {icon: Store, label: "Store", x: 66, y: 228},
    {icon: Bike, label: "Driver", x: 195, y: 154},
    {icon: House, label: "Your door", x: 325, y: 72},
  ],
};

function Drawing({viewBox, path, trip, stops, small = false, className}: RoadDrawing & {small?: boolean; className: string}) {
  const radius = small ? 25 : 36;
  const icon = small ? 24 : 34;
  return (
    <svg viewBox={viewBox} preserveAspectRatio={small ? "xMidYMax meet" : "xMidYMax slice"} aria-hidden="true" className={className}>
      <path d={path} fill="none" strokeWidth={small ? 56 : 84} className="stroke-orange-600" />
      <path d={path} fill="none" strokeWidth={small ? 2.5 : 3} strokeDasharray={small ? "10 12" : "14 16"} strokeLinecap="round" className="stroke-orange-200" />
      {/* An order on its way. It stays still for people who prefer less motion. */}
      <circle r={small ? 7 : 10} className="lia-road-order fill-white" style={{offsetPath: `path("${path}")`, "--road-start": trip[0], "--road-end": trip[1]} as CSSProperties} />
      {stops.map(({icon: Icon, label, x, y}) => (
        <g key={label}>
          <circle cx={x} cy={y} r={radius} className="fill-white" />
          <Icon x={x - icon / 2} y={y - icon / 2} width={icon} height={icon} className="text-orange-700" />
          <text x={x} y={y + radius + (small ? 24 : 32)} textAnchor="middle" className={`fill-white font-semibold ${small ? "text-[14px]" : "text-[18px]"}`}>{label}</text>
        </g>
      ))}
    </svg>
  );
}

export function HeroRoad() {
  return (
    <>
      <Drawing {...WIDE} className="absolute inset-0 hidden h-full w-full lg:block" />
      <Drawing {...NARROW} small className="relative block h-[300px] w-full overflow-visible sm:h-[400px] lg:hidden" />
    </>
  );
}

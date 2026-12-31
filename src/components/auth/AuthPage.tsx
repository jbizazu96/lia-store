import type {ReactNode} from "react";
import Image from "next/image";
import {ArrowLeft, Bike, House, Store, type LucideIcon} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

/*
 * The curve under the LIA logo, reused as the road an order travels. It runs
 * past both sides of the 600-wide drawing so it always reaches the edges.
 */
const ROAD = "M-900 190 C -550 190, -190 225, -20 250 C 150 275, 330 215, 420 140 C 480 90, 540 62, 640 50 C 740 38, 900 40, 1500 40";

const STOPS: {icon: LucideIcon; label: string; x: number; y: number}[] = [
  {icon: Store, label: "Store", x: 105, y: 254},
  {icon: Bike, label: "Driver", x: 310, y: 211},
  {icon: House, label: "Your door", x: 500, y: 86},
];

/** The road itself, for a drawing that is 600 wide and 320 high. */
export function Road({path = ROAD}: {path?: string}) {
  return (
    <>
      <path d={path} fill="none" strokeWidth="64" className="stroke-orange-600" />
      <path d={path} fill="none" strokeWidth="2.5" strokeDasharray="10 12" strokeLinecap="round" className="stroke-orange-200" />
    </>
  );
}

export function LogoTile({className}: {className: string}) {
  return (
    <span className={`flex shrink-0 items-center justify-center bg-white shadow-lg shadow-orange-950/20 ${className}`}>
      <Image src="/brand/lia-logo-transparent-256.png" alt="LIA Marketplace" width={64} height={64} priority className="h-auto w-4/5" />
    </span>
  );
}

/** The road behind a card on the orange background. Its parent must be positioned. */
export function BrandBackdrop({className = ""}: {className?: string}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="absolute inset-x-0 top-0 h-56 w-full overflow-visible">
        {/* No dashes and a softer color here: the title sits on top. */}
        <path d={ROAD} fill="none" strokeWidth="64" className="stroke-orange-600/50" />
      </svg>
      <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="absolute inset-x-0 bottom-0 h-56 w-full overflow-visible"><Road /></svg>
    </div>
  );
}

/** Desktop only: the brand half of the page. It stays in view beside a long form. */
function BrandPanel({tagline}: {tagline: string}) {
  return (
    <aside className="sticky top-0 hidden h-dvh overflow-hidden bg-orange-700 text-white lg:flex lg:flex-col lg:p-12 xl:p-16">
      <LogoTile className="h-20 w-20 rounded-3xl" />

      <svg viewBox="0 0 600 320" aria-hidden="true" className="-mx-12 my-6 min-h-0 flex-1 overflow-visible xl:-mx-16">
        <Road />
        {STOPS.map(({icon: Icon, label, x, y}) => (
          <g key={label}>
            <circle cx={x} cy={y} r="29" className="fill-white" />
            <Icon x={x - 13} y={y - 13} width={26} height={26} className="text-orange-700" />
            <text x={x} y={y + 54} textAnchor="middle" className="fill-white text-[15px] font-semibold">{label}</text>
          </g>
        ))}
      </svg>

      <div className="relative max-w-lg">
        <p className="text-balance text-4xl font-bold leading-tight tracking-tight xl:text-5xl xl:leading-[1.1]">
          Local stores, brought to your door.
        </p>
        <p className="mt-4 text-lg text-orange-50">{tagline}</p>
      </div>
    </aside>
  );
}

interface AuthPageProps {
  title: string;
  subtitle: string;
  /** The small line on the desktop brand panel. */
  tagline: string;
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
}

/**
 * The frame shared by sign-in and register. Desktop shows a brand panel beside
 * the form; phones and tablets show the form as a card on the brand background.
 */
export function AuthPage({title, subtitle, tagline, onBack, backLabel = "Back", children}: AuthPageProps) {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-orange-700 lg:grid lg:grid-cols-2 lg:overflow-visible lg:bg-white">
      <BrandPanel tagline={tagline} />

      <BrandBackdrop className="lg:hidden" />

      <div className="relative mx-auto w-full max-w-lg px-4 pb-[max(3.5rem,calc(env(safe-area-inset-bottom)+2rem))] pt-[max(2rem,calc(env(safe-area-inset-top)+1rem))] sm:pt-12 lg:flex lg:max-w-md lg:flex-col lg:justify-center lg:px-0 lg:py-12">
        <div className="mb-6 flex items-center gap-4 px-2 text-white lg:hidden">
          <LogoTile className="h-16 w-16 rounded-2xl" />
          <div className="min-w-0">
            <h1 className="text-balance text-2xl font-bold leading-tight tracking-tight">{title}</h1>
            <p className="mt-0.5 text-sm text-orange-50">{subtitle}</p>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-2xl shadow-orange-950/30 sm:p-8 lg:rounded-none lg:p-0 lg:shadow-none">
          {onBack && (
            <button type="button" onClick={onBack} className={`-ml-1 -mt-1 mb-3 inline-flex h-10 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-slate-600 hover:text-slate-900 lg:mb-4 ${focusRing}`}>
              <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {backLabel}
            </button>
          )}
          <div className="mb-8 hidden lg:block">
            <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-2 text-slate-500">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

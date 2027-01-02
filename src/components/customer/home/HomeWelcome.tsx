"use client";

import {Bike, House, MapPin, Store} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {useCustomerAddress} from "@/context/CustomerAddressContext";

const ROAD = "M-40 176 C 60 176, 120 168, 190 124 C 262 78, 330 52, 420 52 C 470 52, 520 56, 620 56";
const STOPS = [{icon: Store, x: 78, y: 172}, {icon: Bike, x: 222, y: 105}, {icon: House, x: 400, y: 52}];

/** LIA's road from sign-in, small and light. */
function SmallRoad() {
  return (
    <svg viewBox="0 0 480 216" aria-hidden="true" preserveAspectRatio="xMaxYMid slice" className="hidden h-full w-full md:block">
      <path d={ROAD} fill="none" strokeWidth="52" className="stroke-orange-200" />
      <path d={ROAD} fill="none" strokeWidth="2.5" strokeDasharray="10 12" strokeLinecap="round" className="stroke-white" />
      {STOPS.map(({icon: Icon, x, y}) => (
        <g key={x}>
          <circle cx={x} cy={y} r="27" className="fill-white" />
          <Icon x={x - 13} y={y - 13} width={26} height={26} className="text-orange-700" />
        </g>
      ))}
    </svg>
  );
}

/** The start of Home: a name, or the way to an address, which every price depends on. */
export function HomeWelcome() {
  const {user} = useAuth();
  const {name, address, ready, change} = useCustomerAddress();
  const hello = name ? `Welcome, ${name.trim().split(/\s+/)[0]}` : "Welcome";
  if (address || !ready) return <h1 className="text-2xl font-bold tracking-tight md:text-[32px] md:leading-10">{user ? hello : "Welcome to LIA"}</h1>;

  return (
    <section className="grid overflow-hidden rounded-3xl bg-[#fff7ef] md:min-h-52 md:grid-cols-[1.1fr_1fr]">
      <div className="p-5 md:py-8 md:pl-9 md:pr-4">
        <h1 className="text-balance text-2xl font-bold tracking-tight md:text-[32px] md:leading-10">{user ? hello : "Local stores, brought to your door"}</h1>
        <p className="mt-1.5 max-w-md text-[15px] leading-6 text-slate-700">{user ? "Add your address to see delivery times and prices." : "Look around and fill your cart. Sign in with your address to see delivery times and prices."}</p>
        <button type="button" onClick={change} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-orange-700 px-5 text-[15px] font-semibold text-white outline-none transition hover:bg-orange-800 focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2">
          <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
          {user ? "Add your address" : "Sign in"}
        </button>
      </div>
      <SmallRoad />
    </section>
  );
}

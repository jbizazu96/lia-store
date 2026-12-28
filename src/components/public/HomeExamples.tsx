import {Bike, Check, Clock3, House, ShoppingBasket} from "lucide-react";

/*
 * Small drawings of the app for the home page. They are decoration, so they
 * are hidden from screen readers, and the caption says they are examples.
 */

const PROGRESS = [
  {label: "Store accepted your order", state: "done"},
  {label: "Order is packed", state: "done"},
  {label: "Driver is on the way", state: "now"},
  {label: "Delivered to your door", state: "next"},
] as const;

function Example({caption, children}: {caption: string; children: React.ReactNode}) {
  return (
    <figure className="mx-auto w-full max-w-md">
      <div aria-hidden="true" className="rounded-3xl bg-white p-6 shadow-xl shadow-orange-950/10 ring-1 ring-slate-200/70 sm:p-7">{children}</div>
      <figcaption className="mt-3 text-center text-sm text-slate-500">{caption}</figcaption>
    </figure>
  );
}

export function OrderProgressExample() {
  return (
    <Example caption="An example of following an order">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-700 text-white"><Bike className="h-6 w-6" /></span>
        <div>
          <p className="text-lg font-bold text-slate-900">On the way to you</p>
          <p className="text-sm text-slate-500">You’ll see each step as it happens</p>
        </div>
      </div>
      <ul className="mt-7">
        {PROGRESS.map(({label, state}, index) => (
          <li key={label} className="relative flex gap-4 pb-6 last:pb-0">
            {index < PROGRESS.length - 1 && <span className={`absolute bottom-0 left-[15px] top-8 border-l-2 border-dashed ${state === "done" ? "border-orange-500" : "border-slate-300"}`} />}
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${state === "done" ? "bg-green-100 text-green-700" : state === "now" ? "bg-orange-600 text-white ring-4 ring-orange-100" : "bg-slate-100 text-slate-500"}`}>
              {state === "done" ? <Check strokeWidth={3} className="h-4 w-4" /> : state === "now" ? <Bike className="h-4 w-4" /> : <House className="h-4 w-4" />}
            </span>
            <span className={`leading-8 ${state === "now" ? "font-bold text-slate-900" : state === "done" ? "text-slate-700" : "text-slate-500"}`}>{label}</span>
          </li>
        ))}
      </ul>
    </Example>
  );
}

const ITEMS = [["2", "Plantains"], ["1", "Palm oil, 1 L"], ["3", "Cassava flour"]];

export function NewOrderExample() {
  return (
    <Example caption="An example of a new order in your workspace">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-700"><ShoppingBasket className="h-6 w-6" /></span>
          <p className="text-lg font-bold text-slate-900">New order</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900"><Clock3 className="h-4 w-4" /> Pending</span>
      </div>
      <ul className="mt-6 divide-y divide-slate-100 border-y border-slate-100">
        {ITEMS.map(([count, name]) => (
          <li key={name} className="flex gap-3 py-3 text-slate-700"><span className="w-7 font-semibold tabular-nums text-slate-900">{count}×</span>{name}</li>
        ))}
      </ul>
      <p className="mt-6 flex h-12 items-center justify-center rounded-xl bg-orange-600 font-semibold text-white">Accept order</p>
    </Example>
  );
}

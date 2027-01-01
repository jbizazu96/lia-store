"use client";

import {useState, type PointerEvent} from "react";
import {chartAxisMax, type ChartColumn} from "@/utils/storeAnalyticsChart";

interface ColumnChartProps {
  /** Read by screen readers above the same data as a table. */
  title: string;
  columns: ChartColumn[];
  className?: string;
  /** The columns are money in cents instead of orders. */
  money?: boolean;
}

const count = new Intl.NumberFormat("en-US");
const dollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD"});
const shortDollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1});

/** Orders or money per day, month or hour. Point at or tap a column for its exact number. */
export function ColumnChart({title, columns, className = "h-48", money = false}: ColumnChartProps) {
  const exact = (value: number) => money ? dollars.format(value / 100) : count.format(value);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const axisMax = chartAxisMax(columns.map((column) => column.value));
  const highest = Math.max(...columns.map((column) => column.value));
  const active = activeIndex === null ? undefined : columns[activeIndex];
  const position = activeIndex === null ? 0 : ((activeIndex + 0.5) / columns.length) * 100;

  const pointAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * columns.length);
    setActiveIndex(Math.min(columns.length - 1, Math.max(0, index)));
  };

  return (
    <>
      <div aria-hidden="true" className="flex gap-3">
        <div className={`flex ${money ? "w-10" : "w-6"} shrink-0 flex-col justify-between text-right text-xs tabular-nums text-slate-500 ${className}`}>
          {[axisMax, axisMax / 2, 0].map((tick) => <span key={tick} className="-my-2 leading-4">{money ? shortDollars.format(tick / 100) : count.format(tick)}</span>)}
        </div>
        <div className="min-w-0 flex-1">
          <div
            onPointerMove={pointAt}
            onPointerDown={pointAt}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setActiveIndex(null);
            }}
            className={`relative touch-pan-y ${className}`}
          >
            <div className="absolute inset-0 flex flex-col justify-between">
              <span className="h-px bg-slate-100" /><span className="h-px bg-slate-100" /><span className="h-px bg-slate-300" />
            </div>
            <div className="absolute inset-0 flex">
              {columns.map((column, index) => (
                <div key={column.key} className={`flex h-full min-w-0 flex-1 items-end justify-center px-px transition-colors ${index === activeIndex ? "bg-slate-900/5" : ""}`}>
                  {column.value > 0 && <div className="w-full max-w-6 rounded-t bg-orange-600 transition-[height] duration-300 motion-reduce:transition-none" style={{height: `${(column.value / axisMax) * 100}%`}} />}
                </div>
              ))}
            </div>
            {active && (
              <div
                className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
                style={{left: `${position}%`, transform: `translateX(-${position}%)`}}
              >
                <span className="font-semibold tabular-nums">{exact(active.value)}{!money && (active.value === 1 ? " order" : " orders")}</span>
                <span className="ml-2 text-slate-300">{active.label}</span>
              </div>
            )}
          </div>
          <div className="mt-2 flex h-4 text-xs text-slate-500">
            {columns.map((column) => (
              <span key={column.key} className="flex min-w-0 flex-1 justify-center">
                <span className={`whitespace-nowrap ${column.minorTick ? "hidden sm:inline" : ""}`}>{column.tick}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      {/* The box is hidden, not the table: a table never gets narrower than its words and would widen the page. */}
      <div className="sr-only">
        <table>
          <caption>{title}. Highest: {exact(highest)}.</caption>
          <thead><tr><th scope="col">Time</th><th scope="col">{money ? "Money paid" : "Orders"}</th></tr></thead>
          <tbody>{columns.map((column) => <tr key={column.key}><th scope="row">{column.label}</th><td>{exact(column.value)}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}

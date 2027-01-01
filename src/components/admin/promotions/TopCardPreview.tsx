"use client";

import {useEffect, useState} from "react";
import {Road} from "@/components/auth/AuthPage";

/** The big orange card with the chosen stores taking turns at the chosen speed. */
export function TopCardPreview({names, seconds}: {names: string[]; seconds: number}) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (names.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setTurn((current) => current + 1), seconds * 1000);
    return () => clearInterval(timer);
  }, [names.length, seconds]);

  if (names.length === 0) return <p className="flex h-44 items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 px-6 text-center text-sm font-medium text-slate-600">No stores are on, so this card doesn’t show.</p>;
  const shown = turn % names.length;
  return (
    <div aria-hidden="true" className="relative h-44 select-none overflow-hidden rounded-3xl bg-orange-700 p-5 text-white">
      <svg viewBox="0 0 600 320" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-28 w-full"><Road /></svg>
      <span className="absolute -right-8 top-5 h-36 w-36 rounded-full bg-white" />
      <p className="relative mt-3 line-clamp-2 w-[55%] break-words text-2xl font-extrabold leading-7">{names[shown]}</p>
      <p className="relative mt-3 inline-block rounded-xl bg-white px-4 py-2 text-sm font-extrabold text-orange-700">Shop now</p>
      {names.length > 1 && <span className="absolute bottom-3.5 left-5 flex gap-1.5">{names.map((name, index) => <span key={index} className={`h-1.5 rounded-full ${index === shown ? "w-5 bg-white" : "w-1.5 bg-white/60"}`} />)}</span>}
    </div>
  );
}

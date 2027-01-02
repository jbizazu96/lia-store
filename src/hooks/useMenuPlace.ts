"use client";

import {useCallback, useEffect, useRef, useState} from "react";

/* A part counts as reached a little below the top bar and the line of names. */
const REACHED_AT = 190;
const FRAMES_TO_WAIT = 30;
/* When the page is already there, nothing moves and no browser tells that it stopped. */
const LONGEST_MOVE_MS = 1200;

/** Which part of a page is being read, and a way to go to another. Each part is an element with the id `menu-<id>`. */
export function useMenuPlace(ids: string[]) {
  const key = ids.join(",");
  const [place, setPlace] = useState("");
  /* After a click the clicked name stays chosen until the page stops moving. */
  const going = useRef(false);
  /* The clicked part, until the person moves the page. When the rest of the menu arrives above it, it is found again. */
  const target = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const show = useCallback((id: string) => {
    going.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { going.current = false; }, LONGEST_MOVE_MS);
    const part = document.getElementById(`menu-${id}`);
    part?.scrollIntoView({block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
    return part !== null;
  }, []);

  useEffect(() => {
    if (!key) return;
    const all = key.split(",");
    const look = () => {
      if (going.current) return;
      target.current = "";
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && window.scrollY > 0;
      const reached = all.filter((id) => (document.getElementById(`menu-${id}`)?.getBoundingClientRect().top ?? Infinity) <= REACHED_AT);
      setPlace(atEnd ? all[all.length - 1] : reached.at(-1) ?? all[0]);
    };
    const stop = () => { going.current = false; };
    const moved = () => {
      stop();
      target.current = "";
    };
    if (!target.current) look();
    const size = new ResizeObserver(() => { if (target.current) show(target.current); });
    size.observe(document.body);
    window.addEventListener("scroll", look, {passive: true});
    window.addEventListener("scrollend", stop);
    window.addEventListener("wheel", moved, {passive: true});
    window.addEventListener("touchstart", moved, {passive: true});
    return () => {
      size.disconnect();
      window.removeEventListener("scroll", look);
      window.removeEventListener("scrollend", stop);
      window.removeEventListener("wheel", moved);
      window.removeEventListener("touchstart", moved);
    };
  }, [key, show]);

  const goTo = (id: string) => {
    target.current = id;
    setPlace(id);
    /* After a filter is cleared the parts need a moment to be there. */
    const go = (tries: number) => {
      if (!show(id) && tries > 0) requestAnimationFrame(() => go(tries - 1));
    };
    go(FRAMES_TO_WAIT);
  };
  return {place: key.split(",").includes(place) ? place : ids[0] ?? "", goTo};
}

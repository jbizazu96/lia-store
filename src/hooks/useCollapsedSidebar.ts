import {useState} from "react";

function readCollapsed(storageKey: string): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(storageKey) === "true";
  } catch {
    return false;
  }
}

/** Whether a workspace menu is shrunk to icons, remembered on this device. */
export function useCollapsedSidebar(storageKey: string): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(() => readCollapsed(storageKey));

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(storageKey, String(next));
    } catch {
      /* The choice still applies until the page reloads. */
    }
  };

  return [collapsed, toggle];
}

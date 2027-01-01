import {useCallback, useEffect, useState} from "react";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminHome} from "@/types/adminWorkspace";

/** How many orders are at each stop, and LIA's totals. Loads again when someone comes back to the page. */
export function useOrdersUnderWay(enabled = true) {
  const [home, setHome] = useState<AdminHome | null>(null);
  const [homeFailed, setHomeFailed] = useState(false);

  const loadHome = useCallback(() => workspace.getHome().then((result) => {
    setHome(result);
    setHomeFailed(false);
  }).catch((error) => {
    console.error("Failed to load the orders under way:", error);
    setHomeFailed(true);
  }), []);

  useEffect(() => {
    if (!enabled) return;
    queueMicrotask(() => setHome((shown) => shown ?? workspace.getHome.last()));
    void loadHome();
    const refresh = () => void loadHome();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [enabled, loadHome]);

  return {home, homeFailed, loadHome};
}

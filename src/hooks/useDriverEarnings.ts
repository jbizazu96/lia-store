import {useEffect, useState} from "react";
import {driverWorkspaceClientService, lastDriverPage} from "@/services/driver/driverWorkspaceClientService";
import type {DriverEarnings} from "@/types/driverWorkspace";

/** Seven days of pay. The days on the page stay until the next ones have come. */
export function useDriverEarnings() {
  const [weeksBack, setWeeksBack] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [shown, setShown] = useState<{weeksBack: number; earnings: DriverEarnings} | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    const show = (earnings: DriverEarnings | null) => {
      if (current && earnings) setShown({weeksBack, earnings});
    };
    queueMicrotask(() => {
      if (current) setFailed(false);
      show(lastDriverPage.earnings(weeksBack));
    });
    driverWorkspaceClientService.getEarnings(weeksBack).then(show).catch(() => {
      if (current) setFailed(true);
    });
    return () => {
      current = false;
    };
  }, [weeksBack, attempt]);

  return {
    shown,
    failed,
    loading: shown !== null && shown.weeksBack !== weeksBack && !failed,
    showWeek: setWeeksBack,
    retry: () => setAttempt((count) => count + 1),
  };
}

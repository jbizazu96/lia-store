import {useEffect, useState} from "react";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminApplicationListItem, AdminApplicationStatus} from "@/types/adminWorkspace";
import {isLiasTurn, type ApplicationType} from "@/utils/applications";

/** Whoever waits for LIA after this one. Looks only while this one waits too, because it reads every application. */
export function useNextApplication(type: ApplicationType, id: string, status: AdminApplicationStatus | undefined, step: string | undefined) {
  const [next, setNext] = useState<AdminApplicationListItem | null>(null);
  const [wasWaiting, setWasWaiting] = useState(false);
  if (status === "pending_review" && !wasWaiting) setWasWaiting(true);

  useEffect(() => {
    if (!wasWaiting) return;
    let current = true;
    void (type === "store" ? workspace.getStoreApplications() : workspace.getDriverApplications())
      .then(({applications}) => {
        if (!current) return;
        const yours = applications.filter((item) => isLiasTurn(item.step));
        const after = yours.slice(yours.findIndex((item) => item.id === id) + 1);
        setNext(after[0] ?? yours.find((item) => item.id !== id) ?? null);
      })
      .catch((error) => console.error("Failed to find the next application:", error));
    return () => { current = false; };
  }, [id, step, type, wasWaiting]);

  return next && {href: `/${type}-applications/${next.id}`, name: next.name};
}

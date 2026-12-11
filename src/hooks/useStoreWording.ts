"use client";

import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {storeWordingFor, type StoreWording} from "@/config/storeWording";

/*
 * Dashboard words for the signed-in business's kind. Until the workspace
 * loads, or when the kind is missing, this returns the grocery wording,
 * which is the dashboard's original text.
 */
export function useStoreWording(): StoreWording {
  const {entry} = useStoreWorkspace();
  return storeWordingFor(entry?.store?.storeKind);
}

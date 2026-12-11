"use client";
/* eslint-disable react-hooks/set-state-in-effect -- auth transitions intentionally initialize or clear the owner draft */

/*
  Store Onboarding Hook.

  Loads the signed-in store owner's onboarding draft and exposes a refresh
  function. When the previous page just saved, its draft is shown at once and
  the server copy is loaded quietly in the background, so moving between
  pages does not show a loading screen.
*/
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { storeOnboardingService } from "@/services/store/storeOnboardingService";
import type { StoreOnboardingDraft } from "@/types/storeOnboarding";

export function useStoreOnboarding() {
  const { user, loading: authLoading } = useAuth();
  const [draft, setDraft] = useState<StoreOnboardingDraft | null>(() => user ? storeOnboardingService.rememberedDraft(user.uid) : null);
  const [loading, setLoading] = useState(() => !draft);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (quiet: boolean) => {
    if (!user) return;
    if (!quiet) setLoading(true);
    try {
      setDraft(await storeOnboardingService.getDraft(user.uid));
      setError(null);
    } catch (cause) {
      /* A failed background refresh keeps the draft that is already shown. */
      if (!quiet) setError(cause instanceof Error ? cause.message : "Unable to load onboarding.");
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [user]);

  const refresh = useCallback(() => load(false), [load]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setDraft(null); setLoading(false); return; }
    const remembered = storeOnboardingService.rememberedDraft(user.uid);
    if (remembered) {
      setDraft(remembered);
      setLoading(false);
      void load(true);
      return;
    }
    void load(false);
  }, [authLoading, load, user]);

  return { user, draft, loading: authLoading || loading, error, refresh };
}

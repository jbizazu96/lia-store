"use client";
/* eslint-disable react-hooks/set-state-in-effect -- auth transitions intentionally initialize or clear the owner draft */

/*
|--------------------------------------------------------------------------
| Driver Onboarding Hook
|--------------------------------------------------------------------------
|
| Loads only the authenticated driver's private draft and exposes a refresh
| method for use after each saved step.
|
*/

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useAuth,
} from "@/context/AuthContext";
import {
  driverOnboardingService,
} from "@/services/driver/driverOnboardingService";
import type {
  DriverOnboardingDraft,
} from "@/types/driverOnboarding";

export function useDriverOnboarding() {
  const { user, loading: authLoading } = useAuth();
  const [draft, setDraft] = useState<DriverOnboardingDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (fresh: boolean) => {
    if (!user) return;

    setLoading(true);
    try {
      setDraft(await driverOnboardingService.getDraft(fresh));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load driver onboarding.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setDraft(null);
      setLoading(false);
      return;
    }

    void load(false);
  }, [authLoading, load, user]);

  const refresh = useCallback(() => load(true), [load]);

  return {
    user,
    draft,
    loading: authLoading || loading,
    error,
    refresh,
  };
}

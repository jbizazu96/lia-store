"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {useSearchParams} from "next/navigation";
import {isStripeConnectClientError, stripeConnectClientService} from "@/services/payment/stripeConnectClientService";
import type {StoreWorkspaceStore} from "@/services/store/storeWorkspaceClientService";
import type {StripeConnectAccountSummary} from "@/types/stripeConnect";

/* The server has already saved these. This only updates the screen. */
function stripeFields(account: StripeConnectAccountSummary): Partial<StoreWorkspaceStore> {
  return {
    stripeAccountId: account.accountId,
    stripeAccountStatus: account.onboardingStatus,
    stripeChargesEnabled: account.chargesEnabled,
    stripeTransfersEnabled: account.transfersEnabled,
    stripePayoutsEnabled: account.payoutsEnabled,
    stripeDetailsSubmitted: account.detailsSubmitted,
    stripeRequiresAction: account.requiresAction,
    stripeIsReady: account.isReady,
  };
}

/** Raw Stripe or Firebase server errors are never shown. */
function safeMessage(error: unknown, fallback: string): string {
  return isStripeConnectClientError(error) ? error.message : fallback;
}

/**
 * Loads the live Stripe status when the payment section opens and sends the
 * owner to Stripe's own pages to change it.
 */
export function useStripeConnection(storeId: string, onChange: (values: Partial<StoreWorkspaceStore>) => void) {
  const stripeReturnState = useSearchParams().get("stripe");
  const hasStarted = useRef(false);
  const [connecting, setConnecting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [connectError, setConnectError] = useState("");

  const checkStatus = useCallback(async () => {
    setChecking(true);
    setStatusError("");
    try {
      const {account} = await stripeConnectClientService.getAccountStatus(storeId);
      if (account) onChange(stripeFields(account));
    } catch (error) {
      console.error("Unable to load Stripe account status:", error);
      setStatusError(safeMessage(error, "Your Stripe status could not be checked."));
    } finally {
      setChecking(false);
    }
  }, [onChange, storeId]);

  /* Finds or creates the account, then opens a single-use Stripe link. */
  const openStripe = useCallback(async () => {
    setConnecting(true);
    setConnectError("");
    try {
      const {account} = await stripeConnectClientService.createOrRetrieveAccount(storeId);
      onChange(stripeFields(account));
      const {onboarding} = await stripeConnectClientService.createOnboardingLink(storeId);
      window.location.assign(onboarding.url);
    } catch (error) {
      console.error("Unable to open Stripe onboarding:", error);
      setConnectError(safeMessage(error, "Stripe could not be opened. Please try again."));
      setConnecting(false);
    }
  }, [onChange, storeId]);

  /*
    Coming back from Stripe does not prove setup is finished, so the status is
    always checked. stripe=refresh means the link expired and needs a new one.
  */
  useEffect(() => {
    if (!storeId || hasStarted.current) return;
    hasStarted.current = true;
    queueMicrotask(() => void (stripeReturnState === "refresh" ? openStripe() : checkStatus()));
  }, [checkStatus, openStripe, storeId, stripeReturnState]);

  return {connecting, checking, statusError, connectError, checkStatus, openStripe};
}

"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {FormCard, focusRing} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {functions} from "@/lib/firebase";
import {httpsCallable} from "@/lib/serverFunctions";
import {accountLogoutService} from "@/services/auth/customerLogoutService";

export function CloseAccount() {
  const {confirm} = useConfirmation();
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const request = async () => {
    if (!await confirm({title: "Ask LIA to delete your account?", message: "You will be signed out, and you can’t use your driver account while LIA looks at your request.", confirmLabel: "Send request", cancelLabel: "Keep account", destructive: true})) return;
    setSending(true);
    setError("");
    try {
      await httpsCallable(functions, "requestAccountDeletion")({ownerType: "driver", reasonCode: "no_longer_needed", reasonDetails: null});
      await accountLogoutService.logout();
      router.replace("/login?accountDeletion=review");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your request could not be sent. Please try again.");
      setSending(false);
    }
  };

  return (
    <FormCard title="Before you ask" description="LIA looks at every request before anything is deleted. After that, it can’t be undone.">
      <button type="button" disabled={sending} onClick={() => void request()} className={`h-11 rounded-xl border border-red-200 bg-white px-5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60 ${focusRing}`}>{sending ? "Sending…" : "Ask to delete my account"}</button>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
    </FormCard>
  );
}

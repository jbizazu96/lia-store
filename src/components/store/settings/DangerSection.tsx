"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {httpsCallable} from "@/lib/serverFunctions";
import {StoreDialog} from "@/components/store/StoreDialog";
import {FormCard, focusRing} from "@/components/store/StoreFormFields";
import {useStoreWording} from "@/hooks/useStoreWording";
import {auth, functions} from "@/lib/firebase";
import {customerLogoutService} from "@/services/auth/customerLogoutService";

export function DangerSection() {
  const wording = useStoreWording();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const requestDeletion = async () => {
    setSending(true);
    setError("");
    try {
      if (!auth.currentUser) throw new Error("You are signed out. Sign in and try again.");
      /*
       * Nothing is deleted in the browser. The backend creates a request that
       * an administrator reviews before the deletion engine runs.
       */
      await httpsCallable(functions, "requestAccountDeletion")({
        ownerType: "store",
        reasonCode: "no_longer_needed",
        reasonDetails: null,
      });
      await customerLogoutService.logout();
      router.replace("/login?accountDeletion=review");
    } catch (reason) {
      console.error("Error requesting account deletion:", reason);
      setError(reason instanceof Error ? reason.message : "Your request could not be sent. Please try again.");
      setSending(false);
    }
  };

  return (
    <FormCard title={`Delete your ${wording.business} and account`} description="LIA reviews every request before anything is deleted. After that, it can’t be undone.">
      <button type="button" onClick={() => {setError(""); setOpen(true);}} className={`h-11 rounded-xl border border-red-200 bg-white px-5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 ${focusRing}`}>Request deletion</button>
      {open && (
        <StoreDialog
          title="Request deletion?"
          onClose={() => {if (!sending) setOpen(false);}}
          actions={<>
            <button type="button" onClick={() => setOpen(false)} disabled={sending} className={`h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>Keep account</button>
            <button type="button" onClick={() => void requestDeletion()} disabled={sending} className={`h-11 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 ${focusRing}`}>{sending ? "Sending…" : "Request deletion"}</button>
          </>}
        >
          <p>LIA will review your request to delete your {wording.business} and account. You will be signed out now.</p>
          {error && <p role="alert" className="mt-3 font-medium text-red-700">{error}</p>}
        </StoreDialog>
      )}
    </FormCard>
  );
}

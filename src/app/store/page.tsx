"use client";
/* eslint-disable react-hooks/set-state-in-effect -- the entry effect initializes state from the protected workspace service */

/*
  React hooks.
*/
import {useCallback, useEffect, useState} from "react";
import {useRouter} from "next/navigation";

/*
  Firebase imports.
*/
import {auth} from "@/lib/firebase";
import {
  storeWorkspaceClientService,
} from "@/services/store/storeWorkspaceClientService";
import {HeadStart} from "@/components/auth/HeadStart";
import {startStorePage} from "@/services/store/storeHeadStart";
import { BrandedLoader } from "@/components/ui/BrandedLoader";
import {
  RoleGuard,
} from "@/components/auth/RoleGuard";
import {RefreshCw, TriangleAlert} from "lucide-react";
import {StatusPage, statusPrimaryButton} from "@/components/store/onboarding/StatusPage";
import {getStoreEntryDestination} from "@/services/store/storeEntryNavigation";

function StorePageContent() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const checkStore = useCallback(async () => {
      setLoading(true);
      setError("");
      const user = auth.currentUser;

      if (!user) {
        router.push("/login");
        return;
      }

      try {
        const entry =
          await storeWorkspaceClientService.getEntry();

        router.replace(getStoreEntryDestination(entry));
      } catch (error) {
        console.error("Error checking store:", error);
        setError("We could not load your store workspace. Your store information has not been changed.");
        setLoading(false);
      }
  }, [router]);

  useEffect(() => {
    void checkStore();
  }, [checkStore]);

  if (error) {
    return (
      <StatusPage icon={TriangleAlert} tone="problem" title="We couldn’t open your store" message={error} actions={
        <button type="button" onClick={() => void checkStore()} className={statusPrimaryButton}><RefreshCw aria-hidden="true" className="h-4 w-4" /> Try again</button>
      } />
    );
  }

  return loading ? (
    <BrandedLoader message="Loading Store" />
  ) : null;
}

export default function StorePage() {
  return (
    <HeadStart start={startStorePage}>
      <RoleGuard
        allowedAccountTypes={[
          "store_owner",
          "store_staff",
        ]}
      >
        <StorePageContent />
      </RoleGuard>
    </HeadStart>
  );
}

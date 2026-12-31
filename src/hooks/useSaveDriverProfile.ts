import {useState} from "react";
import {useRouter} from "next/navigation";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {driverWorkspaceClientService} from "@/services/driver/driverWorkspaceClientService";
import type {DriverProfile} from "@/types/driverWorkspace";

/** Saves one part of the driver's profile and goes back to Account. The server checks everything again. */
export function useSaveDriverProfile(profile: DriverProfile) {
  const router = useRouter();
  const {showSuccess} = useSuccessToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (changes: Partial<DriverProfile>) => {
    setSaving(true);
    setError("");
    try {
      await driverWorkspaceClientService.updateProfile({...profile, ...changes});
      showSuccess("Saved.");
      router.push("/settings");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This could not be saved. Please try again.");
      setSaving(false);
    }
  };

  return {saving, error, save};
}

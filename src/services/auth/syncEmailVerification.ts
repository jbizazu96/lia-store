import {functions} from "@/lib/firebase";
import {httpsCallable} from "@/lib/serverFunctions";

/** Firebase knows when an email was verified; this copies it to the person's profile. */
export async function syncEmailVerification(): Promise<void> {
  await httpsCallable(functions, "syncEmailVerification")();
}

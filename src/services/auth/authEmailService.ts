import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";

export const authEmailService = {
  async requestVerification(): Promise<{accepted: boolean; alreadyVerified: boolean}> {
    const callable = httpsCallable<undefined, {accepted: boolean; alreadyVerified: boolean}>(
      functions,
      "requestVerificationEmail",
    );
    return (await callable()).data;
  },

  /* For a signed-out person whose verification link expired or was used. */
  async requestVerificationByAddress(email: string): Promise<void> {
    const callable = httpsCallable<{email: string}, {accepted: boolean}>(
      functions,
      "requestVerificationEmailByAddress",
    );
    await callable({email: email.trim()});
  },

  async requestPasswordReset(email: string): Promise<void> {
    const callable = httpsCallable<{email: string}, {accepted: boolean}>(
      functions,
      "requestPasswordResetEmail",
    );
    await callable({email: email.trim()});
  },
};

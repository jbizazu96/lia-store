import * as admin from "firebase-admin";
import {getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {requireActiveAdmin} from "../admin/adminAuthorizationService";

const db = getFirestore("default");

/*
  syncEmailVerification

  This function is called by the frontend after a user clicks their email
  verification link.

  Flow:
  1. Frontend applies the action code (applyActionCode)
  2. Frontend calls this function as the authenticated user
  3. This function verifies that user's email in Firebase Auth
  4. Updates Firestore to mark emailVerified: true

  This is the primary method for syncing verification status.
*/
export const syncEmailVerification = onCall(
  {
    region: "us-central1",
    maxInstances: 10,
  },
  async (request) => {
    // Check authentication
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in to call this function."
      );
    }

    try {
      /*
        Only synchronize the authenticated caller. Accepting an email from
        the browser would let one signed-in user target another profile.
      */
      const user = await admin.auth().getUser(request.auth.uid);

      // Double-check that the email is actually verified in Firebase Auth
      if (!user.emailVerified) {
        throw new HttpsError(
          "failed-precondition",
          "Email has not been verified in Firebase Auth yet."
        );
      }

      const userReference = db
        .collection("users")
        .doc(request.auth.uid);
      const userProfile = await userReference.get();

      /*
       * Master and staff administrators are intentionally provisioned only
       * under admins/{uid}. A verified administrator has nothing to sync in
       * users/{uid}; validate the admin record and return without creating an
       * ordinary application profile.
       */
      if (!userProfile.exists) {
        await requireActiveAdmin(request);
        return {
          success: true,
          uid: user.uid,
          email: user.email,
          emailVerified: true,
          updatedAt: new Date().toISOString(),
        };
      }

      // Update Firestore
      await userReference.update({
          emailVerified: true,
          emailVerifiedAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

      console.log(`✅ Firestore updated for user: ${user.uid} (${user.email})`);

      return {
        success: true,
        uid: user.uid,
        email: user.email,
        emailVerified: true,
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error("❌ Error in syncEmailVerification:", error);

      if (error instanceof HttpsError) {
        throw error;
      }

      // Handle specific Firebase Auth errors
      const err = error as {code?: string; message?: string};
      if (err.code === "auth/user-not-found") {
        throw new HttpsError(
          "not-found",
          "No user found with this email address."
        );
      }

      // Re-throw other errors
      throw new HttpsError(
        "internal",
        err.message || "Failed to sync email verification status."
      );
    }
  }
);

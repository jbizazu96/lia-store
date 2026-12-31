import {defineSecret} from "firebase-functions/params";
import {onSchedule} from "firebase-functions/v2/scheduler";
import Stripe from "stripe";
import {accountDeletionScheduler} from "../accountDeletion/accountDeletionScheduler";

/* Firebase gives the secret only to functions that ask for it in `secrets`. */
const stripeSecretKey = defineSecret("STRIPE_SECRET_KEY");

export const processAccountDeletionRequests =
  onSchedule(
    {
      /* Once a week: Monday at 5 AM. */
      schedule: "0 5 * * 1",
      timeZone: "America/Chicago",
      region: "us-central1",
      memory: "512MiB",
      timeoutSeconds: 540,

      secrets: [
        stripeSecretKey,
      ],
    },
    async () => {
      console.log(
        "Starting account deletion scheduler..."
      );

      const stripe =
        new Stripe(
          stripeSecretKey.value()
        );

      await accountDeletionScheduler.run({
        stripe,
      });

      console.log(
        "Account deletion scheduler completed."
      );
    }
  );

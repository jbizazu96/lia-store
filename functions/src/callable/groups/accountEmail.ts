import {groupCallables} from "../groupCallables";
import {requestPasswordResetEmail, requestVerificationEmail, requestVerificationEmailByAddress} from "../authEmail";

export const accountEmail = groupCallables({
  requestPasswordResetEmail,
  requestVerificationEmail,
  requestVerificationEmailByAddress,
});

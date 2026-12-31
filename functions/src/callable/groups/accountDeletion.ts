import {groupCallables} from "../groupCallables";
import {requestAccountDeletion, cancelAccountDeletion} from "../requestAccountDeletion";

export const accountDeletion = groupCallables({
  requestAccountDeletion,
  cancelAccountDeletion,
});

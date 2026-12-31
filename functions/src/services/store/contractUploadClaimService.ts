import {getAuth} from "firebase-admin/auth";

/*
 * Storage rules can't read LIA's database, so the server says in the
 * administrator's token which contract they may upload, one at a time.
 */
const CLAIM = "contractUploadId";

export async function allowContractUpload(uid: string, contractId: string): Promise<void> {
  const {customClaims} = await getAuth().getUser(uid);
  await getAuth().setCustomUserClaims(uid, {...customClaims, [CLAIM]: contractId});
}

export async function endContractUpload(uid: string, contractId: string): Promise<void> {
  const {customClaims} = await getAuth().getUser(uid);
  if (customClaims?.[CLAIM] !== contractId) return;
  const rest = {...customClaims};
  delete rest[CLAIM];
  await getAuth().setCustomUserClaims(uid, rest);
}

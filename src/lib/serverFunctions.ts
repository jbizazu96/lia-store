import {
  httpsCallable as firebaseCallable,
  type Functions,
  type HttpsCallableOptions,
  type HttpsCallableResult,
} from "firebase/functions";

import {forgetStoreData} from "@/services/store/storeData";
import {functionCall} from "../../shared/config/functionGroups";

/* Calls that change something: the pages must not show an older copy after them. */
const CHANGES = /^(save|set|mutate|end|complete|update|reopen|accept|create|delete|prepare|fail|ensure|submit)[A-Z]/;
/* Everything an administrator does, except looking something up. */
const ADMIN_CHANGES = /^(?!get|search).*Admin/;

/*
 * Use this instead of Firebase's own httpsCallable: most callables are
 * published in groups, and this finds the right group from the name.
 */
export function httpsCallable<RequestData = unknown, ResponseData = unknown>(
  functions: Functions,
  name: string,
  options?: HttpsCallableOptions,
): (data?: RequestData | null) => Promise<HttpsCallableResult<ResponseData>> {
  return (data) => {
    const call = functionCall(name, data);
    const answer = firebaseCallable<unknown, ResponseData>(functions, call.name, options)(call.data);
    /* Also after an error: it may have been saved anyway. */
    return CHANGES.test(name) || ADMIN_CHANGES.test(name) ? answer.finally(forgetStoreData) : answer;
  };
}

const wokenAt = new Map<string, number>();

/**
 * Wakes the server function that holds this callable, so that calling it later
 * is quick. It asks only what a browser asks before a call: nothing runs and
 * nothing is read. Not again within `awakeMs`.
 */
export function wakeFunction(name: string, awakeMs: number): void {
  const published = functionCall(name, null).name;
  if (Date.now() - (wokenAt.get(published) ?? 0) < awakeMs) return;
  wokenAt.set(published, Date.now());
  /* The browser always reports this as failed, because functions accept only POST. */
  void fetch(`https://us-central1-${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.cloudfunctions.net/${published}`, {method: "OPTIONS"}).catch(() => undefined);
}

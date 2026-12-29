import {
  httpsCallable as firebaseCallable,
  type Functions,
  type HttpsCallableOptions,
  type HttpsCallableResult,
} from "firebase/functions";

import {functionCall} from "../../shared/config/functionGroups";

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
    return firebaseCallable<unknown, ResponseData>(functions, call.name, options)(call.data);
  };
}

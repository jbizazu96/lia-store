import {CallableFunction, HttpsError, onCall} from "firebase-functions/v2/https";
import type {MemoryOption} from "firebase-functions/v2";

/* Any callable, whatever its input and answer are. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Member = CallableFunction<any, any>;

/* What Firebase gives a function that doesn't ask for more. */
const DEFAULT_MEMORY_MB = 256;
const DEFAULT_TIMEOUT_SECONDS = 60;

const numberOr = (value: unknown, fallback: number) => typeof value === "number" ? value : fallback;

/*
 * Publishes several callables as one function. The caller sends
 * {action: "<callable name>", input}, and that callable runs exactly as if it
 * had been called itself, with its own sign-in and permission checks.
 * The group gets every secret, and the largest memory and timeout, its members ask for.
 */
export function groupCallables(members: Record<string, Member>) {
  const endpoints = Object.values(members).map((member) => member.__endpoint);
  const secrets = new Set(endpoints.flatMap((endpoint) => (endpoint.secretEnvironmentVariables ?? []).map(({key}) => key)));
  const memory = Math.max(DEFAULT_MEMORY_MB, ...endpoints.map((endpoint) => numberOr(endpoint.availableMemoryMb, 0)));
  const timeoutSeconds = Math.max(DEFAULT_TIMEOUT_SECONDS, ...endpoints.map((endpoint) => numberOr(endpoint.timeoutSeconds, 0)));

  return onCall({
    region: "us-central1",
    memory: (memory >= 1024 ? `${memory / 1024}GiB` : `${memory}MiB`) as MemoryOption,
    timeoutSeconds,
    secrets: [...secrets],
  }, async (request) => {
    const {action, input} = (request.data ?? {}) as {action?: unknown; input?: unknown};
    if (typeof action !== "string" || !Object.prototype.hasOwnProperty.call(members, action)) {
      throw new HttpsError("invalid-argument", "This action does not exist.");
    }
    return members[action].run({...request, data: input ?? null});
  });
}

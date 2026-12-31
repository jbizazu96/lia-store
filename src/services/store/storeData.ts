import {auth} from "@/lib/firebase";

/*
 * What the store and driver pages loaded last, so that a page opens at once while newer
 * data loads. Only in memory, and only for the account that is signed in.
 */

/* A page that opens may use an answer that is this new, such as one loaded ahead of it. */
const JUST_LOADED_MS = 10_000;

const saved = new Map<string, {value: unknown; at: number}>();
const loading = new Map<string, Promise<unknown>>();
let account = "";

function checkAccount(): void {
  const uid = auth.currentUser?.uid ?? "";
  if (uid === account) return;
  account = uid;
  forgetStoreData();
}

/** Forgets everything. Runs after anything the store changes, so that an old copy never shows. */
export function forgetStoreData(): void {
  saved.clear();
  /* An answer that is still on its way may be from before the change. */
  loading.clear();
}

/** What a page showed last, however old. Always load again after showing it. */
export function lastStoreData<T>(key: string): T | null {
  checkAccount();
  return (saved.get(key)?.value as T | undefined) ?? null;
}

/** Loads a page's data. With `fresh`, never uses an answer that was asked for earlier. */
export function loadStoreData<T>(key: string, load: () => Promise<T>, fresh = false): Promise<T> {
  checkAccount();
  if (!fresh) {
    const started = loading.get(key) as Promise<T> | undefined;
    if (started) return started;
    const last = saved.get(key);
    if (last && Date.now() - last.at < JUST_LOADED_MS) return Promise.resolve(last.value as T);
  }
  const request: Promise<T> = load().then((value) => {
    /* Not after a newer request, a change or another account. */
    if (loading.get(key) === request) saved.set(key, {value, at: Date.now()});
    return value;
  }).finally(() => {
    if (loading.get(key) === request) loading.delete(key);
  });
  loading.set(key, request);
  return request;
}

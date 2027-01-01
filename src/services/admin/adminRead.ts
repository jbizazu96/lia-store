import {lastStoreData, loadStoreData} from "@/services/store/storeData";

type Ask = <T>(name: string, data?: unknown) => Promise<T>;

export interface AdminRead<Args extends unknown[], T> {
  /** Uses an answer that is already on its way or only seconds old. */
  (...args: Args): Promise<T>;
  /** Always asks the server. */
  fresh: (...args: Args) => Promise<T>;
  /** What the same question answered last, to show while it loads again. Never fill a form with it. */
  last: (...args: Args) => T | null;
}

/**
 * A question the admin pages ask the server. `input` turns what the page passes
 * into what the server gets. Answers stay in memory (services/store/storeData.ts).
 */
export function adminRead<Args extends unknown[], T>(ask: Ask, name: string, input?: (...args: Args) => unknown): AdminRead<Args, T> {
  const load = (args: Args, fresh: boolean) => {
    const data = input?.(...args);
    return loadStoreData(keyFor(name, data), () => ask<T>(name, data), fresh);
  };
  return Object.assign((...args: Args) => load(args, false), {
    fresh: (...args: Args) => load(args, true),
    last: (...args: Args) => lastStoreData<T>(keyFor(name, input?.(...args))),
  });
}

const keyFor = (name: string, data: unknown) => `admin:${name}:${JSON.stringify(data) ?? ""}`;

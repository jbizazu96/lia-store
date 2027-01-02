import {requireOptionalNativeModule} from "expo";
import {AppState} from "react-native";

/* Apps built before this was added don't have it, and never say "no internet". */
const network = requireOptionalNativeModule("ExpoNetwork")
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? require("expo-network") as typeof import("expo-network")
  : null;

/* Changing from Wi-Fi to mobile data leaves a short gap, which isn't worth a page. */
const GAP_MS = 1_500;

let online = true;
let gap: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function change(next: boolean): void {
  clearTimeout(gap);
  gap = undefined;
  if (online === next) return;
  online = next;
  listeners.forEach((listener) => listener());
}

/* Asks the phone again. True when it has a connection, or can't tell. */
export async function checkOnline(): Promise<boolean> {
  const connected = await network?.getNetworkStateAsync().then(
    ({isConnected}) => isConnected !== false,
    () => true,
  ) ?? true;
  change(connected);
  return connected;
}

function start(): void {
  if (!network) return;
  network.addNetworkStateListener(({isConnected}) => {
    if (isConnected !== false) change(true);
    else gap ??= setTimeout(() => void checkOnline(), GAP_MS);
  });
  AppState.addEventListener("change", (state) => { if (state === "active") void checkOnline(); });
  void checkOnline();
}
start();

export const isOnline = () => online;

export function listenToOnline(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

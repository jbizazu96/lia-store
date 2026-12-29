import {useEffect} from "react";
import {AppState} from "react-native";
import {useLoad} from "@/hooks/useLoad";
import {forgetHomeContent, getHomeContent, listenToHomeChanges} from "@/services/catalog";

/*
 * The admin's promotions and top card choices. An open app asks again as
 * soon as the admin saves, and when the customer comes back to it, because
 * promotions can start and end by date.
 */
export function useHomeContent() {
  const {data, failed, reload} = useLoad("home content", getHomeContent);
  useEffect(() => {
    const stop = listenToHomeChanges(() => {
      forgetHomeContent();
      void reload();
    });
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") void reload(); });
    return () => {
      stop();
      subscription.remove();
    };
  }, [reload]);
  return {content: data, failed, reload};
}

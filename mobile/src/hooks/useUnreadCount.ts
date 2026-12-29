import {useEffect, useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {listenToUnread} from "@/services/notifications";

/* Unread notifications as text: "", "3" or "9+". */
export function useUnreadCount(): string {
  const {status, user} = useAuth();
  const uid = status === "ready" ? user?.uid ?? "" : "";
  const [unread, setUnread] = useState({uid: "", count: 0});
  useEffect(() => uid
    ? listenToUnread(uid, (count) => setUnread({uid, count}))
    : undefined, [uid]);
  if (unread.uid !== uid || !unread.count) return "";
  return unread.count > 9 ? "9+" : String(unread.count);
}

import {useEffect, useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {auth} from "@/lib/firebase";
import {notificationService} from "@/services/notification/notificationService";
import {listenForNotificationMutations} from "@/services/notification/notificationSync";

const report = (error: unknown) => console.error("Failed to count notifications:", error);

/** How many notifications the signed-in person hasn't read. */
export function useUnreadNotifications(): number {
  const {user} = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    try {
      return notificationService.listenForUnreadCount(user.uid, setCount, report);
    } catch (error) {
      report(error);
    }
  }, [user]);

  /* Reading or deleting them on their page changes the number too. */
  useEffect(() => listenForNotificationMutations("user", () => {
    const uid = auth.currentUser?.uid;
    if (uid) void notificationService.getUnreadCount(uid).then(setCount).catch(report);
  }), []);

  return count;
}

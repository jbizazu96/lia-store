import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from "@react-native-firebase/firestore";
import {callFunction, db} from "@/lib/firebase";

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  link: string;
  orderId: string;
  read: boolean;
  createdAt: Date | null;
}

const NEWEST = 50;
/* Enough to know there are more than nine. */
const UNREAD_LIMIT = 10;

const notificationsOf = (uid: string) => collection(db, "users", uid, "notifications");
const text = (value: unknown) => typeof value === "string" ? value : "";

/* The newest notifications, live. */
export function listenToNotifications(
  uid: string,
  onNotifications: (notifications: AppNotification[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    query(notificationsOf(uid), orderBy("createdAt", "desc"), limit(NEWEST)),
    (snapshot) => onNotifications(snapshot.docs.map((document) => {
      const data = document.data();
      return {
        id: document.id,
        title: text(data.title),
        body: text(data.body),
        link: text(data.deepLink),
        orderId: text(data.orderId),
        read: data.read === true,
        createdAt: data.createdAt?.toDate?.() ?? null,
      };
    })),
    onError,
  );
}

/* How many are unread, live. Stops counting at ten. */
export function listenToUnread(uid: string, onCount: (count: number) => void): () => void {
  return onSnapshot(
    query(notificationsOf(uid), where("read", "==", false), limit(UNREAD_LIMIT)),
    (snapshot) => onCount(snapshot.size),
    (error) => console.warn("Unable to count notifications", error),
  );
}

export async function markRead(uid: string, notificationId: string): Promise<void> {
  await updateDoc(doc(db, "users", uid, "notifications", notificationId), {read: true});
}

export async function deleteNotification(uid: string, notificationId: string): Promise<void> {
  await deleteDoc(doc(db, "users", uid, "notifications", notificationId));
}

/* The server works through a few hundred at a time. */
export async function changeAllNotifications(action: "mark-read" | "clear"): Promise<void> {
  let hasMore = true;
  while (hasMore) {
    ({hasMore} = await callFunction<{hasMore: boolean}>("processUserNotificationBatch", {action}));
  }
}

export interface NotificationPreferences {
  orderUpdates: boolean;
  promotions: boolean;
  storeUpdates: boolean;
  productUpdates: boolean;
  marketing: boolean;
}

export async function saveNotificationPreferences(
  change: Partial<NotificationPreferences>,
): Promise<void> {
  await callFunction("updateCustomerNotificationPreferences", change);
}

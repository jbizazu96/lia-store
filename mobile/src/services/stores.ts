import {
  collection,
  onSnapshot,
  orderBy,
  query,
} from "@react-native-firebase/firestore";
import {mapStoreDocument} from "@shared/store/publicStore";
import {isStoreCustomerVisible} from "@shared/store/storeAvailability";
import type {Store} from "@shared/types/store";
import {db} from "@/lib/firebase";

/*
 * Live list of the stores customers may see. storePublicProfiles is the
 * server-managed public copy; the app must never read the private "stores".
 */
export function listenToStores(
  onChange: (stores: Store[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    query(collection(db, "storePublicProfiles"), orderBy("name", "asc")),
    (snapshot) => onChange(
      snapshot.docs
        .map((document) => mapStoreDocument(document.id, document.data()))
        .filter(isStoreCustomerVisible),
    ),
    onError,
  );
}

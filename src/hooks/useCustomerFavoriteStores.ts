/*
|--------------------------------------------------------------------------
| Customer Saved Stores Hook
|--------------------------------------------------------------------------
|
| Maintains a small optimistic view of the customer's saved stores while the
| callable remains the source of truth. Failed changes are rolled back.
|
*/

"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";
import {useRouter} from "next/navigation";
import {auth} from "@/lib/firebase";
import {signInLink} from "@/services/auth/nextPage";
import {
  customerFavoriteStoreClientService,
} from "@/services/store/customerFavoriteStoreClientService";

export function useCustomerFavoriteStores() {
  const router = useRouter();
  const [storeIds, setStoreIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    void auth.authStateReady()
      .then(() => auth.currentUser ? customerFavoriteStoreClientService.get() : {storeIds: []})
      .then(({ storeIds: ids }) => {
        if (active) {
          setStoreIds(ids);
        }
      })
      .catch((error) => {
        console.error("Unable to load saved stores:", error);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const setFavorite = useCallback(
    async (
      storeId: string,
      isFavorite: boolean
    ) => {
      if (!auth.currentUser) {
        router.push(signInLink());
        return;
      }

      const previousStoreIds = storeIds;
      const nextStoreIds = isFavorite
        ? [...new Set([...previousStoreIds, storeId])]
        : previousStoreIds.filter((id) => id !== storeId);

      setStoreIds(nextStoreIds);

      try {
        const result = await customerFavoriteStoreClientService.set(
          storeId,
          isFavorite
        );

        setStoreIds(result.storeIds);
      } catch (error) {
        setStoreIds(previousStoreIds);
        throw error;
      }
    },
    [router, storeIds]
  );

  return {
    storeIds,
    loading,
    isFavorite: (storeId: string) => storeIds.includes(storeId),
    setFavorite,
  };
}

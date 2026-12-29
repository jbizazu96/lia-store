import {useRouter} from "expo-router";
import {createContext, use, useCallback, useMemo, useRef, useState, type ReactNode} from "react";
import {Alert} from "react-native";
import {useAuth} from "@/context/AuthContext";
import {setFavoriteStore, toAccountError} from "@/services/account";

interface Favorites {
  storeIds: string[];
  /* Shows at once and is undone if the server refuses. Guests sign in first. */
  toggle: (storeId: string) => void;
}

const NONE: string[] = [];
const FavoritesContext = createContext<Favorites | null>(null);

export function FavoritesProvider({children}: {children: ReactNode}) {
  const router = useRouter();
  const {status, savedFavorites} = useAuth();
  const [state, setState] = useState({saved: savedFavorites, storeIds: savedFavorites ?? NONE});
  /* One change at a time: the server rewrites the whole list each time. */
  const queue = useRef(Promise.resolve());

  /* Start again from the server's list whenever the account is loaded. */
  if (state.saved !== savedFavorites) setState({saved: savedFavorites, storeIds: savedFavorites ?? NONE});
  const {storeIds} = state;

  const set = useCallback((storeId: string, isFavorite: boolean) => setState((current) => ({
    ...current,
    storeIds: isFavorite
      ? [...new Set([...current.storeIds, storeId])]
      : current.storeIds.filter((id) => id !== storeId),
  })), []);

  const toggle = useCallback((storeId: string) => {
    if (status !== "ready") {
      router.push("/sign-in");
      return;
    }
    const isFavorite = !storeIds.includes(storeId);
    set(storeId, isFavorite);
    queue.current = queue.current.then(() => setFavoriteStore(storeId, isFavorite)).catch((error) => {
      set(storeId, !isFavorite);
      Alert.alert("Not saved", toAccountError(error, "We couldn't save this store. Please try again.").message);
    });
  }, [status, storeIds, router, set]);

  const value = useMemo(() => ({storeIds, toggle}), [storeIds, toggle]);
  return <FavoritesContext value={value}>{children}</FavoritesContext>;
}

export function useFavorites(): Favorites {
  const value = use(FavoritesContext);
  if (!value) throw new Error("useFavorites needs FavoritesProvider above it.");
  return value;
}

import {onAuthStateChanged, type User} from "@react-native-firebase/auth";
import {createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import {useBackOnline} from "@/hooks/useOnline";
import {auth, callFunction} from "@/lib/firebase";
import type {SavedCart} from "@/services/cart";
import {saveRecentSearches} from "@/services/recentSearches";
import {isVerified, loadAccount, signOutCustomer, type CustomerProfile} from "@/services/account";

/*
 * needsProfile: signed in with Google or Apple for the first time.
 * needsTerms: LIA's terms changed since this customer accepted them.
 * failed: signed in, but the account couldn't be loaded (often no internet).
 */
export type AuthStatus =
  | "loading" | "signedOut" | "needsProfile" | "needsTerms" | "ready" | "failed";

interface Session {
  status: AuthStatus;
  user: User | null;
  profile: CustomerProfile | null;
  /* The cart saved on the server when the account was loaded. CartContext owns it after that. */
  savedCart: SavedCart | null;
  /* The same, for FavoritesContext. */
  savedFavorites: string[] | null;
}

interface AuthState extends Session {
  /* Why the last sign-in was refused, for the sign-in screen. */
  notice: string;
  clearNotice: () => void;
  /* Ask the server again, after a profile change or a failure. */
  reload: () => Promise<void>;
}

const SIGNED_OUT: Session = {status: "signedOut", user: null, profile: null, savedCart: null, savedFavorites: null};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
  const [session, setSession] = useState<Session>({...SIGNED_OUT, status: "loading"});
  const [notice, setNotice] = useState("");
  const latest = useRef(0);
  const wasSignedIn = useRef(false);

  const load = useCallback(async (user: User | null) => {
    /* Ignore an answer that arrives after a newer sign-in or sign-out. */
    const request = ++latest.current;
    /* Registration signs in briefly before the email is verified. */
    if (!user || !isVerified(user)) {
      /* The next person on this phone must not see them. */
      if (wasSignedIn.current) saveRecentSearches([]);
      wasSignedIn.current = false;
      setSession(SIGNED_OUT);
      return;
    }
    wasSignedIn.current = true;
    setNotice("");
    setSession((current) => current.user?.uid === user.uid && current.status !== "failed"
      ? current
      : {status: "loading", user, profile: null, savedCart: null, savedFavorites: null});

    const result = await loadAccount();
    if (request !== latest.current) return;
    if (result.status === "refused") {
      setNotice(result.message);
      await signOutCustomer();
      return;
    }
    setSession({
      status: result.status,
      user,
      profile: "profile" in result ? result.profile : null,
      savedCart: "cart" in result ? result.cart : null,
      savedFavorites: "favoriteStoreIds" in result ? result.favoriteStoreIds : null,
    });
    if ("profile" in result) {
      callFunction("syncEmailVerification").catch((error) => {
        console.warn("Unable to sync email verification", error);
      });
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, (user) => void load(user)), [load]);

  useBackOnline(() => { if (session.status === "failed") void load(auth.currentUser); });

  const value = useMemo<AuthState>(() => ({
    ...session,
    notice,
    clearNotice: () => setNotice(""),
    reload: () => load(auth.currentUser),
  }), [session, notice, load]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthState {
  const state = use(AuthContext);
  if (!state) throw new Error("useAuth needs AuthProvider above it.");
  return state;
}

import {
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithPopup,
  type User,
  type UserCredential,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

export const googleAuthenticationService = {
  signIn(): Promise<UserCredential> {
    return signInWithPopup(auth, new GoogleAuthProvider());
  },

  reauthenticate(user: User): Promise<UserCredential> {
    return reauthenticateWithPopup(user, new GoogleAuthProvider());
  },
};

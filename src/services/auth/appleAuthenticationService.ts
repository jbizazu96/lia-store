import {
  OAuthProvider,
  reauthenticateWithPopup,
  signInWithPopup,
  type User,
  type UserCredential,
} from "firebase/auth";
import {auth} from "@/lib/firebase";

function appleProvider(): OAuthProvider {
  const provider = new OAuthProvider("apple.com");
  provider.addScope("email");
  provider.addScope("name");
  return provider;
}

export const appleAuthenticationService = {
  signIn(): Promise<UserCredential> {
    return signInWithPopup(auth, appleProvider());
  },

  reauthenticate(user: User): Promise<UserCredential> {
    return reauthenticateWithPopup(user, appleProvider());
  },
};

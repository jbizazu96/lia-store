"use client";

import {useRouter} from "next/navigation";
import {useAuth} from "@/context/AuthContext";
import {signInLink} from "@/services/auth/nextPage";

/** In place of a delivery fee, which depends on the address. Never show a made-up one. */
export function DeliveryNeedsAddress() {
  const router = useRouter();
  const {user} = useAuth();
  if (user) return <p>Add your address on Home to see the delivery fee.</p>;
  return (
    <p>
      <button type="button" onClick={() => router.push(signInLink())} className="font-bold text-orange-700 underline underline-offset-2">Sign in</button>
      {" "}to see the delivery fee for your address.
    </p>
  );
}

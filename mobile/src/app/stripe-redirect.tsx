import {useRouter} from "expo-router";
import {useEffect} from "react";

/*
 * Banks send customers to lia://stripe-redirect after 3D Secure. Stripe
 * handles the link itself (see _layout), so return to the screen underneath.
 */
export default function StripeRedirect() {
  const router = useRouter();
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [router]);
  return null;
}

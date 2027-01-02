import {StripeProvider, useStripe} from "@stripe/stripe-react-native";
import * as Linking from "expo-linking";
import {Stack, useRouter, type ErrorBoundaryProps} from "expo-router";
import {StatusBar} from "expo-status-bar";
import {useEffect} from "react";
import {NoInternet} from "@/components/NoInternet";
import {PageState} from "@/components/PageState";
import {PushMessages} from "@/components/PushMessages";
import {AuthProvider, useAuth} from "@/context/AuthContext";
import {CartProvider} from "@/context/CartContext";
import {FavoritesProvider} from "@/context/FavoritesContext";
import {MarketplaceProvider} from "@/context/MarketplaceContext";
import {reportError, setCrashUser} from "@/services/crash";
import {colors} from "@/theme";

const stripeKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

/* Hands the bank's 3D Secure return link back to Stripe. */
function StripeReturnLinks() {
  const {handleURLCallback} = useStripe();
  useEffect(() => {
    const subscription = Linking.addEventListener("url", ({url}) => {
      void handleURLCallback(url);
    });
    return () => subscription.remove();
  }, [handleURLCallback]);
  return null;
}

/* An account that still needs something from the customer asks for it here. */
function AccountSteps() {
  const router = useRouter();
  const {status, user} = useAuth();
  const uid = user?.uid ?? "";
  useEffect(() => setCrashUser(uid), [uid]);
  useEffect(() => {
    if (status === "needsProfile") router.navigate("/complete-profile");
    if (status === "needsTerms") router.navigate("/accept-terms");
  }, [status, router]);
  return null;
}

/* Shown instead of a blank screen when a page breaks. */
export function ErrorBoundary({error, retry}: ErrorBoundaryProps) {
  useEffect(() => reportError(error), [error]);
  return <PageState message="Something went wrong on this page." onRetry={() => void retry()}/>;
}

export default function RootLayout() {
  return (
    <StripeProvider publishableKey={stripeKey} urlScheme="lia">
      <StripeReturnLinks/>
      <AuthProvider>
        <MarketplaceProvider>
          <CartProvider>
            <FavoritesProvider>
              <StatusBar style="dark"/>
              <Stack
                screenOptions={{
                  /* Every page draws its own top, mostly with TopBar. */
                  headerShown: false,
                  contentStyle: {backgroundColor: colors.surface},
                }}
              >
                <Stack.Screen name="(auth)" options={{presentation: "modal"}}/>
                <Stack.Screen name="stripe-redirect" options={{animation: "none"}}/>
              </Stack>
              <AccountSteps/>
              <PushMessages/>
              <NoInternet/>
            </FavoritesProvider>
          </CartProvider>
        </MarketplaceProvider>
      </AuthProvider>
    </StripeProvider>
  );
}

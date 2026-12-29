import {useLocalSearchParams, useRouter} from "expo-router";
import {useEffect, useState} from "react";
import {ActivityIndicator, ScrollView, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Button} from "@/components/Button";
import {IconCircle} from "@/components/IconCircle";
import {LightStatusBar} from "@/components/LightStatusBar";
import {PushOffer} from "@/components/PushOffer";
import {RoadBackdrop} from "@/components/Road";
import {Text} from "@/components/Text";
import {listenToCheckout} from "@/services/checkout";
import {colors, GUTTER} from "@/theme";

/* Stripe took the payment; this waits for LIA's server to confirm the order. */
export default function OrderConfirmedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {sessionId, orderId, orderNumber} =
    useLocalSearchParams<{sessionId: string; orderId?: string; orderNumber: string}>();
  const [status, setStatus] = useState("");
  const [unwatched, setUnwatched] = useState(false);

  useEffect(() => sessionId
    ? listenToCheckout(sessionId, setStatus, (error) => {
      console.warn("Unable to watch the order", error);
      setUnwatched(true);
    })
    : undefined, [sessionId]);

  const confirmed = status === "confirmed";
  const stopped = status === "expired" || status === "cancelled";
  const [title, text] = confirmed
    ? ["Order placed", "The store has your order. Thank you!"]
    : stopped
      ? ["We couldn't confirm this order", "Contact LIA support with your order number before you order again."]
      : ["Confirming your order", "Your payment was sent. This usually takes a few seconds, and it's safe to leave this page."];

  return (
    <View style={styles.screen}>
      <LightStatusBar/>
      <RoadBackdrop/>
      <ScrollView
        contentContainerStyle={[styles.page, {paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24}]}
      >
        <View style={styles.card}>
          {confirmed ? <IconCircle name="check" color="#ffffff" background={colors.green}/>
            : stopped ? <IconCircle name="info"/>
              : unwatched ? <IconCircle name="clock"/>
                : <ActivityIndicator size="large" color={colors.primary} style={styles.waiting}/>}
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{title}</Text>
          <Text style={styles.text}>{text}</Text>
          {orderNumber ? <Text selectable style={styles.number}>Order {orderNumber}</Text> : null}
          {/* An order can only be opened once it is confirmed. */}
          {confirmed && orderId ? (
            <Button
              title="Follow your order"
              onPress={() => router.replace({pathname: "/orders/[orderId]", params: {orderId}})}
            />
          ) : null}
          {confirmed ? <PushOffer/> : null}
          <Button title="Done" secondary={confirmed} onPress={() => router.dismissTo("/")}/>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.primary},
  page: {flexGrow: 1, justifyContent: "center", paddingHorizontal: GUTTER},
  card: {gap: 12, padding: 22, borderRadius: 28, backgroundColor: colors.surface},
  waiting: {height: 68},
  title: {marginTop: 4, fontSize: 26, lineHeight: 31, fontWeight: "800", letterSpacing: -0.5, color: colors.text, textAlign: "center"},
  text: {fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: "center"},
  number: {
    alignSelf: "center",
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    overflow: "hidden",
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    backgroundColor: colors.fill,
  },
});

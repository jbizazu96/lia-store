import {useEffect, useState} from "react";
import {BackHandler, Platform, StyleSheet, View} from "react-native";
import {FullWindowOverlay} from "react-native-screens";
import {Button} from "@/components/Button";
import {IconCircle} from "@/components/IconCircle";
import {Text} from "@/components/Text";
import {useOnline} from "@/hooks/useOnline";
import {checkOnline} from "@/services/network";
import {colors, type} from "@/theme";

/*
 * Covers the app while the phone has no internet, because prices, stock and
 * orders must be today's. The page underneath stays as it was, and comes back
 * by itself.
 */
export function NoInternet() {
  if (useOnline()) return null;
  /* On the iPhone, sign-in is a sheet above everything else in the app. */
  return Platform.OS === "ios" ? <FullWindowOverlay><Page/></FullWindowOverlay> : <Page/>;
}

function Page() {
  const [checking, setChecking] = useState(false);
  const [still, setStill] = useState(false);

  /* Back would move the hidden page. It leaves the app instead. */
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      BackHandler.exitApp();
      return true;
    });
    return () => back.remove();
  }, []);

  async function tryAgain() {
    setChecking(true);
    setStill(false);
    /* Long enough to see that something happened. */
    const [connected] = await Promise.all([checkOnline(), new Promise((resolve) => setTimeout(resolve, 600))]);
    setChecking(false);
    setStill(!connected);
  }

  return (
    <View accessibilityViewIsModal accessibilityLiveRegion="assertive" style={styles.page}>
      <IconCircle name="wifi-off"/>
      <View style={styles.words}>
        <Text accessibilityRole="header" style={styles.title}>No internet</Text>
        <Text style={styles.text}>
          LIA needs the internet to show today&apos;s prices, stores and your orders. Check your Wi-Fi or mobile data.
        </Text>
      </View>
      <Button title="Try again" loading={checking} onPress={() => void tryAgain()}/>
      <Text accessibilityLiveRegion="polite" style={styles.still}>{still ? "Still no internet." : " "}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    gap: 20,
    paddingHorizontal: 32,
    backgroundColor: colors.surface,
  },
  words: {gap: 8},
  title: {...type.heading, fontSize: 24, lineHeight: 30, textAlign: "center"},
  text: {fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: "center"},
  still: {fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.red, textAlign: "center"},
});

import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
} from "@react-native-firebase/messaging";
import {useRouter} from "expo-router";
import {useEffect, useState} from "react";
import {Pressable, StyleSheet} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {isPushOn, registerPush} from "@/services/push";
import {colors} from "@/theme";
import {linkTarget} from "@/utils/links";

const BANNER_MS = 6_000;

interface Banner {
  title: string;
  body: string;
  link: unknown;
}

/*
 * Opens the right page when a notification is tapped, and shows a banner
 * for one that arrives while LIA is open, when the phone itself stays quiet.
 */
export function PushMessages() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {status, user} = useAuth();
  const uid = status === "ready" ? user?.uid : undefined;
  const [banner, setBanner] = useState<Banner | null>(null);

  /* The phone's push address can change, so save it at each start too. */
  useEffect(() => {
    if (!uid) return;
    const register = () => void isPushOn()
      .then((on) => on ? registerPush() : undefined)
      .catch((error) => console.warn("Unable to register for notifications", error));
    register();
    return onTokenRefresh(getMessaging(), register);
  }, [uid]);

  useEffect(() => {
    const open = (message: {data?: Record<string, unknown>} | null) => {
      const target = linkTarget(message?.data?.deepLink);
      if (target) router.navigate(target);
    };
    /* The tap that started the app, then taps while it was in the background. */
    void getInitialNotification(getMessaging()).then(open);
    return onNotificationOpenedApp(getMessaging(), open);
  }, [router]);

  useEffect(() => onMessage(getMessaging(), ({data, notification}) => {
    const title = notification?.title ?? data?.title;
    const body = notification?.body ?? data?.body;
    if (typeof title !== "string" || !title) return;
    setBanner({title, body: typeof body === "string" ? body : "", link: data?.deepLink});
  }), []);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), BANNER_MS);
    return () => clearTimeout(timer);
  }, [banner]);

  if (!banner) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLiveRegion="polite"
      onPress={() => {
        setBanner(null);
        const target = linkTarget(banner.link);
        if (target) router.navigate(target);
      }}
      style={[styles.banner, {top: insets.top + 8}]}
    >
      <Text style={styles.title} numberOfLines={1}>{banner.title}</Text>
      {banner.body ? <Text style={styles.body} numberOfLines={2}>{banner.body}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    left: 12,
    right: 12,
    gap: 2,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    boxShadow: "0 6px 20px rgba(15, 23, 42, 0.18)",
  },
  title: {fontSize: 16, fontWeight: "700", color: colors.text},
  body: {fontSize: 14, lineHeight: 20, color: colors.muted},
});

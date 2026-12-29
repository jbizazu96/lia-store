import {useEffect, useState} from "react";
import {Alert, AppState, Linking, StyleSheet, View} from "react-native";
import {FooterScreen} from "@/components/FooterScreen";
import {LinkRow} from "@/components/LinkRow";
import {Message} from "@/components/Message";
import {Section} from "@/components/Section";
import {SignInPrompt} from "@/components/SignInPrompt";
import {SwitchRow} from "@/components/SwitchRow";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useLoad} from "@/hooks/useLoad";
import {useSubmit} from "@/hooks/useSubmit";
import {saveNotificationPreferences, type NotificationPreferences} from "@/services/notifications";
import {enablePush, isPushOn, sendTestPush, turnOffPush} from "@/services/push";
import {colors} from "@/theme";

const KINDS: [keyof NotificationPreferences, string, string][] = [
  ["orderUpdates", "Order updates", "Your order's progress, and answers about refunds"],
  ["promotions", "Promotions", "Deals and special offers"],
  ["storeUpdates", "Store updates", "New stores, and news from stores you know"],
  ["productUpdates", "Product updates", "New products from stores you know"],
  ["marketing", "LIA news", "What's new at LIA"],
];

export default function NotificationSettingsScreen() {
  const {status, profile} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Notification settings"/>
      {status === "ready" && profile
        ? <Settings saved={profile.notificationPreferences}/>
        : <SignInPrompt message="Sign in to choose your notifications."/>}
    </View>
  );
}

function Settings({saved}: {saved: NotificationPreferences}) {
  const {reload} = useAuth();
  const {data: on, reload: check} = useLoad("push on this phone", isPushOn);
  const [preferences, setPreferences] = useState(saved);
  const {loading, error, submit} = useSubmit();

  /* The customer may come back from the phone's own settings. */
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => subscription.remove();
  }, [check]);

  const setPhone = (next: boolean) => void submit(() => "", async () => {
    try {
      if (!next) await turnOffPush();
      else if (!await enablePush()) {
        Alert.alert("Notifications are blocked", "Allow notifications for LIA in your phone's settings.", [
          {text: "Not now", style: "cancel"},
          {text: "Open settings", onPress: () => void Linking.openSettings()},
        ]);
      }
    } finally {
      await check();
    }
  });

  const setKind = (kind: keyof NotificationPreferences, next: boolean) => void submit(() => "", async () => {
    setPreferences((current) => ({...current, [kind]: next}));
    try {
      await saveNotificationPreferences({[kind]: next});
    } catch (reason) {
      setPreferences((current) => ({...current, [kind]: !next}));
      throw reason;
    }
    /* So this page is right the next time it opens. */
    void reload();
  });

  return (
    <FooterScreen footer={null}>
      <Message text={error}/>
      <Section icon="settings" title="This phone">
        <SwitchRow
          title="Allow notifications"
          detail="Show LIA's notifications on this phone"
          value={on === true}
          disabled={loading || on === undefined}
          onChange={setPhone}
        />
      </Section>
      <Section icon="bell" title="What we send">
        {KINDS.map(([kind, title, detail]) => (
          <SwitchRow
            key={kind}
            title={title}
            detail={detail}
            value={preferences[kind]}
            disabled={loading}
            onChange={(next) => setKind(kind, next)}
          />
        ))}
      </Section>
      <Text style={styles.text}>Answers to your help requests are always sent.</Text>
      {__DEV__ && on ? (
        <LinkRow
          title="Send a test notification"
          detail="Development builds only"
          onPress={() => void submit(() => "", sendTestPush)}
        />
      ) : null}
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  text: {fontSize: 14, lineHeight: 20, color: colors.muted},
});

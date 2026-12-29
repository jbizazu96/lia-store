import {useRouter} from "expo-router";
import {useState} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import {IconCircle} from "@/components/IconCircle";
import {Message} from "@/components/Message";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {requestAccountDeletion, signInMethod} from "@/services/accountSecurity";
import {colors, type} from "@/theme";

/* What happens, in order. */
const STEPS = [
  ["Your account locks", "Right away. You are signed out and can't order."],
  ["LIA checks your request", "Once it is approved, there are normally 30 days before anything is deleted."],
  ["Your data is deleted", "Your profile, addresses and other account data. LIA may keep some order, security and legal records, as the Privacy Policy explains."],
];

export default function DeleteAccountScreen() {
  const {status} = useAuth();
  /* Kept here because sending the request signs the customer out. */
  const {loading, error, submit} = useSubmit();
  return (
    <View style={styles.screen}>
      <TopBar title="Delete account"/>
      {status === "ready" || loading
        ? <DeleteForm loading={loading} error={error} submit={submit}/>
        : <SignInPrompt message="Sign in to delete your account."/>}
    </View>
  );
}

function DeleteForm({loading, error, submit}: ReturnType<typeof useSubmit>) {
  const router = useRouter();
  const {user} = useAuth();
  /* The answer must not change while the customer is being signed out. */
  const [method] = useState(() => signInMethod(user));
  const [password, setPassword] = useState("");

  const send = () => void submit(() => "", async () => {
    if (!await requestAccountDeletion(password)) return;
    router.dismissTo("/");
    Alert.alert("Request sent", "Your account is locked while LIA reviews your request.");
  });

  const confirm = () => void submit(
    () => method === "password" && !password ? "Enter your password." : "",
    async () => Alert.alert("Delete your account?", "Your account locks right away.", [
      {text: "Keep my account", style: "cancel"},
      {text: "Delete", style: "destructive", onPress: send},
    ]),
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button danger title="Delete my account" loading={loading} onPress={confirm}/>
        </>
      )}
    >
      <View style={styles.head}>
        <IconCircle name="trash" color={colors.red} background={colors.redSoft}/>
        <Text accessibilityRole="header" style={[type.heading, styles.center]}>What happens if you delete it</Text>
      </View>
      {STEPS.map(([title, detail], index) => (
        <View key={title} accessible style={styles.step}>
          <Text style={styles.number}>{index + 1}</Text>
          <View style={styles.words}>
            <Text style={styles.name}>{title}</Text>
            <Text style={styles.detail}>{detail}</Text>
          </View>
        </View>
      ))}
      {method === "password" ? (
        <Field
          label="Your password"
          password
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
        />
      ) : (
        <Text style={styles.text}>
          {method === "google" ? "Google" : "Apple"} will ask you to sign in again, to prove it&apos;s you.
        </Text>
      )}
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  head: {gap: 12, paddingBottom: 4},
  center: {textAlign: "center"},
  step: {flexDirection: "row", gap: 12},
  number: {
    width: 30,
    height: 30,
    borderRadius: 15,
    overflow: "hidden",
    fontSize: 15,
    lineHeight: 30,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
    backgroundColor: colors.fill,
  },
  words: {flex: 1, gap: 2, paddingTop: 4},
  name: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  detail: {fontSize: 15, lineHeight: 21, color: colors.muted},
  text: {fontSize: 15, lineHeight: 22, color: colors.text},
});

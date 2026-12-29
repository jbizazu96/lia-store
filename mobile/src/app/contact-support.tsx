import {useRouter} from "expo-router";
import {useState} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {ChoiceRows} from "@/components/ChoiceRows";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import type {IconName} from "@/components/Icon";
import {Message} from "@/components/Message";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {contactSupport, type SupportTopic} from "@/services/orderHelp";
import {colors, type} from "@/theme";

const TOPICS: [SupportTopic, string][] = [
  ["account", "My account"],
  ["orders", "Orders"],
  ["payments", "Payments"],
  ["delivery", "Delivery"],
  ["technical", "Something isn't working"],
  ["other", "Something else"],
];

const TOPIC_ICONS: Record<SupportTopic, IconName> = {
  account: "user",
  orders: "shopping-bag",
  payments: "credit-card",
  delivery: "bike",
  technical: "settings",
  other: "help",
};

export default function ContactSupportScreen() {
  const {status, profile} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Contact LIA Support"/>
      {status === "ready"
        ? <SupportForm email={profile?.email ?? ""}/>
        : <SignInPrompt message="Sign in so we know who is asking."/>}
    </View>
  );
}

function SupportForm({email}: {email: string}) {
  const router = useRouter();
  const [topic, setTopic] = useState<SupportTopic | null>(null);
  const [message, setMessage] = useState("");
  const {loading, error, submit} = useSubmit();

  const send = () => void submit(
    () => {
      if (!topic) return "Choose what your message is about.";
      return message.trim().length < 10 ? "Tell us a little more, at least 10 characters." : "";
    },
    async () => {
      if (!topic) return;
      await contactSupport(topic, message);
      router.back();
      Alert.alert("Message sent", `LIA Support will answer by email${email ? ` at ${email}` : ""}.`);
    },
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button title="Send message" loading={loading} onPress={send}/>
        </>
      )}
    >
      <View>
        <Text accessibilityRole="header" style={styles.title}>What is it about?</Text>
        <Text style={styles.text}>For a problem with one order, open it in Orders and choose Get help.</Text>
      </View>
      <ChoiceRows options={TOPICS} icons={TOPIC_ICONS} value={topic} onChange={setTopic}/>
      <Field label="Your message" hint={email ? `We answer by email at ${email}.` : undefined} value={message} onChangeText={setMessage} multiline maxLength={2000}/>
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  title: {...type.heading, marginBottom: 3},
  text: {fontSize: 15, lineHeight: 22, color: colors.muted},
});

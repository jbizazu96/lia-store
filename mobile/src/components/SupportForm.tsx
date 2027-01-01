import {useState} from "react";
import {StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {ChoiceRow} from "@/components/ChoiceRow";
import {ChoiceRows} from "@/components/ChoiceRows";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import type {IconName} from "@/components/Icon";
import {Message} from "@/components/Message";
import {Text} from "@/components/Text";
import {useSubmit} from "@/hooks/useSubmit";
import {askSupport, type SupportChannel, type SupportTopic} from "@/services/support";
import {colors, type} from "@/theme";
import {SUPPORT_TOPICS} from "@/utils/support";

const TOPIC_ICONS: Record<SupportTopic, IconName> = {
  account: "user",
  orders: "shopping-bag",
  payments: "credit-card",
  delivery: "bike",
  technical: "settings",
  other: "help",
};

/* A new question: chat or email, what it is about, and the first message. */
export function SupportForm({email, onSent, onCancel}: {
  email: string;
  onSent: (requestId: string) => void;
  /* Left out when there is nothing to go back to. */
  onCancel?: () => void;
}) {
  const [channel, setChannel] = useState<SupportChannel | null>(null);
  const [topic, setTopic] = useState<SupportTopic | null>(null);
  const [message, setMessage] = useState("");
  const {loading, error, submit} = useSubmit();

  const send = () => void submit(
    () => {
      if (!channel) return "Choose chat or email.";
      if (!topic) return "Choose what your message is about.";
      return message.trim().length < 10 ? "Tell us a little more, at least 10 characters." : "";
    },
    async () => {
      if (channel && topic) onSent(await askSupport(channel, topic, message));
    },
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button title={channel === "chat" ? "Start chat" : "Send message"} loading={loading} onPress={send}/>
          {onCancel ? <Button title="Cancel" secondary disabled={loading} onPress={onCancel}/> : null}
        </>
      )}
    >
      <Text accessibilityRole="header" style={type.heading}>How do you want to talk with us?</Text>
      <View accessibilityRole="radiogroup" style={styles.list}>
        <ChoiceRow
          title="Chat"
          detail="Talk with us here in the app. You get no emails."
          icon="message-circle"
          chosen={channel === "chat"}
          onPress={() => setChannel("chat")}
        />
        <ChoiceRow
          title="Email"
          detail={email ? `We answer at ${email}.` : "We answer at your account's email address."}
          icon="mail"
          chosen={channel === "email"}
          line
          onPress={() => setChannel("email")}
        />
      </View>
      <View style={styles.part}>
        <Text accessibilityRole="header" style={styles.title}>What is it about?</Text>
        <Text style={styles.text}>For a problem with one order, open it in Orders and choose Get help.</Text>
      </View>
      <ChoiceRows options={SUPPORT_TOPICS} icons={TOPIC_ICONS} value={topic} onChange={setTopic}/>
      <Field label="Your message" value={message} onChangeText={setMessage} multiline maxLength={2000}/>
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  list: {overflow: "hidden", borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
  part: {marginTop: 6},
  title: {...type.heading, marginBottom: 3},
  text: {fontSize: 15, lineHeight: 22, color: colors.muted},
});

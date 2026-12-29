import {useLocalSearchParams} from "expo-router";
import {useState} from "react";
import {StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {ChoiceRows} from "@/components/ChoiceRows";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import type {IconName} from "@/components/Icon";
import {IconCircle} from "@/components/IconCircle";
import {Message} from "@/components/Message";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useLoad} from "@/hooks/useLoad";
import {useSubmit} from "@/hooks/useSubmit";
import {askForOrderHelp, getOrderHelp, type OrderHelpRequest, type OrderHelpTopic} from "@/services/orderHelp";
import {colors, type} from "@/theme";
import {formatDateTime} from "@/utils/orders";

const TOPICS: [OrderHelpTopic, string][] = [
  ["late_delivery", "Late order"],
  ["missing_items", "Missing items"],
  ["contact_support", "Something else"],
];

const TOPIC_ICONS: Record<OrderHelpTopic, IconName> = {
  late_delivery: "clock",
  missing_items: "shopping-bag",
  contact_support: "help",
};

export default function OrderHelpScreen() {
  const {orderId} = useLocalSearchParams<{orderId: string}>();
  const {status} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Order help" subtitle="LIA Support"/>
      {status === "ready" ? <OrderHelp orderId={orderId}/> : <SignInPrompt message="Sign in to get help."/>}
    </View>
  );
}

function OrderHelp({orderId}: {orderId: string}) {
  const {data, failed, reload} = useLoad(`order help ${orderId}`, () => getOrderHelp(orderId));
  if (failed) return <PageState message="We couldn't load this page." onRetry={() => void reload()}/>;
  if (data === undefined) return <PageState/>;
  return data ? <SentRequest request={data}/> : <HelpForm orderId={orderId} onSent={reload}/>;
}

function HelpForm({orderId, onSent}: {orderId: string; onSent: () => Promise<void>}) {
  const [topic, setTopic] = useState<OrderHelpTopic | null>(null);
  const [message, setMessage] = useState("");
  const {loading, error, submit} = useSubmit();

  const send = () => void submit(
    () => !topic ? "Choose what you need help with." : !message.trim() ? "Tell us what happened." : "",
    async () => {
      if (!topic) return;
      await askForOrderHelp(orderId, topic, message);
      await onSent();
    },
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button title="Send to LIA Support" loading={loading} onPress={send}/>
        </>
      )}
    >
      <View>
        <Text accessibilityRole="header" style={styles.title}>What do you need help with?</Text>
        <Text style={styles.detail}>LIA Support answers here and talks to the store for you.</Text>
      </View>
      <ChoiceRows options={TOPICS} icons={TOPIC_ICONS} value={topic} onChange={setTopic}/>
      <Field label="What happened?" value={message} onChangeText={setMessage} multiline maxLength={2000}/>
    </FooterScreen>
  );
}

/* The question and the answer, as a chat. */
function SentRequest({request}: {request: OrderHelpRequest}) {
  const {adminResponse} = request;
  return (
    <FooterScreen footer={null}>
      <View style={styles.mine}>
        <Text style={styles.topic}>
          {TOPICS.find(([value]) => value === request.reason)?.[1] ?? "Your request"}
        </Text>
        <Text style={styles.text}>{request.message}</Text>
        <Text style={styles.detail}>Sent {formatDateTime(request.createdAt)}</Text>
      </View>
      {adminResponse ? (
        <View style={styles.answer}>
          <Text style={styles.name}>LIA Support</Text>
          <Text style={styles.text}>{adminResponse.message}</Text>
          <Text style={styles.detail}>{formatDateTime(adminResponse.respondedAt)}</Text>
        </View>
      ) : (
        <View style={styles.waiting}>
          <IconCircle name="clock"/>
          <Text style={[styles.detail, styles.center]}>We have your request. Our answer will show here.</Text>
        </View>
      )}
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  title: {...type.heading, marginBottom: 3},
  text: {fontSize: 16, lineHeight: 23, color: colors.text},
  detail: {fontSize: 14, lineHeight: 20, color: colors.muted},
  center: {textAlign: "center"},
  mine: {
    maxWidth: "88%",
    alignSelf: "flex-end",
    gap: 4,
    padding: 16,
    borderRadius: 22,
    borderBottomRightRadius: 6,
    backgroundColor: colors.primarySoft,
  },
  topic: {fontSize: 15, lineHeight: 20, fontWeight: "800", color: colors.primary},
  answer: {
    maxWidth: "88%",
    alignSelf: "flex-start",
    gap: 4,
    padding: 16,
    borderRadius: 22,
    borderBottomLeftRadius: 6,
    backgroundColor: colors.fill,
  },
  name: {fontSize: 15, lineHeight: 20, fontWeight: "800", color: colors.text},
  waiting: {gap: 12, paddingVertical: 24},
});

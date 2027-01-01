import {chatDays, type ChatGroup, type ChatLine} from "@shared/utils/chat";
import {useLocalSearchParams, useRouter} from "expo-router";
import {useState} from "react";
import {FlatList, KeyboardAvoidingView, Pressable, StyleSheet, TextInput, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Button} from "@/components/Button";
import {FloatingBar} from "@/components/FloatingBar";
import {HistoryButton} from "@/components/HistoryButton";
import {Icon} from "@/components/Icon";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSupportChat} from "@/hooks/useSupportChat";
import {colors, FLOATING_SHADOW, FONT, GUTTER} from "@/theme";
import {supportTitle} from "@/utils/support";

export default function SupportChatScreen() {
  const {id} = useLocalSearchParams<{id: string}>();
  const {status, user} = useAuth();
  if (status === "ready" && user) return <Chat key={`${user.uid}-${id}`} id={id} email={user.email ?? ""}/>;
  return (
    <View style={styles.screen}>
      <TopBar title="LIA Support"/>
      <SignInPrompt message="Sign in to see your messages."/>
    </View>
  );
}

type Row = {key: string; day: string} | ChatGroup;

/* Newest first, because the list is upside down: it stays at the newest message. */
const toRows = (lines: ChatLine[]): Row[] =>
  chatDays(lines).flatMap(({key, label, groups}): Row[] => [{key: `day-${key}`, day: label}, ...groups]).reverse();

function Chat({id, email}: {id: string; email: string}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [barHeight, setBarHeight] = useState(0);
  const {conversation, lines, failed, load, write, retry} = useSupportChat(id);

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={-insets.bottom} style={styles.screen}>
      <TopBar
        title="LIA Support"
        subtitle={conversation ? supportTitle(conversation) : undefined}
        right={<HistoryButton/>}
      />
      {!conversation ? (
        failed
          ? <PageState message="We couldn't load this conversation." onRetry={() => void load()}/>
          : <PageState/>
      ) : (
        <View style={styles.page}>
          {failed ? (
            <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.problem}>
              <Text style={styles.problemText}>The newest messages didn&apos;t load. Tap to try again.</Text>
            </Pressable>
          ) : null}
          <FlatList
            inverted
            data={toRows(lines)}
            keyExtractor={({key}) => key}
            renderItem={({item}) => "day" in item
              ? <Text style={styles.day}>{item.day}</Text>
              : <Bubbles group={item} onRetry={retry}/>}
            /* Upside down, so the top is the space under the newest message. */
            contentContainerStyle={{paddingHorizontal: GUTTER, paddingTop: barHeight + 14, paddingBottom: 14}}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          />
          <FloatingBar onHeight={setBarHeight}>
            {conversation.closed ? (
              <>
                <Note text="LIA marked this as done. It stays in your support history."/>
                <Button title="Ask something new" onPress={() => router.navigate({pathname: "/contact-support", params: {ask: "1"}})}/>
              </>
            ) : conversation.channel === "email" ? (
              <Note text={`LIA answers this by email${email ? ` at ${email}` : ""}. Reply to that email to add something.`}/>
            ) : <Composer onSend={write}/>}
          </FloatingBar>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function Note({text}: {text: string}) {
  return <View style={styles.note}><Text style={styles.noteText}>{text}</Text></View>;
}

const time = new Intl.DateTimeFormat("en-US", {hour: "numeric", minute: "2-digit"});

/* Messages one person wrote shortly after each other. */
function Bubbles({group: {side, lines}, onRetry}: {group: ChatGroup; onRetry: (id: string) => void}) {
  const mine = side === "mine";
  const last = lines[lines.length - 1];
  const failed = lines.filter(({state}) => state === "failed");
  return (
    <View style={[styles.group, mine && styles.mine]}>
      {lines.map((line) => (
        <View
          key={line.id}
          accessible
          accessibilityLabel={`${mine ? "You" : "LIA"}: ${line.text}`}
          style={[styles.bubble, mine ? styles.myBubble : styles.theirBubble, line.state && styles.waiting]}
        >
          <Text selectable style={[styles.text, mine && styles.myText]}>{line.text}</Text>
        </View>
      ))}
      {failed.length ? (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => failed.forEach(({id}) => onRetry(id))}>
          <Text style={styles.failed}>Not sent. Tap to try again.</Text>
        </Pressable>
      ) : (
        <Text style={styles.time}>{last.state === "sending" ? "Sending…" : last.at ? time.format(new Date(last.at)) : ""}</Text>
      )}
    </View>
  );
}

function Composer({onSend}: {onSend: (text: string) => void}) {
  const [text, setText] = useState("");
  const message = text.trim();
  const send = () => {
    setText("");
    onSend(message);
  };
  return (
    <View style={styles.composer}>
      <TextInput
        accessibilityLabel="Message to LIA Support"
        placeholder="Write a message"
        placeholderTextColor={colors.muted}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={2000}
        style={styles.input}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send"
        accessibilityState={{disabled: !message}}
        disabled={!message}
        onPress={send}
        style={({pressed}) => [styles.send, !message && styles.sendOff, pressed && styles.pressed]}
      >
        <Icon name="arrow-up" size={22} weight={2.6} color={message ? "#ffffff" : colors.muted}/>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  page: {flex: 1, backgroundColor: colors.fill},
  problem: {paddingHorizontal: GUTTER, paddingVertical: 12, backgroundColor: colors.redSoft},
  problemText: {fontSize: 14, lineHeight: 20, fontWeight: "600", color: colors.red},
  day: {paddingVertical: 12, fontSize: 13, lineHeight: 18, fontWeight: "600", textAlign: "center", color: colors.muted},
  group: {maxWidth: "84%", alignSelf: "flex-start", alignItems: "flex-start", gap: 4, marginBottom: 12},
  mine: {alignSelf: "flex-end", alignItems: "flex-end"},
  bubble: {paddingHorizontal: 15, paddingVertical: 10, borderRadius: 22},
  myBubble: {borderBottomRightRadius: 7, backgroundColor: colors.primary},
  theirBubble: {borderBottomLeftRadius: 7, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
  waiting: {opacity: 0.65},
  text: {fontSize: 16, lineHeight: 22, color: colors.text},
  myText: {color: "#ffffff"},
  time: {paddingHorizontal: 6, fontSize: 12, lineHeight: 16, color: colors.muted},
  failed: {paddingHorizontal: 6, fontSize: 13, lineHeight: 18, fontWeight: "700", color: colors.red},
  note: {padding: 14, borderRadius: 18, backgroundColor: "rgba(255, 255, 255, 0.93)", boxShadow: FLOATING_SHADOW},
  noteText: {fontSize: 15, lineHeight: 21, color: colors.text},
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    padding: 6,
    borderRadius: 28,
    backgroundColor: "rgba(255, 255, 255, 0.93)",
    boxShadow: FLOATING_SHADOW,
  },
  input: {flex: 1, maxHeight: 130, minHeight: 44, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, fontFamily: FONT, fontSize: 16, color: colors.text},
  send: {width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: colors.bright},
  sendOff: {backgroundColor: colors.fill},
  pressed: {opacity: 0.7},
});

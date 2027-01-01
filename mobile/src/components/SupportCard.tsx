import {useRouter} from "expo-router";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import type {SupportConversation} from "@/services/support";
import {colors} from "@/theme";
import {formatDateTime} from "@/utils/orders";
import {supportStanding, supportTitle} from "@/utils/support";

/* One question to LIA in a list. Opens its messages. */
export function SupportCard({conversation}: {conversation: SupportConversation}) {
  const router = useRouter();
  const {id, channel, closed, lastMessage, createdAt} = conversation;
  const answered = !closed && lastMessage.fromLia;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({pathname: "/support-chat/[id]", params: {id}})}
      style={({pressed}) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.circle, closed && styles.doneCircle]}>
        <Icon name={channel === "email" ? "mail" : "message-circle"} size={21} color={closed ? colors.muted : colors.primary}/>
      </View>
      <View style={styles.words}>
        <Text style={styles.title}>{supportTitle(conversation)}</Text>
        <Text style={styles.last} numberOfLines={2}>{lastMessage.fromLia ? "LIA: " : ""}{lastMessage.text}</Text>
        <Text style={styles.time}>
          <Text style={answered && styles.answered}>{supportStanding(conversation)}</Text>
          {`  ·  ${formatDateTime(createdAt)}`}
        </Text>
      </View>
      <Icon name="chevron-right" size={18} color={colors.muted}/>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {opacity: 0.6},
  circle: {width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 21, backgroundColor: colors.primarySoft},
  doneCircle: {backgroundColor: colors.fill},
  words: {flex: 1, gap: 2},
  title: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  last: {fontSize: 15, lineHeight: 21, color: colors.text},
  time: {fontSize: 13, lineHeight: 18, color: colors.muted},
  answered: {fontWeight: "700", color: colors.primary},
});

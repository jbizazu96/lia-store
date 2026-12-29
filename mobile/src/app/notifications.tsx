import {FlashList} from "@shopify/flash-list";
import {useRouter} from "expo-router";
import {useEffect, useState} from "react";
import {Alert, Pressable, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Chip} from "@/components/Chip";
import {Icon} from "@/components/Icon";
import {Message} from "@/components/Message";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {
  changeAllNotifications,
  listenToNotifications,
  markRead,
  type AppNotification,
} from "@/services/notifications";
import {colors, GUTTER, type} from "@/theme";
import {linkTarget} from "@/utils/links";
import {formatDateTime} from "@/utils/orders";

export default function NotificationsScreen() {
  const {status, user} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Notifications"/>
      {status === "ready" && user
        ? <NotificationList key={user.uid} uid={user.uid}/>
        : <SignInPrompt message="Sign in to see your notifications."/>}
    </View>
  );
}

type Row = {heading: string} | AppNotification;

function NotificationList({uid}: {uid: string}) {
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState<AppNotification[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const {loading, error, submit} = useSubmit();

  useEffect(() => listenToNotifications(
    uid,
    (next) => {
      setNotifications(next);
      setFailed(false);
    },
    (reason) => {
      console.warn("Unable to load notifications", reason);
      setFailed(true);
    },
  ), [uid, attempt]);

  if (!notifications) {
    return failed
      ? <PageState message="We couldn't load your notifications." onRetry={() => setAttempt(attempt + 1)}/>
      : <PageState/>;
  }

  const changeAll = (action: "mark-read" | "clear") =>
    void submit(() => "", () => changeAllNotifications(action));
  const clear = () => Alert.alert("Delete all notifications?", "This can't be undone.", [
    {text: "Keep them", style: "cancel"},
    {text: "Delete all", style: "destructive", onPress: () => changeAll("clear")},
  ]);

  const unread = notifications.filter(({read}) => !read);
  const earlier = notifications.filter(({read}) => read);
  const rows: Row[] = [
    ...(unread.length ? [{heading: "New"}, ...unread] : []),
    ...(earlier.length ? [{heading: "Earlier"}, ...earlier] : []),
  ];

  return (
    <FlashList
      data={rows}
      keyExtractor={(row) => "heading" in row ? row.heading : row.id}
      getItemType={(row) => "heading" in row ? "heading" : "notification"}
      renderItem={({item}) => "heading" in item
        ? <Text accessibilityRole="header" style={styles.heading}>{item.heading}</Text>
        : <NotificationCard uid={uid} notification={item}/>}
      contentContainerStyle={{paddingHorizontal: GUTTER, paddingBottom: insets.bottom + 24}}
      ListEmptyComponent={<PageState icon="bell" message="No notifications yet. Order updates will show here."/>}
      ListHeaderComponent={notifications.length ? (
        <View style={[styles.header, loading && styles.busy]}>
          <View style={styles.actions}>
            {unread.length ? <Chip title="Mark all as read" onPress={() => changeAll("mark-read")}/> : null}
            <Chip title="Delete all" onPress={clear}/>
          </View>
          <Message text={error}/>
        </View>
      ) : null}
    />
  );
}

function NotificationCard({uid, notification}: {uid: string; notification: AppNotification}) {
  const router = useRouter();
  const {id, title, body, read, createdAt} = notification;
  const target = linkTarget(notification.link, notification.orderId);

  function open() {
    if (!read) {
      markRead(uid, id).catch((error) => console.warn("Unable to mark as read", error));
    }
    if (target) router.navigate(target);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${read ? "" : "New. "}${title}. ${body}`}
      onPress={open}
      style={({pressed}) => [styles.card, !read && styles.unread, pressed && styles.pressed]}
    >
      <View style={[styles.circle, !read && styles.newCircle]}>
        <Icon name={notification.orderId ? "shopping-bag" : "bell"} size={21} color={read ? colors.muted : colors.primary}/>
      </View>
      <View style={styles.words}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
        <Text style={styles.time}>{formatDateTime(createdAt)}</Text>
      </View>
      {read ? null : <View style={styles.dot}/>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  header: {gap: 10, paddingTop: 4},
  busy: {opacity: 0.5},
  actions: {flexDirection: "row", gap: 8},
  heading: {...type.heading, paddingTop: 18, paddingBottom: 10},
  card: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  unread: {borderColor: colors.primarySoft, backgroundColor: colors.primarySoft},
  pressed: {opacity: 0.6},
  circle: {width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 21, backgroundColor: colors.fill},
  newCircle: {backgroundColor: colors.surface},
  words: {flex: 1, gap: 2},
  title: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  body: {fontSize: 15, lineHeight: 21, color: colors.text},
  time: {fontSize: 13, lineHeight: 18, color: colors.muted},
  /* Not read yet. */
  dot: {width: 10, height: 10, marginTop: 6, borderRadius: 5, backgroundColor: colors.bright},
});

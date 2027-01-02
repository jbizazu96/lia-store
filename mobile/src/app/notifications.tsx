import {FlashList} from "@shopify/flash-list";
import {useRouter} from "expo-router";
import {useEffect, useState} from "react";
import {Alert, Pressable, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Message} from "@/components/Message";
import {NotificationDeals} from "@/components/NotificationDeals";
import {NotificationRow} from "@/components/NotificationRow";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {
  changeAllNotifications,
  deleteNotification,
  listenToNotifications,
  markRead,
  type AppNotification,
} from "@/services/notifications";
import {colors, GUTTER} from "@/theme";
import {linkTarget} from "@/utils/links";

export default function NotificationsScreen() {
  const {status, user} = useAuth();
  return (
    <View style={styles.screen}>
      {status === "ready" && user
        ? <NotificationList key={user.uid} uid={user.uid}/>
        : <><TopBar title="Notifications"/><SignInPrompt message="Sign in to see your notifications."/></>}
    </View>
  );
}

function NotificationList({uid}: {uid: string}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {profile} = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  /* The stores are asked for their deals only once someone gets there. */
  const [atEnd, setAtEnd] = useState(false);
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

  const changeAll = (action: "mark-read" | "clear") =>
    void submit(() => "", () => changeAllNotifications(action));
  const clear = () => Alert.alert("Delete all notifications?", "This can't be undone. Your orders stay.", [
    {text: "Keep them", style: "cancel"},
    {text: "Delete all", style: "destructive", onPress: () => changeAll("clear")},
  ]);
  const open = ({id, read}: AppNotification, target: ReturnType<typeof linkTarget>) => {
    if (!read) markRead(uid, id).catch((reason) => console.warn("Unable to mark as read", reason));
    if (target) router.navigate(target);
  };

  const firstName = profile?.displayName.trim().split(/\s+/)[0];
  const actions = notifications?.length ? (
    <View style={[styles.actions, loading && styles.busy]}>
      {notifications.some(({read}) => !read) ? <Action title="Mark all as read" disabled={loading} onPress={() => changeAll("mark-read")}/> : null}
      <Action title="Delete all" disabled={loading} onPress={clear}/>
    </View>
  ) : null;

  return (
    <>
      <TopBar right={actions}><View/></TopBar>
      {!notifications ? failed
        ? <PageState message="We couldn't load your notifications." onRetry={() => setAttempt(attempt + 1)}/>
        : <PageState/> : (
        <FlashList
          data={notifications}
          keyExtractor={({id}) => id}
          renderItem={({item}) => {
            const target = linkTarget(item.link, item.orderId);
            return (
              <NotificationRow
                notification={item}
                path={typeof target === "string" ? target : ""}
                onOpen={() => open(item, target)}
                onDelete={() => void submit(() => "", () => deleteNotification(uid, item.id))}
              />
            );
          }}
          contentContainerStyle={{paddingBottom: insets.bottom + 24}}
          onEndReached={() => setAtEnd(true)}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={(
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.hello} numberOfLines={1}>{firstName ? `Hello, ${firstName}` : "Hello"}</Text>
              <Message text={error}/>
            </View>
          )}
          ListEmptyComponent={<PageState icon="bell" message="No notifications yet. Order updates will show here."/>}
          ListFooterComponent={(
            <>
              {notifications.length ? <Text style={styles.end}>You&apos;re all caught up</Text> : null}
              {atEnd || !notifications.length ? <NotificationDeals/> : null}
            </>
          )}
        />
      )}
    </>
  );
}

function Action({title, disabled, onPress}: {title: string; disabled: boolean; onPress: () => void}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} hitSlop={{top: 12, bottom: 12, left: 6, right: 6}} onPress={onPress} style={({pressed}) => pressed && styles.pressed}>
      <Text style={styles.action}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  actions: {flexDirection: "row", gap: 20},
  busy: {opacity: 0.5},
  pressed: {opacity: 0.6},
  action: {fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.text},
  header: {gap: 10, paddingHorizontal: GUTTER, paddingBottom: 16, borderBottomWidth: 1, borderColor: colors.border},
  hello: {fontSize: 30, lineHeight: 37, fontWeight: "800", letterSpacing: -0.6, color: colors.text},
  end: {paddingVertical: 32, fontSize: 16, lineHeight: 21, fontWeight: "700", textAlign: "center", color: colors.muted, backgroundColor: colors.fill},
});

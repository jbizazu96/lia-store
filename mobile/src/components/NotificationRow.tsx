import {notificationTime} from "@shared/notification/notificationRow";
import type {Store} from "@shared/types/store";
import {Image} from "expo-image";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {useNotificationStore} from "@/hooks/useNotificationStore";
import type {AppNotification} from "@/services/notifications";
import {colors, GUTTER} from "@/theme";

const LOGO = 56;

/* The store it is about, or LIA for its own news. */
function Logo({store}: {store: Store | null | undefined}) {
  if (!store) {
    return (
      <View style={[styles.logo, store === null && styles.lia]}>
        {store === null ? <Image source={require("../../assets/logo.png")} style={styles.liaLogo} contentFit="contain"/> : null}
      </View>
    );
  }
  const logo = store.logoImageVariants?.small || store.logoUrl;
  return logo
    ? <Image source={logo} style={styles.logo} contentFit="cover"/>
    : <View style={styles.logo}><Text style={styles.letter}>{store.name.trim().charAt(0).toUpperCase()}</Text></View>;
}

/* One notification: who it is from, what it says and when. The bin deletes it. */
export function NotificationRow({notification, path, onOpen, onDelete}: {
  notification: AppNotification;
  /* The page it opens, or "". */
  path: string;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const store = useNotificationStore(path);
  const {title, body, read, createdAt} = notification;
  const time = notificationTime(createdAt);
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${read ? "" : "New. "}${title}. ${body}. ${time}`}
        onPress={onOpen}
        style={({pressed}) => [styles.main, pressed && styles.pressed]}
      >
        <Logo store={store}/>
        <View style={styles.words}>
          <View style={styles.top}>
            {read ? null : <View style={styles.dot}/>}
            <Text style={styles.title}>{title}</Text>
          </View>
          <Text style={styles.body}>{body}</Text>
          <Text style={styles.time}>{time}</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${title}`}
        onPress={onDelete}
        style={({pressed}) => [styles.bin, pressed && styles.binPressed]}
      >
        <Icon name="trash" size={19} color={colors.red}/>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", alignItems: "flex-start", borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
  main: {flex: 1, flexDirection: "row", gap: 14, paddingVertical: 18, paddingLeft: GUTTER},
  pressed: {opacity: 0.6},
  logo: {
    width: LOGO,
    height: LOGO,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: LOGO / 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.fill,
  },
  lia: {backgroundColor: colors.surface},
  liaLogo: {width: 42, height: 42},
  letter: {fontSize: 21, lineHeight: 26, fontWeight: "700", color: colors.muted},
  words: {flex: 1, gap: 2},
  top: {flexDirection: "row", gap: 8},
  /* Not read yet. */
  dot: {width: 10, height: 10, marginTop: 7, borderRadius: 5, backgroundColor: colors.bright},
  title: {flex: 1, fontSize: 17, lineHeight: 23, fontWeight: "700", color: colors.text},
  body: {fontSize: 15, lineHeight: 21, color: colors.text},
  time: {marginTop: 4, fontSize: 14, lineHeight: 19, color: colors.muted},
  bin: {width: 44, height: 44, marginTop: 8, marginRight: 8, alignItems: "center", justifyContent: "center", borderRadius: 22},
  binPressed: {backgroundColor: colors.redSoft},
});

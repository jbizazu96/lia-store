import {useRouter} from "expo-router";
import {RoundButton} from "@/components/RoundButton";
import {useUnreadCount} from "@/hooks/useUnreadCount";
import {colors} from "@/theme";

export function NotificationButton() {
  const router = useRouter();
  const unread = useUnreadCount();
  return (
    <RoundButton
      icon="bell"
      label={unread ? `Notifications, ${unread} new` : "Notifications"}
      count={unread}
      countColor={colors.red}
      onPress={() => router.push("/notifications")}
    />
  );
}

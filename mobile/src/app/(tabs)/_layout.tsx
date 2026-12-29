import {NativeTabs} from "expo-router/native-tabs";
import {TabBarFrame} from "@/components/TabBarFrame";
import {useUnreadCount} from "@/hooks/useUnreadCount";

/* Keeps every tab's page open. The bar itself is in TabBarFrame, so the phone's own is hidden. */
export default function TabsLayout() {
  const unread = useUnreadCount();
  return (
    <TabBarFrame unread={unread}>
      <NativeTabs hidden>
        {["index", "orders", "support", "profile"].map((name) => (
          <NativeTabs.Trigger key={name} name={name} disableAutomaticContentInsets/>
        ))}
      </NativeTabs>
    </TabBarFrame>
  );
}

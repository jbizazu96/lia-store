"use client";

import {NotificationsView} from "@/components/notifications/NotificationsView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useAuth} from "@/context/AuthContext";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {useStoreWording} from "@/hooks/useStoreWording";

export default function StoreNotificationsPage() {
  const {user} = useAuth();
  const {entry} = useStoreWorkspace();
  const wording = useStoreWording();

  /* The store layout sends signed-out visitors to the login page. */
  if (!user) return <PageContentSkeleton />;
  return (
    <NotificationsView
      key={user.uid}
      uid={user.uid}
      title="Notifications"
      emptyText={`New orders and important ${wording.business} updates will show up here.`}
      /* Staff cannot open settings. */
      settingsHref={entry?.access.role === "staff" ? undefined : "/settings?section=notifications"}
    />
  );
}

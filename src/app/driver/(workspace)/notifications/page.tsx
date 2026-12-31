"use client";

import {NotificationsView} from "@/components/notifications/NotificationsView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useAuth} from "@/context/AuthContext";

export default function DriverAlertsPage() {
  const {user} = useAuth();

  /* The driver layout sends signed-out visitors to the login page. */
  if (!user) return <PageContentSkeleton />;
  return <NotificationsView key={user.uid} uid={user.uid} title="Alerts" emptyText="News about your pay, your documents and your account will show up here." />;
}

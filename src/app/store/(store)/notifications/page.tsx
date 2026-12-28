"use client";

import {StoreNotificationsView} from "@/components/store/notifications/StoreNotificationsView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useAuth} from "@/context/AuthContext";

export default function StoreNotificationsPage() {
  const {user} = useAuth();

  /* The store layout sends signed-out visitors to the login page. */
  return user ? <StoreNotificationsView key={user.uid} uid={user.uid} /> : <PageContentSkeleton />;
}

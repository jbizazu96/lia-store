"use client";

import {
  AdminAppShell,
} from "@/components/admin/AdminAppShell";
import {
  AdminGuard,
} from "@/components/admin/AdminGuard";
import {HeadStart} from "@/components/auth/HeadStart";
import {startAdminPage} from "@/services/admin/adminHeadStart";

/*
 * The admin route is protected twice: this client guard verifies the
 * Firebase session, and every administrative callable independently verifies
 * admins/{uid}. The layout alone is never treated as authorization.
 */
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <HeadStart start={startAdminPage}>
      <AdminGuard>
        <AdminAppShell>{children}</AdminAppShell>
      </AdminGuard>
    </HeadStart>
  );
}

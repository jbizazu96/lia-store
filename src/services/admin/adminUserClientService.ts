import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";
import {adminRead} from "@/services/admin/adminRead";
import type {AdminPermissions, ManagedAdminUser} from "@/types/adminAccess";

async function call<T>(name: string, input?: unknown): Promise<T> {
  const result = await httpsCallable<unknown, T>(functions, name)(input);
  return result.data;
}

export const adminUserClientService = {
  list: adminRead<[], {users: ManagedAdminUser[]}>(call, "getAdminUsers"),
  create: (input: {displayName: string; email: string; password: string; permissions: AdminPermissions}) =>
    call<{success: true; uid: string}>("createAdminUser", input),
  update: (input: {uid: string; displayName: string; permissions: AdminPermissions; isActive: boolean}) =>
    call<{success: true}>("updateAdminUser", input),
  delete: (uid: string) => call<{success: true}>("deleteAdminUser", {uid}),
};

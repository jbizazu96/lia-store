import {Suspense} from "react";
import {redirect} from "next/navigation";
import {AdminCustomersView} from "@/components/admin/customers/AdminCustomersView";

export default async function AdminCustomersPage({searchParams}: {searchParams: Promise<{customerId?: string | string[]}>}) {
  /* Emails and notifications link here with a customer's ID. */
  const {customerId} = await searchParams;
  if (typeof customerId === "string" && customerId) redirect(`/admin/customers/${encodeURIComponent(customerId)}`);
  return <Suspense><AdminCustomersView /></Suspense>;
}

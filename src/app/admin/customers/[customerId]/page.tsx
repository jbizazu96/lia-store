import {AdminCustomerDetailView} from "@/components/admin/customers/AdminCustomerDetailView";

export default async function AdminCustomerPage({params, searchParams}: {
  params: Promise<{customerId: string}>;
  searchParams: Promise<{from?: string}>;
}) {
  const [{customerId}, {from}] = await Promise.all([params, searchParams]);
  return <AdminCustomerDetailView key={customerId} customerId={customerId} from={from === "active" || from === "suspended" ? from : null} />;
}

import {AdminPricesView} from "@/components/admin/settings/AdminPricesView";

export default async function DeliveryZonePricesPage({params}: {params: Promise<{zoneId: string}>}) {
  const {zoneId} = await params;
  return <AdminPricesView key={zoneId} zoneId={zoneId} />;
}

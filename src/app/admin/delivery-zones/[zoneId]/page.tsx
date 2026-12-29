import {AdminDeliveryZoneView} from "@/components/admin/zones/AdminDeliveryZoneView";

export default async function AdminDeliveryZonePage({params}: {params: Promise<{zoneId: string}>}) {
  const {zoneId} = await params;
  return <AdminDeliveryZoneView key={zoneId} zoneId={zoneId} />;
}

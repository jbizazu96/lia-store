import {AdminOrderDetailView} from "@/components/admin/orders/AdminOrderDetailView";

export default async function AdminOrderPage({params}: {params: Promise<{orderId: string}>}) {
  const {orderId} = await params;
  return <AdminOrderDetailView key={orderId} orderId={orderId} />;
}

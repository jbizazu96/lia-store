import {Suspense} from "react";
import {AdminOrdersView} from "@/components/admin/orders/AdminOrdersView";

export default function AdminOrdersPage() {
  return <Suspense><AdminOrdersView /></Suspense>;
}

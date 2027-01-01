import {Suspense} from "react";
import {AdminRequestsView} from "@/components/admin/requests/AdminRequestsView";

export default function AdminRequestsPage() {
  return <Suspense><AdminRequestsView /></Suspense>;
}

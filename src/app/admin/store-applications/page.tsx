import {Suspense} from "react";
import {ApplicationsView} from "@/components/admin/review/ApplicationsView";

export default function AdminStoreApplicationsPage() {
  return <Suspense><ApplicationsView type="store" /></Suspense>;
}

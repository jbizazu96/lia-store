import {Suspense} from "react";
import {ApplicationsView} from "@/components/admin/review/ApplicationsView";

export default function AdminDriverApplicationsPage() {
  return <Suspense><ApplicationsView type="driver" /></Suspense>;
}

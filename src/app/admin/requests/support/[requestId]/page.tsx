import {Suspense} from "react";
import {SupportRequestView} from "@/components/admin/support/SupportRequestView";

export default async function AdminRequestPage({params}: {params: Promise<{requestId: string}>}) {
  const {requestId} = await params;
  return <Suspense><SupportRequestView key={requestId} requestId={requestId} /></Suspense>;
}

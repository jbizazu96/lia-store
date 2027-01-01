import {Suspense} from "react";
import {RefundRequestView} from "@/components/admin/claims/RefundRequestView";

export default async function AdminRequestPage({params}: {params: Promise<{requestId: string}>}) {
  const {requestId} = await params;
  return <Suspense><RefundRequestView key={requestId} claimId={requestId} /></Suspense>;
}

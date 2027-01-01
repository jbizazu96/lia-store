import {Suspense} from "react";
import {DeletionRequestView} from "@/components/admin/deletions/DeletionRequestView";

export default async function AdminRequestPage({params}: {params: Promise<{requestId: string}>}) {
  const {requestId} = await params;
  return <Suspense><DeletionRequestView key={requestId} requestId={requestId} /></Suspense>;
}

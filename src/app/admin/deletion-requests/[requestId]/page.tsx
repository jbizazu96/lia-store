import {AdminDeletionDetailView} from "@/components/admin/deletions/AdminDeletionDetailView";
import {deletionStatusFrom} from "@/utils/accountDeletions";

export default async function AdminDeletionRequestPage({params, searchParams}: {
  params: Promise<{requestId: string}>;
  searchParams: Promise<{from?: string}>;
}) {
  const [{requestId}, {from}] = await Promise.all([params, searchParams]);
  return <AdminDeletionDetailView key={requestId} requestId={requestId} from={deletionStatusFrom(from)} />;
}

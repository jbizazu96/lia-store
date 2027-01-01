import {redirect} from "next/navigation";

export default async function OldDeletionRequestPage({params}: {params: Promise<{requestId: string}>}) {
  redirect(`/requests/deletion/${encodeURIComponent((await params).requestId)}`);
}

import {AdminStoreReviewView} from "@/components/admin/stores/AdminStoreReviewView";
import {reviewStatusFrom} from "@/config/applicationStatus";
import {isStoreKind} from "@/config/storeKinds";

export default async function AdminStoreApplicationPage({params, searchParams}: {
  params: Promise<{storeId: string}>;
  searchParams: Promise<{from?: string; kind?: string}>;
}) {
  const [{storeId}, {from, kind}] = await Promise.all([params, searchParams]);
  return <AdminStoreReviewView key={storeId} storeId={storeId} from={reviewStatusFrom(from)} kind={isStoreKind(kind) ? kind : null} />;
}

import {AdminDriverReviewView} from "@/components/admin/drivers/AdminDriverReviewView";
import {reviewStatusFrom} from "@/config/applicationStatus";

export default async function AdminDriverApplicationPage({params, searchParams}: {
  params: Promise<{driverId: string}>;
  searchParams: Promise<{from?: string}>;
}) {
  const [{driverId}, {from}] = await Promise.all([params, searchParams]);
  return <AdminDriverReviewView key={driverId} driverId={driverId} from={reviewStatusFrom(from)} />;
}

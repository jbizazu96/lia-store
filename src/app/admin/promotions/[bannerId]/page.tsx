import {AdminBannerView} from "@/components/admin/promotions/AdminBannerView";

export default async function AdminPromotionPage({params}: {params: Promise<{bannerId: string}>}) {
  const {bannerId} = await params;
  return <AdminBannerView key={bannerId} bannerId={bannerId} />;
}

import {AdminCategoryView} from "@/components/admin/catalog/AdminCategoryView";

export default async function AdminCategoryPage({params, searchParams}: {
  params: Promise<{categoryId: string}>;
  searchParams: Promise<{picture?: string}>;
}) {
  const [{categoryId}, {picture}] = await Promise.all([params, searchParams]);
  return <AdminCategoryView key={categoryId} categoryId={decodeURIComponent(categoryId)} pictureFailed={picture === "failed"} />;
}

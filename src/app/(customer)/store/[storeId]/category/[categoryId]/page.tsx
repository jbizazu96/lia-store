import {redirect} from "next/navigation";

/* A store shows its categories on its own page now. Old links still work. */
export default async function StoreCategoryPage({params}: {params: Promise<{storeId: string; categoryId: string}>}) {
  const {storeId, categoryId} = await params;
  redirect(`/store/${encodeURIComponent(storeId)}?category=${encodeURIComponent(decodeURIComponent(categoryId))}`);
}

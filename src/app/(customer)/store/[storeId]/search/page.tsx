import {redirect} from "next/navigation";

/* A store's search is on its page now. Old links still work. */
export default async function StoreSearchPage({params}: {params: Promise<{storeId: string}>}) {
  const {storeId} = await params;
  redirect(`/store/${encodeURIComponent(storeId)}`);
}

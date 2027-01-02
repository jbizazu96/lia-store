import {redirect} from "next/navigation";

/* The store's hours and address are a pop-up on its page now. Old links still work. */
export default async function StoreInfoPage({params}: {params: Promise<{storeId: string}>}) {
  const {storeId} = await params;
  redirect(`/store/${encodeURIComponent(storeId)}?info=1`);
}

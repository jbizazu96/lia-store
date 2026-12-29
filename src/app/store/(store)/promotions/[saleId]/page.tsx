import {Suspense} from "react";
import {StoreSaleView} from "@/components/store/promotions/StoreSaleView";

export default async function StoreSalePage({params}: {params: Promise<{saleId: string}>}) {
  const {saleId} = await params;
  return <Suspense><StoreSaleView key={saleId} saleId={saleId} /></Suspense>;
}

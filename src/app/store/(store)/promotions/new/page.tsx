import {Suspense} from "react";
import {StoreSaleView} from "@/components/store/promotions/StoreSaleView";

export default function NewStoreSalePage() {
  return <Suspense><StoreSaleView saleId={null} /></Suspense>;
}

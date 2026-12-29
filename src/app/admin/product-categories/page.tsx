import {Suspense} from "react";
import {AdminCatalogView} from "@/components/admin/catalog/AdminCatalogView";

export default function AdminCatalogPage() {
  return <Suspense><AdminCatalogView /></Suspense>;
}

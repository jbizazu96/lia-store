import {AdminReadyCategoriesView} from "@/components/admin/catalog/AdminReadyCategoriesView";

/* Category codes never contain "_", so this address cannot clash with a category. */
export default function AdminReadyCategoriesPage() {
  return <AdminReadyCategoriesView />;
}

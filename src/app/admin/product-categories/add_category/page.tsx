import {AdminCategoryView} from "@/components/admin/catalog/AdminCategoryView";

/* Category codes never contain "_", so this address cannot clash with a category. */
export default function AdminNewCategoryPage() {
  return <AdminCategoryView categoryId={null} />;
}

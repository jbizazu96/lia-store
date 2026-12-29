import {Suspense} from "react";
import {AdminFinanceView} from "@/components/admin/finance/AdminFinanceView";

export default function AdminFinancePage() {
  return <Suspense><AdminFinanceView /></Suspense>;
}

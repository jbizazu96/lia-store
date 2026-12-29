import {AdminNewLegalDocumentView} from "@/components/admin/legal/AdminNewLegalDocumentView";

export default async function AdminNewLegalDocumentPage({searchParams}: {searchParams: Promise<{from?: string | string[]}>}) {
  const {from} = await searchParams;
  const fromId = typeof from === "string" && from ? from : null;
  return <AdminNewLegalDocumentView key={fromId} fromId={fromId} />;
}

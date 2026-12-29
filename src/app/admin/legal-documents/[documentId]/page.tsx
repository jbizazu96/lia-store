import {AdminLegalDocumentView} from "@/components/admin/legal/AdminLegalDocumentView";

export default async function AdminLegalDocumentPage({params}: {params: Promise<{documentId: string}>}) {
  const {documentId} = await params;
  return <AdminLegalDocumentView key={documentId} documentId={documentId} />;
}

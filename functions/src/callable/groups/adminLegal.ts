import {groupCallables} from "../groupCallables";
import {
  archiveAdminLegalDocument,
  createAdminLegalDocumentDraft,
  deleteAdminLegalDocumentDraft,
  getAdminLegalDocuments,
  publishAdminLegalDocument,
  updateAdminLegalDocumentDraft,
} from "../legalDocuments";

export const adminLegal = groupCallables({
  archiveAdminLegalDocument,
  createAdminLegalDocumentDraft,
  deleteAdminLegalDocumentDraft,
  getAdminLegalDocuments,
  publishAdminLegalDocument,
  updateAdminLegalDocumentDraft,
});

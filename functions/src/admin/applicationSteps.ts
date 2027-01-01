/** Who has to do what before a store or driver can start. */
export type ApplicationStep =
  | "unsent" | "documents" | "agreement" | "bank"
  /* LIA's turn. */
  | "check" | "approve" | "show"
  | "done";

interface ReviewedDocument {
  required: boolean;
  uploaded: boolean;
  reviewStatus: "pending" | "approved" | "rejected" | "expired";
}

interface Application {
  /** The whole application was sent. */
  sent: boolean;
  isApproved: boolean;
  documents: ReviewedDocument[];
  /** The store's owner accepted the merchant agreement. Always true for a driver. */
  agreed: boolean;
  bankReady: boolean;
  /** What approving needs, from the settings. */
  approvalNeeds: {documents: boolean; bank: boolean};
  /** Only a store: whether customers see it, and if its documents must be approved for that. */
  marketplace?: {isActive: boolean; needsDocuments: boolean};
}

/** The same rules as the callables that approve and show a store, so a button never leads to a refusal. */
export function applicationStep({sent, isApproved, documents, agreed, bankReady, approvalNeeds, marketplace}: Application) {
  const required = documents.filter((document) => document.required);
  const documentsReady = required.every(({uploaded, reviewStatus}) => uploaded && reviewStatus === "approved");
  const toCheck = required.filter(({uploaded, reviewStatus}) => uploaded && reviewStatus === "pending").length;
  const canApprove = sent && !isApproved && agreed && (documentsReady || !approvalNeeds.documents) && (bankReady || !approvalNeeds.bank);
  const canShow = Boolean(marketplace) && isApproved && !marketplace?.isActive && agreed && bankReady && (documentsReady || !marketplace?.needsDocuments);

  const step = (): ApplicationStep => {
    if (!sent && !isApproved) return "unsent";
    if (toCheck > 0) return "check";
    /* Even when the settings let LIA approve first, the next step is theirs. */
    if (!documentsReady) return "documents";
    if (canApprove) return "approve";
    if (!agreed) return "agreement";
    if (!isApproved || (marketplace && !marketplace.isActive && !canShow)) return "bank";
    return canShow ? "show" : "done";
  };
  return {step: step(), toCheck, canApprove, canShow, documentsReady, bankReady};
}

const TURN: Partial<Record<ApplicationStep, number>> = {check: 0, approve: 0, unsent: 2};

/** LIA's turn first, then those who still have something to do, then the ones never sent. The longest wait leads. */
export function byTurn(left: {step: ApplicationStep; submittedAt: string | null}, right: typeof left): number {
  const turn = (TURN[left.step] ?? 1) - (TURN[right.step] ?? 1);
  return turn || (left.submittedAt ?? "9").localeCompare(right.submittedAt ?? "9");
}

"use client";

import {AccountPage, DriverSummaryContent} from "@/components/driver/account/DriverAccountPage";
import {DocumentsView} from "@/components/driver/documents/DocumentsView";

export default function DriverDocumentsPage() {
  return (
    <AccountPage title="Documents" text="LIA checks each one, and every new photo you send.">
      <DriverSummaryContent>{({summary, load}) => <DocumentsView documents={summary.documents} onSent={() => void load(true)} />}</DriverSummaryContent>
    </AccountPage>
  );
}

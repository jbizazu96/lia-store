"use client";

import {useState, type FormEvent} from "react";
import {LoaderCircle, Send} from "lucide-react";
import {FormCard, FormField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {accountSupportClientService, type AccountSupportReason} from "@/services/support/accountSupportClientService";

const REASONS: Array<{value: AccountSupportReason; label: string}> = [
  {value: "account", label: "Account"},
  {value: "orders", label: "Orders"},
  {value: "payments", label: "Payments or payouts"},
  {value: "delivery", label: "Delivery"},
  {value: "technical", label: "Technical problem"},
  {value: "other", label: "Other"},
];

export function AccountSupportForm({accountLabel}: {accountLabel: "store" | "driver"}) {
  const [reason, setReason] = useState<AccountSupportReason>("account");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{tone: "success" | "error"; text: string} | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (message.trim().length < 10) {
      setNotice({tone: "error", text: "Please describe the issue using at least 10 characters."});
      return;
    }
    try {
      setBusy(true);
      setNotice(null);
      await accountSupportClientService.create({reason, message: message.trim()});
      setMessage("");
      setReason("account");
      setNotice({tone: "success", text: "Your request was sent to LIA Support. An administrator will review it."});
    } catch (error) {
      setNotice({tone: "error", text: error instanceof Error ? error.message : "Unable to send the support request."});
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormCard title="Contact LIA Support" description={`Your message is sent from your ${accountLabel} account, so we know who is asking.`}>
      <form onSubmit={submit} className="space-y-5">
        <FormField id="support-reason" label="What is it about?">
          {(control) => (
            <select {...control} value={reason} onChange={(event) => setReason(event.target.value as AccountSupportReason)} className={inputClass}>
              {REASONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          )}
        </FormField>
        <FormField id="support-message" label="Message" hint={`${message.length} of 2,000 characters`}>
          {(control) => <textarea {...control} rows={6} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Explain what happened and what help you need." className={`${inputClass} h-auto py-3 sm:h-auto`} />}
        </FormField>
        {notice && <p role={notice.tone === "error" ? "alert" : "status"} className={`rounded-xl border p-4 text-sm font-medium ${notice.tone === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}>{notice.text}</p>}
        <button type="submit" disabled={busy} className={`inline-flex h-11 items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
          {busy ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Send aria-hidden="true" className="h-4 w-4" />} {busy ? "Sending…" : "Send message"}
        </button>
      </form>
    </FormCard>
  );
}

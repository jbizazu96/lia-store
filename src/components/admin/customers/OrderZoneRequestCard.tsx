"use client";

import {useState} from "react";
import {LoaderCircle} from "lucide-react";
import {Fact} from "@/components/admin/review/ReviewParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCustomerDetail} from "@/types/adminWorkspace";
import type {DeliveryZone} from "@/types/deliveryZone";
import {sentenceLabel} from "@/utils/adminOrders";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const STATUS: Record<string, {label: string; color: string}> = {
  pending_review: {label: "To review", color: "bg-orange-100 text-orange-800"},
  approved: {label: "Approved", color: "bg-green-100 text-green-800"},
  rejected: {label: "Declined", color: "bg-red-100 text-red-800"},
};

interface OrderZoneRequestCardProps {
  request: AdminCustomerDetail["orderZoneRequests"][number];
  zones: DeliveryZone[];
  writable: boolean;
  onDecided: () => Promise<void>;
}

/** A customer asking to order from a store outside their area. */
export function OrderZoneRequestCard({request, zones, writable, onDecided}: OrderZoneRequestCardProps) {
  const {showSuccess} = useSuccessToast();
  const [zoneId, setZoneId] = useState(request.storeHomeZoneId ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState<"" | "approved" | "rejected">("");
  const [error, setError] = useState("");
  const status = STATUS[request.status] ?? {label: sentenceLabel(request.status), color: "bg-slate-100 text-slate-700"};
  /* The store's zone may have been switched off since the request. */
  const chosenZone = zones.some((zone) => zone.id === zoneId) ? zoneId : "";

  const decide = async (decision: "approved" | "rejected") => {
    if (!message.trim()) {
      setError("Write a message to the customer first.");
      return;
    }
    if (decision === "approved" && !chosenZone) {
      setError("Choose the zone they can order from.");
      return;
    }
    setSaving(decision);
    setError("");
    try {
      await adminWorkspaceClientService.decideOrderZoneRequest({requestId: request.id, decision, message: message.trim(), ...(decision === "approved" ? {zoneId: chosenZone} : {})});
      showSuccess(decision === "approved" ? "Request approved." : "Request declined.");
      await onDecided();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your answer could not be saved. Please try again.");
    } finally {
      setSaving("");
    }
  };

  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 break-words text-sm font-semibold text-slate-900">{request.storeName || request.requestedStoreCity}</p>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${status.color}`}>{status.label}</span>
      </div>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        <Fact label="Store city">{request.requestedStoreCity}</Fact>
        <Fact label="Asked on">{request.createdAt && formatOrderDateOnly(new Date(request.createdAt))}</Fact>
        <div className="sm:col-span-2"><Fact label="Deliver to">{request.customerAddress}</Fact></div>
        {request.decisionMessage && <div className="sm:col-span-2"><Fact label="LIA’s answer">{request.decisionMessage}</Fact></div>}
      </dl>
      {writable && request.status === "pending_review" && (
        <div className="mt-4 space-y-4 rounded-xl bg-slate-50 p-4">
          <label className="block text-sm font-medium text-slate-700">
            Let them order from
            <select value={chosenZone} disabled={saving !== ""} onChange={(event) => { setZoneId(event.target.value); setError(""); }} className={`${inputClass} mt-1.5`}>
              <option value="">Choose a zone</option>
              {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name} ({zone.primaryStateCode})</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Message to the customer
            <textarea rows={3} maxLength={1000} value={message} disabled={saving !== ""} onChange={(event) => { setMessage(event.target.value); setError(""); }} className={`${inputClass} mt-1.5 !h-auto py-3 font-normal`} />
            <span className="mt-1 block text-xs font-normal text-slate-500">They get this as a notification either way.</span>
          </label>
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={saving !== "" || zones.length === 0} onClick={() => void decide("approved")} className={`inline-flex h-11 items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
              {saving === "approved" && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Approve
            </button>
            <button type="button" disabled={saving !== ""} onClick={() => void decide("rejected")} className={`inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-red-700 transition-colors hover:border-red-200 hover:bg-red-50 disabled:opacity-60 ${focusRing}`}>
              {saving === "rejected" && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Decline
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

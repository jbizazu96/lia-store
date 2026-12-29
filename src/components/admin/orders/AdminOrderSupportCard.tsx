"use client";

/* The customer's help request for one order, and LIA's reply to it. */

import {useCallback, useEffect, useState} from "react";
import {CheckCircle, Headphones, LoaderCircle} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {orderSupportClientService, type AdminOrderSupportRequest} from "@/services/order/orderSupportClientService";
import {sentenceLabel} from "@/utils/adminOrders";
import {formatOrderDate} from "@/utils/orderDisplay";

type ReplyStatus = "in_review" | "responded" | "resolved";

const dateLabel = (value: string | null) => value ? formatOrderDate(new Date(value)) : "";

export function AdminOrderSupportCard({orderId}: {orderId: string}) {
  const {canWrite} = useAdminAccess();
  const [request, setRequest] = useState<AdminOrderSupportRequest | null>(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<ReplyStatus>("responded");
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(() => orderSupportClientService.getAdmin(orderId)
    .then((result) => {
      setRequest(result.request);
      setLoadFailed(false);
    })
    .catch((reason: unknown) => {
      console.error("Failed to load order support:", reason);
      setLoadFailed(true);
    }), [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    if (!request) return;
    if (!message.trim()) {
      setError("Write a reply before sending it.");
      return;
    }
    setSaving(true);
    setSent(false);
    setError("");
    try {
      await orderSupportClientService.respondAdmin({requestId: request.id, message: message.trim(), status});
      setMessage("");
      setSent(true);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The reply could not be sent.");
    } finally {
      setSaving(false);
    }
  };

  if (!request) {
    return loadFailed ? (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 print:hidden">
        <p className="text-sm font-medium text-red-800">We couldn’t check if the customer asked for help with this order.</p>
        <button data-admin-read-action type="button" onClick={() => void load()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 ${focusRing}`}>Try again</button>
      </div>
    ) : null;
  }

  const resolved = request.status === "resolved";

  return (
    <section className={`rounded-2xl border bg-white p-5 sm:p-6 print:hidden ${resolved ? "border-slate-200/80" : "border-orange-300"}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Headphones aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">{request.customerName} asked for help</h2>
          <p className="mt-0.5 text-sm text-slate-500">{sentenceLabel(request.reason)}{request.createdAt && ` · ${dateLabel(request.createdAt)}`}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${resolved ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800"}`}>{sentenceLabel(request.status)}</span>
      </div>

      <p className="mt-4 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-800">{request.message}</p>
      {request.adminResponse && (
        <div className="mt-3 rounded-xl bg-orange-50 p-4 sm:ml-8">
          <p className="text-xs font-medium text-orange-900">LIA replied{request.adminResponse.respondedAt && ` · ${dateLabel(request.adminResponse.respondedAt)}`}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{request.adminResponse.message}</p>
        </div>
      )}

      {canWrite("orders") && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="mt-5 space-y-4 border-t border-slate-100 pt-5"
        >
          <label className="block text-sm font-medium text-slate-800">
            Reply to the customer
            <textarea value={message} maxLength={2000} rows={3} onChange={(event) => setMessage(event.target.value)} placeholder="Explain the next step or how it was solved" className={`${inputClass} mt-1.5 !h-auto py-3`} />
            <span className="mt-1.5 block text-xs font-normal text-slate-500">The store doesn’t see this. Contact the store yourself if you need its help.</span>
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block text-sm font-medium text-slate-800 sm:w-52">
              Mark request as
              <select value={status} onChange={(event) => setStatus(event.target.value as ReplyStatus)} className={`${inputClass} mt-1.5`}>
                <option value="in_review">In review</option>
                <option value="responded">Responded</option>
                <option value="resolved">Resolved</option>
              </select>
            </label>
            <button type="submit" disabled={saving} className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 ${focusRing}`}>
              {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Send reply
            </button>
          </div>
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          {sent && <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-4 w-4" /> Reply sent</p>}
        </form>
      )}
    </section>
  );
}

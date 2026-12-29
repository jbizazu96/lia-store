"use client";

import {useState, type FormEvent} from "react";
import Link from "next/link";
import {LoaderCircle} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";
import {useConfirmation} from "@/context/ConfirmationContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminRefundClaimDetail} from "@/types/adminWorkspace";
import {adminOrderStatus, formatCents} from "@/utils/adminOrders";
import {partialRefund, REFUND_PARTS, type RefundPart} from "@/utils/refundClaims";

type Decision = Parameters<typeof adminWorkspaceClientService.decideRefundClaim>[0];

interface ClaimDecisionFormProps {
  claim: AdminRefundClaimDetail;
  busy: string;
  error: string;
  onDecide: (decision: Decision) => void;
}

export function ClaimDecisionForm({claim, busy, error, onDecide}: ClaimDecisionFormProps) {
  const {confirm} = useConfirmation();
  const {pricing, currency, status} = claim.order;
  const [scope, setScope] = useState<Decision["scope"]>("full");
  const [typed, setTyped] = useState<Partial<Record<RefundPart, string>>>({});
  const [message, setMessage] = useState("");
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState("");
  const part = partialRefund(typed, pricing);
  const amount = scope === "full" ? pricing.totalAmount : part.total;
  const invalid = scope === "partial" && Object.keys(part.errors).length > 0;
  /* The server only refunds claims on completed orders. */
  const refundable = status === "completed";
  const note = message.trim();

  const approve = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    setProblem("");
    if (invalid) return;
    if (amount === 0) {
      setProblem("Enter how much to give back.");
      return;
    }
    const confirmed = await confirm({
      title: `Refund ${formatCents(amount, currency)}?`,
      message: `${claim.customer.name} gets it back on the card they paid with. LIA takes back the store’s and driver’s part of it. You can’t undo this.`,
      confirmLabel: "Approve refund",
    });
    if (!confirmed) return;
    const everything = scope === "full" || part.everything;
    onDecide({claimId: claim.id, decision: "approved", scope: everything ? "full" : "partial", ...(everything ? {} : {amounts: part.amounts}), ...(note ? {note} : {})});
  };

  const reject = async () => {
    setProblem("");
    if (!note) {
      setProblem("Tell the customer why before you reject the claim.");
      return;
    }
    const confirmed = await confirm({
      title: "Reject this claim?",
      message: `${claim.customer.name} gets your message by email and can’t send another claim for this order.`,
      confirmLabel: "Reject claim",
      destructive: true,
    });
    if (confirmed) onDecide({claimId: claim.id, decision: "rejected", scope: "full", note});
  };

  return (
    <form noValidate onSubmit={(event) => void approve(event)} className="space-y-5 border-t border-slate-100 p-4 sm:p-5">
      {refundable ? (
        <fieldset disabled={Boolean(busy)}>
          <legend className="text-base font-semibold text-slate-900">How much to give back</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {([["full", "Everything", formatCents(pricing.totalAmount, currency)], ["partial", "Only part", "You choose the amounts"]] as const).map(([value, label, detail]) => (
              <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 has-[:focus-visible]:ring-offset-2 ${scope === value ? "border-orange-500 bg-orange-50" : "border-slate-200 hover:bg-slate-50"}`}>
                <input type="radio" name="refund-scope" value={value} checked={scope === value} onChange={() => { setScope(value); setProblem(""); }} className="mt-0.5 h-4 w-4 shrink-0 accent-orange-600 outline-none" />
                <span className="min-w-0"><span className="block text-sm font-semibold text-slate-900">{label}</span><span className="block text-sm text-slate-600">{detail}</span></span>
              </label>
            ))}
          </div>
          {scope === "partial" && (
            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {REFUND_PARTS.filter(({key}) => pricing[key] > 0).map(({key, label}) => {
                  const partError = tried || (typed[key] ?? "") ? part.errors[key] : undefined;
                  return (
                    <label key={key} className="block text-sm font-medium text-slate-700">
                      {label} <span className="font-normal text-slate-500">of {formatCents(pricing[key], currency)}</span>
                      <span className="relative mt-1.5 block">
                        <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">$</span>
                        <input inputMode="decimal" autoComplete="off" placeholder="0.00" value={typed[key] ?? ""} onChange={(event) => { setTyped((current) => ({...current, [key]: event.target.value})); setProblem(""); }} aria-invalid={partError ? true : undefined} aria-describedby={partError ? `${key}-error` : undefined} className={`${inputClass} !pl-8 tabular-nums`} />
                      </span>
                      {partError && <span id={`${key}-error`} className="mt-1 block text-sm font-medium text-red-700">{partError}</span>}
                    </label>
                  );
                })}
              </div>
              <p aria-live="polite" className="mt-4 flex items-center justify-between gap-4 border-t border-slate-200 pt-3 text-sm font-semibold text-slate-900">Total to give back <span className="text-lg tabular-nums">{invalid ? "—" : formatCents(part.total, currency)}</span></p>
            </div>
          )}
        </fieldset>
      ) : (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
          This claim can’t be approved here, because the order is “{ORDER_STATUS_CONFIG[adminOrderStatus(status)].label}” and only completed orders can be refunded. <Link href={`/admin/orders/${claim.order.id}`} className={`rounded font-semibold underline ${focusRing}`}>Open the order</Link>
        </p>
      )}

      <label className="block text-sm font-medium text-slate-700">
        Message to the customer
        <textarea rows={3} maxLength={2000} disabled={Boolean(busy)} value={message} onChange={(event) => { setMessage(event.target.value); setProblem(""); }} aria-describedby="claim-message-hint" className={`${inputClass} mt-1.5 !h-auto py-3 font-normal`} />
        <span id="claim-message-hint" className="mt-1 block text-xs font-normal text-slate-500">The customer sees this with the decision. {refundable ? "Optional when you approve, needed when you reject." : "Needed when you reject."}</span>
      </label>

      {(problem || error) && <p role="alert" className="text-sm font-medium text-red-700">{problem || error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        {refundable && (
          <button type="submit" disabled={Boolean(busy)} className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 ${focusRing}`}>
            {busy === "approved" && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {amount > 0 && !invalid ? `Refund ${formatCents(amount, currency)}` : "Approve refund"}
          </button>
        )}
        <button type="button" disabled={Boolean(busy)} onClick={() => void reject()} className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-red-700 transition-colors hover:border-red-200 hover:bg-red-50 disabled:opacity-60 sm:h-11 ${focusRing}`}>
          {busy === "rejected" && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Reject claim
        </button>
      </div>
    </form>
  );
}

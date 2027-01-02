"use client";

import {useEffect, useId, useState, type FormEvent} from "react";
import {Camera} from "lucide-react";
import {linkButton, textField} from "@/components/checkout/CheckoutBox";
import {Choices, Problem} from "@/components/customer/orders/HelpDialog";
import {OrderSteps} from "@/components/customer/orders/OrderSteps";
import {Dialog, mainButton} from "@/components/customer/ui/Dialog";
import {refundClaimClientService} from "@/services/refund/refundClaimClientService";
import type {Order} from "@/types/order";
import {refundHeadline, refundNeedsPhoto, refundReasons, refundSteps, type RefundClaim, type RefundReason} from "../../../../shared/order/customerOrder";

/** One photo, from the camera or the files. Phones ask which. */
function PhotoField({photo, onChange}: {photo: File | null; onChange: (photo: File) => void}) {
  const [picture, setPicture] = useState("");
  useEffect(() => () => URL.revokeObjectURL(picture), [picture]);
  return (
    <div className="mt-5">
      <p className="text-sm font-semibold">Photo of the problem</p>
      <label className="mt-2 flex min-h-20 cursor-pointer items-center gap-4 rounded-xl border border-dashed border-slate-400 p-3 transition focus-within:ring-2 focus-within:ring-orange-600 hover:bg-stone-50">
        {/* eslint-disable-next-line @next/next/no-img-element -- a file on this device, and not every browser can show every kind */}
        {picture ? <img src={picture} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" onError={() => setPicture("")} /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-stone-100"><Camera className="h-5 w-5" aria-hidden="true" /></span>}
        <span className="min-w-0 text-[15px] leading-6"><span className="block truncate font-semibold">{photo ? photo.name : "Add a photo"}</span><span className="block text-sm leading-5 text-slate-600">{photo ? "Choose another one" : "Only LIA sees it."}</span></span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setPicture(URL.createObjectURL(file));
            onChange(file);
          }}
        />
      </label>
    </div>
  );
}

function Sent({claim, order}: {claim: RefundClaim; order: Order}) {
  const reason = refundReasons({...order, status: "completed"}).find(([value]) => value === claim.reason)?.[1];
  return (
    <>
      <div className="mt-5"><OrderSteps steps={refundSteps(claim)} /></div>
      {claim.decisionReason && <div className="mt-5 rounded-2xl bg-stone-100 px-4 py-3 text-[15px] leading-6"><p className="font-semibold">Note from LIA</p><p className="whitespace-pre-line break-words">{claim.decisionReason}</p></div>}
      <div className="mt-5 border-t border-slate-200 pt-4 text-[15px] leading-6">
        <p className="font-semibold">{reason ?? "What you told us"}</p>
        <p className="whitespace-pre-line break-words text-slate-700">{claim.description}</p>
        {claim.hasPhotoEvidence && <p className="mt-1 text-sm text-slate-600">Photo attached</p>}
      </div>
    </>
  );
}

/** A refund for one order: the request, then how far it is. */
export function RefundDialog({order, claim, onSent, onClose}: {order: Order; claim: RefundClaim | null; onSent: () => Promise<void>; onClose: () => void}) {
  const formId = useId();
  const reasons = refundReasons(order);
  const [reason, setReason] = useState<RefundReason | null>(reasons.length === 1 ? reasons[0][0] : null);
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const needsPhoto = refundNeedsPhoto(reason);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const missing = !reason ? "Choose what went wrong." : !description.trim() ? "Tell us what happened." : needsPhoto && !photo ? "Add a photo that shows the problem." : "";
    setProblem(missing);
    if (missing || !reason) return;
    setSending(true);
    try {
      const evidence = needsPhoto && photo ? await refundClaimClientService.uploadPhotoEvidence({orderId: order.id, reason, file: photo}) : null;
      await refundClaimClientService.create({orderId: order.id, reason, description: description.trim(), ...(evidence ? {evidenceUploadId: evidence.uploadId} : {})});
      await onSent();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Your request wasn't sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      title={claim ? refundHeadline(claim) : "Ask for a refund"}
      onClose={onClose}
      page={claim ? "sent" : "form"}
      buttons={claim ? undefined : <button type="submit" form={formId} disabled={sending} className={`${mainButton} w-full`}>{sending ? "Sending…" : "Send request"}</button>}
    >
      {claim ? <Sent claim={claim} order={order} /> : (
        <form id={formId} onChange={() => setProblem("")} onSubmit={(event) => void send(event)}>
          <p className="mt-1.5 text-[15px] leading-6 text-slate-600">LIA reviews every request. You can send one per order.</p>
          <Choices label="What went wrong?" name="reason" options={reasons} chosen={reason} onChoose={setReason} />
          <label className="mt-5 block text-sm font-semibold">What happened?
            <textarea rows={4} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Name the items or the delivery details." className={`${textField} mt-2 block resize-none py-2.5 font-normal`} />
          </label>
          {needsPhoto && <PhotoField photo={photo} onChange={setPhoto} />}
          {problem && <Problem>{problem}</Problem>}
          <p className="mt-5 text-sm"><a href="/legal/refund-policy" target="_blank" rel="noopener noreferrer" className={linkButton}>Read the Refund and Cancellation Policy</a></p>
        </form>
      )}
    </Dialog>
  );
}

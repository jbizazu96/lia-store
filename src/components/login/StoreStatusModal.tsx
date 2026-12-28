"use client";

/*
  Store status modal, shown after a store owner signs in:
  - Approved: go to the private store dashboard
  - Pending: the application is being reviewed
  - None: welcome, with a button to start the application
*/

import {ArrowRight, CheckCircle2, Clock3, Store} from "lucide-react";
import {StoreDialog} from "@/components/store/StoreDialog";
import {focusRing} from "@/components/store/StoreFormFields";

interface StoreStatusModalProps {
  isOpen: boolean;
  status: "approved" | "pending" | "none";
  storeName?: string;
  onClose: () => void;
  onCreateStore: () => void;
  onGoToDashboard: () => void;
}

const primaryButton = `inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`;
const secondaryButton = `h-12 w-full rounded-xl border border-slate-300 bg-white font-semibold text-slate-700 transition-colors hover:bg-slate-50 ${focusRing}`;

export function StoreStatusModal({isOpen, status, storeName = "Your store", onClose, onCreateStore, onGoToDashboard}: StoreStatusModalProps) {
  if (!isOpen) return null;

  if (status === "none") return (
    <StoreDialog
      title="Welcome to LIA"
      icon={<Store aria-hidden="true" className="h-5 w-5" />}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={secondaryButton}>Not now</button>
          <button type="button" autoFocus onClick={onCreateStore} className={primaryButton}>Get started <ArrowRight aria-hidden="true" className="h-4 w-4" /></button>
        </>
      }
    >
      <p>Let’s set up your business so customers near you can order from it. There are four short steps, and we save your answers after each one.</p>
    </StoreDialog>
  );

  if (status === "pending") return (
    <StoreDialog
      title="We’re reviewing your store"
      icon={<Clock3 aria-hidden="true" className="h-5 w-5" />}
      onClose={onClose}
      actions={<button type="button" autoFocus onClick={onClose} className={primaryButton}>Got it</button>}
    >
      <p>The LIA team is looking at <span className="font-semibold text-slate-900">{storeName}</span>. This usually takes 24–48 hours, and we’ll let you know when it’s approved.</p>
      <p className="mt-3">You can then add your products. LIA turns your store on for customers as a separate step.</p>
    </StoreDialog>
  );

  return (
    <StoreDialog
      title="Your store is approved"
      icon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
      onClose={onClose}
      actions={<button type="button" autoFocus onClick={onGoToDashboard} className={primaryButton}>Go to dashboard <ArrowRight aria-hidden="true" className="h-4 w-4" /></button>}
    >
      <p><span className="font-semibold text-slate-900">{storeName}</span> is ready for you to manage.</p>
    </StoreDialog>
  );
}

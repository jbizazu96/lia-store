"use client";

import {useEffect, useState, type FormEvent, type ReactNode} from "react";
import {createPortal} from "react-dom";
import {CheckCircle2, LoaderCircle, MessageCircleQuestion} from "lucide-react";
import {httpsCallable} from "@/lib/serverFunctions";
import {StoreDialog} from "@/components/store/StoreDialog";
import {FormField, inputClass} from "@/components/store/StoreFormFields";
import {functions} from "@/lib/firebase";
import {primaryButton, secondaryButton} from "./publicStyles";

const TOPICS = [
  {value: "other", label: "General question"},
  {value: "account", label: "Account"},
  {value: "orders", label: "Orders"},
  {value: "payments", label: "Payments"},
  {value: "delivery", label: "Delivery"},
  {value: "technical", label: "Technical issue"},
];

/** Opens a form that sends LIA Support a question without signing in. */
export function PublicSupportButton({children, className}: {children: ReactNode; className?: string}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("other");
  const [message, setMessage] = useState("");
  /* Hidden from people. Only bots fill it in. */
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  const show = () => {
    if (sent) setMessage("");
    setSent(false);
    setError("");
    setOpen(true);
  };
  const close = () => { if (!busy) setOpen(false); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await httpsCallable(functions, "createPublicSupportRequest")({name, email, reason, message, website});
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your question could not be sent. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const dialog = sent ? (
    <StoreDialog
      title="Question sent"
      icon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
      onClose={close}
      actions={<button type="button" autoFocus onClick={close} className={`${primaryButton} w-full`}>Done</button>}
    >
      <p>LIA Support will reply to <span className="font-semibold text-slate-900">{email}</span>.</p>
    </StoreDialog>
  ) : (
    <StoreDialog
      title="How can we help?"
      icon={<MessageCircleQuestion aria-hidden="true" className="h-5 w-5" />}
      onClose={close}
      closeOnOutsideTap={false}
      actions={
        <>
          <button type="button" onClick={close} disabled={busy} className={`${secondaryButton} disabled:opacity-60`}>Cancel</button>
          <button type="submit" form="public-support-form" disabled={busy} className={`${primaryButton} disabled:opacity-60`}>
            {busy && <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin motion-reduce:animate-none" />}{busy ? "Sending…" : "Send question"}
          </button>
        </>
      }
    >
      <p>Please don’t include passwords or card numbers.</p>
      <form id="public-support-form" onSubmit={submit} className="mt-5 space-y-4">
        <FormField id="support-name" label="Name">{(control) => <input {...control} autoFocus required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />}</FormField>
        <FormField id="support-email" label="Email">{(control) => <input {...control} required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />}</FormField>
        <FormField id="support-topic" label="Topic">{(control) => (
          <select {...control} value={reason} onChange={(event) => setReason(event.target.value)} className={inputClass}>
            {TOPICS.map(({value, label}) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}</FormField>
        <FormField id="support-message" label="Your question">{(control) => <textarea {...control} required minLength={10} maxLength={2000} rows={4} value={message} onChange={(event) => setMessage(event.target.value)} className={`${inputClass} !h-auto py-3`} />}</FormField>
        <label className="hidden" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></label>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">{error}</p>}
      </form>
    </StoreDialog>
  );

  return (
    <>
      <button type="button" onClick={show} className={className}>{children}</button>
      {open && createPortal(dialog, document.body)}
    </>
  );
}

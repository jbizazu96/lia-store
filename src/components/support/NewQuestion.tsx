"use client";

import {useState, type FormEvent} from "react";
import {LoaderCircle, Mail, MessageCircle, type LucideIcon} from "lucide-react";
import {FormCard, FormField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {SUPPORT_TOPICS, type SupportChannel} from "@/config/supportStatus";
import {auth} from "@/lib/firebase";
import {accountSupportClientService as support, type AccountSupportReason} from "@/services/support/accountSupportClientService";

function ChannelChoice({icon: Icon, title, text, checked, onChoose}: {icon: LucideIcon; title: string; text: string; checked: boolean; onChoose: () => void}) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-orange-500 focus-within:ring-offset-2 ${checked ? "border-orange-500 bg-orange-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
      <input type="radio" name="support-channel" checked={checked} onChange={onChoose} className="sr-only" />
      <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${checked ? "bg-orange-600 text-white" : "bg-orange-50 text-orange-700"}`}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0">
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="mt-0.5 block break-words text-sm text-slate-600 [overflow-wrap:anywhere]">{text}</span>
      </span>
    </label>
  );
}

/** Starts a conversation: chat or email, what it is about, and the first message. */
export function NewQuestion({onStarted, onCancel}: {onStarted: (id: string) => void; /** Left out when there is nothing to go back to. */ onCancel?: () => void}) {
  const [channel, setChannel] = useState<SupportChannel | "">("");
  const [reason, setReason] = useState<AccountSupportReason | "">("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const email = auth.currentUser?.email ?? "";
  const choose = (next: SupportChannel) => { setChannel(next); setError(""); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!channel) return setError("Choose chat or email.");
    if (!reason) return setError("Choose what it is about.");
    if (message.trim().length < 10) return setError("Tell us a little more, in at least 10 letters.");
    setBusy(true);
    setError("");
    try {
      const {requestId} = await support.create({channel, reason, message: message.trim()});
      onStarted(requestId);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Your message wasn’t sent. Please try again.");
      setBusy(false);
    }
  };

  return (
    <FormCard title="Write to LIA" description="Choose how you want to talk with us.">
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-5">
        <fieldset>
          <legend className="sr-only">Chat or email</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <ChannelChoice icon={MessageCircle} title="Chat" text="Talk with us here. You get no emails." checked={channel === "chat"} onChoose={() => choose("chat")} />
            <ChannelChoice icon={Mail} title="Email" text={email ? `We answer at ${email}.` : "We answer at your account’s email address."} checked={channel === "email"} onChoose={() => choose("email")} />
          </div>
        </fieldset>
        <FormField id="support-reason" label="What is it about?">
          {(control) => (
            <select {...control} value={reason} onChange={(event) => { setReason(event.target.value as AccountSupportReason); setError(""); }} className={inputClass}>
              <option value="" disabled>Choose one</option>
              {SUPPORT_TOPICS.map(({value, label}) => <option key={value} value={value}>{label}</option>)}
            </select>
          )}
        </FormField>
        <FormField id="support-message" label="Your message">
          {(control) => <textarea {...control} rows={5} maxLength={2000} value={message} onChange={(event) => { setMessage(event.target.value); setError(""); }} placeholder="What happened, and what do you need?" className={`${inputClass} !h-auto py-3`} />}
        </FormField>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className={`inline-flex h-11 items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
            {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {busy ? "Sending…" : channel === "chat" ? "Start chat" : "Send"}
          </button>
          {onCancel && <button type="button" disabled={busy} onClick={onCancel} className={`inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>Cancel</button>}
        </div>
      </form>
    </FormCard>
  );
}

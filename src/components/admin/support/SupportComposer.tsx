"use client";

import {useState} from "react";
import {CheckCircle, LoaderCircle, Lock, Send} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {supportReplyDelivery} from "@/config/supportStatus";
import {accountSupportClientService, type AccountSupportRequest} from "@/services/support/accountSupportClientService";

type ReplyStatus = "in_review" | "responded" | "resolved";
type Mode = "reply" | "note";

interface SupportComposerProps {
  request: AccountSupportRequest;
  /** Reloads the conversation after something was saved. */
  onSaved: () => Promise<void>;
}

export function SupportComposer({request, onSaved}: SupportComposerProps) {
  const [mode, setMode] = useState<Mode>("reply");
  const [drafts, setDrafts] = useState<Record<Mode, string>>({reply: "", note: ""});
  const [status, setStatus] = useState<ReplyStatus>("responded");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [emailMissed, setEmailMissed] = useState(false);

  const isNote = mode === "note";
  const text = drafts[mode];

  const changeMode = (next: Mode) => {
    setMode(next);
    setError("");
    setSaved("");
    setEmailMissed(false);
  };

  const submit = async () => {
    const message = text.trim();
    if (message.length < 2) {
      setError(isNote ? "Write a note before saving it." : "Write a reply before sending it.");
      return;
    }
    setSaving(true);
    setError("");
    setSaved("");
    setEmailMissed(false);
    try {
      if (isNote) {
        await accountSupportClientService.addInternalNote(request.id, message);
        setSaved("Note saved");
      } else {
        const {emailed} = await accountSupportClientService.respondAdmin({requestId: request.id, message, status});
        if (emailed) setSaved("Reply sent");
        else setEmailMissed(true);
      }
      setDrafts((current) => ({...current, [mode]: ""}));
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="space-y-3 border-t border-slate-100 p-4 sm:p-5"
    >
      <div role="group" aria-label="What to write" className="inline-flex rounded-xl bg-slate-100 p-1">
        {([["reply", "Reply"], ["note", "Private note"]] as const).map(([value, name]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            disabled={saving}
            onClick={() => changeMode(value)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors ${focusRing} ${mode === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            {value === "note" && <Lock aria-hidden="true" className="h-3.5 w-3.5" />} {name}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="sr-only">{isNote ? "Private note" : `Reply to ${request.ownerName}`}</span>
        <textarea
          rows={3}
          maxLength={2000}
          value={text}
          onChange={(event) => {
            setDrafts((current) => ({...current, [mode]: event.target.value}));
            setSaved("");
          }}
          placeholder={isNote ? "Only LIA administrators can see this" : `Write to ${request.ownerName}`}
          className={`${inputClass} !h-auto py-3 ${isNote ? "!border-amber-300 !bg-amber-50" : ""}`}
        />
        <span className="mt-1 block text-xs text-slate-500">
          {isNote
            ? "Never shown to the person who asked."
            : supportReplyDelivery(request.ownerType)}
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        {!isNote && (
          <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-slate-700 sm:flex-none">
            <span className="shrink-0">Mark as</span>
            <select value={status} onChange={(event) => setStatus(event.target.value as ReplyStatus)} className={`${inputClass} sm:w-40`}>
              <option value="in_review">In review</option>
              <option value="responded">Responded</option>
              <option value="resolved">Resolved</option>
            </select>
          </label>
        )}
        <button type="submit" disabled={saving} className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition-colors disabled:opacity-60 sm:h-11 sm:w-auto ${focusRing} ${isNote ? "bg-slate-800 hover:bg-slate-900" : "bg-orange-600 hover:bg-orange-700"}`}>
          {saving ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : isNote ? <Lock aria-hidden="true" className="h-4 w-4" /> : <Send aria-hidden="true" className="h-4 w-4" />}
          {isNote ? "Save note" : "Send reply"}
        </button>
        {saved && <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-4 w-4" /> {saved}</p>}
      </div>
      {emailMissed && (
        <p role="alert" className="text-sm font-medium text-amber-800">
          Your reply was saved, but the email couldn’t be sent. Write to <a href={`mailto:${request.ownerEmail}`} className="rounded underline outline-none focus-visible:ring-2 focus-visible:ring-orange-500">{request.ownerEmail}</a> yourself.
        </p>
      )}
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
    </form>
  );
}

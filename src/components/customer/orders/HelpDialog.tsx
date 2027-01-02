"use client";

import {useId, useState, type FormEvent, type ReactNode} from "react";
import {textField} from "@/components/checkout/CheckoutBox";
import {Dialog, mainButton} from "@/components/customer/ui/Dialog";
import {orderSupportClientService, type CustomerOrderSupportRequest} from "@/services/order/orderSupportClientService";
import {formatDateTime, ORDER_HELP_TOPICS, type OrderHelpTopic} from "../../../../shared/order/customerOrder";

/** One of a few answers, each on its own row. */
export function Choices<T extends string>({label, name, options, chosen, onChoose}: {label: string; name: string; options: readonly (readonly [T, string])[]; chosen: T | null; onChoose: (value: T) => void}) {
  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map(([value, title]) => (
          <label key={value} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[15px] transition focus-within:ring-2 focus-within:ring-orange-600 focus-within:ring-offset-2 ${chosen === value ? "border-orange-700 bg-orange-50 font-semibold" : "border-slate-300 hover:bg-stone-50"}`}>
            <input type="radio" name={name} value={value} checked={chosen === value} onChange={() => onChoose(value)} className="h-4 w-4 shrink-0 accent-orange-700 outline-none" />{title}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const Problem = ({children}: {children: ReactNode}) => <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium leading-5 text-red-800">{children}</p>;

function Bubble({mine = false, title, text, at}: {mine?: boolean; title: string; text: string; at: string}) {
  return (
    <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-6 ${mine ? "ml-auto rounded-br-md bg-orange-50" : "rounded-bl-md bg-stone-100"}`}>
      <p className="font-semibold">{title}</p>
      <p className="whitespace-pre-line break-words">{text}</p>
      {at && <p className="mt-1 text-xs text-slate-600">{at}</p>}
    </div>
  );
}

/** What was asked, and LIA's answer. */
function Sent({request}: {request: CustomerOrderSupportRequest}) {
  const {adminResponse} = request;
  return (
    <div className="mt-5 space-y-3">
      <Bubble mine title={ORDER_HELP_TOPICS.find(([value]) => value === request.reason)?.[1] ?? "Your request"} text={request.message} at={formatDateTime(request.createdAt)} />
      {adminResponse ? <Bubble title="LIA Support" text={adminResponse.message} at={formatDateTime(adminResponse.respondedAt)} />
        : <p role="status" className="rounded-2xl bg-stone-50 px-4 py-3.5 text-[15px] leading-6 text-slate-700">We have your request. Our answer will show here.</p>}
    </div>
  );
}

/** Help with one order: the question, then the conversation. */
export function HelpDialog({orderId, request, onSent, onClose}: {orderId: string; request: CustomerOrderSupportRequest | null; onSent: () => Promise<void>; onClose: () => void}) {
  const formId = useId();
  const [topic, setTopic] = useState<OrderHelpTopic | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const missing = !topic ? "Choose what you need help with." : !message.trim() ? "Tell us what happened." : "";
    setProblem(missing);
    if (missing || !topic) return;
    setSending(true);
    try {
      await orderSupportClientService.createCustomer({orderId, reason: topic, message: message.trim()});
      await onSent();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Your request wasn't sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      title={request ? "Your request" : "Get help with this order"}
      onClose={onClose}
      page={request ? "sent" : "form"}
      buttons={request ? undefined : <button type="submit" form={formId} disabled={sending} className={`${mainButton} w-full`}>{sending ? "Sending…" : "Send to LIA Support"}</button>}
    >
      {request ? <Sent request={request} /> : (
        <form id={formId} onChange={() => setProblem("")} onSubmit={(event) => void send(event)}>
          <p className="mt-1.5 text-[15px] leading-6 text-slate-600">LIA Support answers you here and talks to the store for you.</p>
          <Choices label="What do you need help with?" name="topic" options={ORDER_HELP_TOPICS} chosen={topic} onChoose={setTopic} />
          <label className="mt-5 block text-sm font-semibold">What happened?
            <textarea rows={4} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} className={`${textField} mt-2 block resize-none py-2.5 font-normal`} />
          </label>
          {problem && <Problem>{problem}</Problem>}
        </form>
      )}
    </Dialog>
  );
}

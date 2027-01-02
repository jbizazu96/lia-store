"use client";

import {useId, type FormEvent} from "react";
import {quietButton} from "@/components/customer/ui/Dialog";
import {formatPhoneNumber} from "@/utils/phone";
import {CheckoutBox, linkButton, textField} from "./CheckoutBox";

export interface Contact {
  name: string;
  phone: string;
}

export function contactProblem({name, phone}: Contact): string {
  if (!name.trim()) return "Add your name.";
  return phone.replace(/\D/g, "").length === 10 ? "" : "Add your phone number.";
}

interface ContactBoxProps {
  contact: Contact;
  email: string;
  editing: boolean;
  /* The account has no number yet, so this one is kept. */
  keepsPhone: boolean;
  onChange: (contact: Contact) => void;
  onEditing: (editing: boolean) => void;
}

/** Who the driver or the store asks for. */
export function ContactBox({contact, email, editing, keepsPhone, onChange, onEditing}: ContactBoxProps) {
  const id = useId();
  const done = (event: FormEvent) => {
    event.preventDefault();
    if (!contactProblem(contact)) onEditing(false);
  };
  return (
    <CheckoutBox number={1} title="Your details" action={!editing && <button type="button" onClick={() => onEditing(true)} aria-label="Change your name and phone" className={linkButton}>Change</button>}>
      {editing ? (
        <form onSubmit={done} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}n`} className="mb-1.5 block text-sm font-semibold">Name</label>
            <input id={`${id}n`} type="text" autoComplete="name" maxLength={100} value={contact.name} onChange={(event) => onChange({...contact, name: event.target.value})} className={`${textField} h-12`} />
          </div>
          <div>
            <label htmlFor={`${id}p`} className="mb-1.5 block text-sm font-semibold">Phone</label>
            <input id={`${id}p`} type="tel" autoComplete="tel" maxLength={18} placeholder="(615) 555-0100" value={contact.phone} onChange={(event) => onChange({...contact, phone: formatPhoneNumber(event.target.value)})} className={`${textField} h-12`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <p className="text-sm text-slate-600">{keepsPhone ? "We keep this number for your next order too." : "Only for this order. Your account stays the same."}</p>
            <button type="submit" disabled={Boolean(contactProblem(contact))} className={`${quietButton} !h-10`}>Done</button>
          </div>
        </form>
      ) : (
        <div className="mt-2 text-[15px] leading-6">
          <p className="font-medium">{contact.name}</p>
          <p className="text-slate-600">{[formatPhoneNumber(contact.phone), email].filter(Boolean).join(" • ")}</p>
        </div>
      )}
    </CheckoutBox>
  );
}

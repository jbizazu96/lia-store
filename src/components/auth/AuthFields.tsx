"use client";

import {useId, useState, type InputHTMLAttributes, type ReactNode} from "react";
import {Eye, EyeOff, Lock, type LucideIcon} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

/* 16px text on phones stops iOS from zooming in when a field is tapped. */
const inputClass = "h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:bg-slate-50 disabled:text-slate-500 lg:text-sm";
const iconClass = "pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className">;

interface AuthFieldProps extends InputProps {
  label: string;
  icon: LucideIcon;
}

export function AuthField({label, icon: Icon, ...input}: AuthFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <Icon aria-hidden="true" className={iconClass} />
        <input {...input} id={id} className={`${inputClass} pr-4`} />
      </div>
    </div>
  );
}

interface AuthPasswordFieldProps extends Omit<InputProps, "type"> {
  label: string;
  hint?: string;
  /** Shown at the right of the label, such as a "Forgot password?" button. */
  action?: ReactNode;
}

export function AuthPasswordField({label, hint, action, ...input}: AuthPasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const toggleLabel = `${visible ? "Hide" : "Show"} ${label.toLowerCase()}`;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>
        {action}
      </div>
      <div className="relative">
        <Lock aria-hidden="true" className={iconClass} />
        <input {...input} id={id} type={visible ? "text" : "password"} aria-describedby={hint ? `${id}-hint` : undefined} className={`${inputClass} pr-12`} />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={toggleLabel}
          className={`absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 ${focusRing}`}
        >
          {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-2 text-xs leading-5 text-slate-500">{hint}</p>}
    </div>
  );
}

export function AuthError({message}: {message: string}) {
  return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{message}</p>;
}

interface AuthSubmitButtonProps {
  loading: boolean;
  loadingLabel: string;
  disabled?: boolean;
  /** The form's id, when the button sits outside it. */
  form?: string;
  children: ReactNode;
}

export function AuthSubmitButton({loading, loadingLabel, disabled = false, form, children}: AuthSubmitButtonProps) {
  return (
    <button
      type="submit"
      form={form}
      disabled={loading || disabled}
      aria-label={loading ? loadingLabel : undefined}
      className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}
    >
      {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent motion-reduce:animate-none" /> : children}
    </button>
  );
}

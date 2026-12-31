import type {InputHTMLAttributes} from "react";
import {FormField, inputClass} from "@/components/store/StoreFormFields";
import {UsStateSelect} from "@/components/ui/UsStateSelect";

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

interface TextFieldProps extends FieldProps {
  optional?: boolean;
  hint?: string;
  input?: InputHTMLAttributes<HTMLInputElement>;
}

export function TextField({id, label, value, onChange, optional, hint, error, input}: TextFieldProps) {
  return (
    <FormField id={id} label={label} optional={optional} hint={hint} error={error}>
      {(control) => <input {...control} {...input} required={!optional} value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} />}
    </FormField>
  );
}

export function StateField({id, label, value, onChange, error}: FieldProps) {
  return (
    <FormField id={id} label={label} error={error}>
      {(control) => <UsStateSelect {...control} required value={value} onChange={onChange} className={inputClass} />}
    </FormField>
  );
}

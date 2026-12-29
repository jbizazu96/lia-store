import {FormField, inputClass} from "@/components/store/StoreFormFields";

interface NumberSelectProps {
  id: string;
  label: string;
  hint?: string;
  /** The lowest and highest number to choose from. */
  limits: readonly [number, number];
  value: number;
  /** How a number reads in the list. */
  words: (value: number) => string;
  onChange: (value: number) => void;
}

export function NumberSelect({id, label, hint, limits: [least, most], value, words, onChange}: NumberSelectProps) {
  return (
    <FormField id={id} label={label} hint={hint}>
      {(control) => (
        <select {...control} value={value} onChange={(event) => onChange(Number(event.target.value))} className={inputClass}>
          {Array.from({length: most - least + 1}, (_, index) => least + index).map((number) => <option key={number} value={number}>{words(number)}</option>)}
        </select>
      )}
    </FormField>
  );
}

import {FormField, inputClass} from "@/components/store/StoreFormFields";
import {AddressAutocompleteInput} from "@/components/ui/AddressAutocompleteInput";
import {UsStateSelect} from "@/components/ui/UsStateSelect";
import type {OnboardingAddress, OnboardingErrors} from "@/utils/storeOnboardingChecks";

interface OnboardingAddressFieldsProps {
  label: string;
  value: OnboardingAddress;
  errors: OnboardingErrors;
  onChange: (values: Partial<OnboardingAddress>) => void;
}

export function OnboardingAddressFields({label, value, errors, onChange}: OnboardingAddressFieldsProps) {
  return (
    <>
      <AddressAutocompleteInput id="address" label={label} value={value.address} error={errors.address} onChange={(address) => onChange({address})} onSelect={onChange} />
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-[1fr_1fr_8rem]">
        <div className="col-span-2 sm:col-span-1">
          <FormField id="city" label="City" error={errors.city}>{(control) => <input {...control} autoComplete="address-level2" value={value.city} onChange={(event) => onChange({city: event.target.value})} className={inputClass} />}</FormField>
        </div>
        <FormField id="state" label="State" error={errors.state}>{(control) => <UsStateSelect {...control} autoComplete="address-level1" placeholder="Choose" value={value.state} onChange={(state) => onChange({state})} className={inputClass} />}</FormField>
        <FormField id="zip" label="ZIP code" error={errors.zip}>{(control) => <input {...control} inputMode="numeric" autoComplete="postal-code" value={value.zip} onChange={(event) => onChange({zip: event.target.value})} className={inputClass} />}</FormField>
      </div>
    </>
  );
}

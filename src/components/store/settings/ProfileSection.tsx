"use client";

import {FormCard, FormField, inputClass} from "@/components/store/StoreFormFields";
import {UsStateSelect} from "@/components/ui/UsStateSelect";
import {useStoreWording} from "@/hooks/useStoreWording";
import {formatPhoneNumber} from "@/utils/phone";
import type {EditableSectionProps} from "./settingsSectionProps";
import {StoreImageField} from "./StoreImageField";

export function ProfileSection({store, onChange, errors}: EditableSectionProps) {
  const wording = useStoreWording();

  return (
    <div className="space-y-5">
      <FormCard title="Photos" description="New photos are saved right away.">
        <StoreImageField field="banner" label="Cover photo" hint="A wide photo works best." store={store} onReady={onChange} />
        <div className="border-t border-slate-100 pt-5">
          <StoreImageField field="logo" label="Logo" hint="A square image works best." store={store} onReady={onChange} />
        </div>
      </FormCard>

      <FormCard title="About" description={`What customers see on your ${wording.business} page.`}>
        <FormField id="store-name" label={`${wording.Business} name`} error={errors.name}>
          {(control) => <input {...control} type="text" autoComplete="organization" maxLength={120} value={store.name} onChange={(event) => onChange({name: event.target.value})} className={inputClass} />}
        </FormField>
        <FormField id="store-description" label="Description" error={errors.description} hint={`${store.description.length} of 1,500 characters`}>
          {(control) => <textarea {...control} rows={4} maxLength={1500} value={store.description} onChange={(event) => onChange({description: event.target.value})} placeholder={`What makes your ${wording.business} special?`} className={`${inputClass} h-auto py-3 sm:h-auto`} />}
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="store-email" label="Email" error={errors.email}>
            {(control) => <input {...control} type="email" autoComplete="email" maxLength={254} value={store.email} onChange={(event) => onChange({email: event.target.value})} className={inputClass} />}
          </FormField>
          <FormField id="store-phone" label="Phone number" error={errors.phone}>
            {(control) => <input {...control} type="tel" autoComplete="tel" maxLength={30} value={store.phone} onChange={(event) => onChange({phone: formatPhoneNumber(event.target.value)})} placeholder="(123) 456 - 7890" className={inputClass} />}
          </FormField>
        </div>
        <FormField id="store-website" label="Website (optional)" hint="Customers can open it from your page." error={errors.websiteUrl}>
          {(control) => <input {...control} type="text" inputMode="url" autoComplete="url" autoCapitalize="none" maxLength={200} value={store.websiteUrl ?? ""} onChange={(event) => onChange({websiteUrl: event.target.value})} placeholder="www.example.com" className={inputClass} />}
        </FormField>
      </FormCard>

      <FormCard title="Address" description="Used for delivery distances and pickup. LIA checks it when you save.">
        <FormField id="store-address" label="Street address" error={errors.address}>
          {(control) => <input {...control} type="text" autoComplete="street-address" maxLength={200} value={store.address} onChange={(event) => onChange({address: event.target.value})} placeholder="123 Main St" className={inputClass} />}
        </FormField>
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField id="store-city" label="City" error={errors.city}>
            {(control) => <input {...control} type="text" autoComplete="address-level2" maxLength={100} value={store.city} onChange={(event) => onChange({city: event.target.value})} className={inputClass} />}
          </FormField>
          <FormField id="store-state" label="State" error={errors.state}>
            {(control) => <UsStateSelect {...control} autoComplete="address-level1" value={store.state} onChange={(state) => onChange({state})} className={inputClass} />}
          </FormField>
          <FormField id="store-zip" label="ZIP code" error={errors.zip}>
            {(control) => <input {...control} type="text" inputMode="numeric" autoComplete="postal-code" maxLength={10} value={store.zip} onChange={(event) => onChange({zip: event.target.value})} className={inputClass} />}
          </FormField>
        </div>
      </FormCard>
    </div>
  );
}

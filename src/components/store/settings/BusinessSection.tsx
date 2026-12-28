"use client";

import {FormCard, FormField, inputClass} from "@/components/store/StoreFormFields";
import {storeKindConfig} from "@/config/storeKinds";
import type {EditableSectionProps} from "./settingsSectionProps";
import {StoreAgreementCard} from "./StoreAgreementCard";

const BUSINESS_STRUCTURES = [
  {value: "llc", label: "LLC"},
  {value: "sole_proprietorship", label: "Sole Proprietorship"},
  {value: "corporation", label: "Corporation"},
  {value: "partnership", label: "Partnership"},
  {value: "dba", label: "DBA"},
];

export function BusinessSection({store, onChange, errors}: EditableSectionProps) {
  /*
    The list follows the store kind. A type saved before kinds existed stays
    selectable so the form never silently changes it.
  */
  const kindTypes = storeKindConfig(store.storeKind).businessTypes;
  const businessTypes = store.businessType && !kindTypes.some((type) => type.value === store.businessType)
    ? [...kindTypes, {value: store.businessType, label: store.businessType.replaceAll("_", " ")}]
    : kindTypes;

  return (
    <div className="space-y-5">
      <FormCard title="Legal details" description="As they appear on your business registration.">
        <FormField id="registered-name" label="Registered business name" error={errors.registeredName}>
          {(control) => <input {...control} type="text" maxLength={160} value={store.registeredName} onChange={(event) => onChange({registeredName: event.target.value})} className={inputClass} />}
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="business-type" label="Business type" error={errors.businessType}>
            {(control) => (
              <select {...control} value={store.businessType} onChange={(event) => onChange({businessType: event.target.value})} className={inputClass}>
                <option value="">Choose a type</option>
                {businessTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
              </select>
            )}
          </FormField>
          <FormField id="business-structure" label="Business structure" error={errors.businessStructure}>
            {(control) => (
              <select {...control} value={store.businessStructure} onChange={(event) => onChange({businessStructure: event.target.value})} className={inputClass}>
                <option value="">Choose a structure</option>
                {BUSINESS_STRUCTURES.map((structure) => <option key={structure.value} value={structure.value}>{structure.label}</option>)}
              </select>
            )}
          </FormField>
          <FormField id="business-ein" label="EIN" optional error={errors.ein}>
            {(control) => <input {...control} type="text" inputMode="numeric" autoComplete="off" maxLength={10} value={store.ein} onChange={(event) => onChange({ein: event.target.value})} placeholder="12-3456789" className={inputClass} />}
          </FormField>
        </div>
      </FormCard>
      <StoreAgreementCard />
    </div>
  );
}

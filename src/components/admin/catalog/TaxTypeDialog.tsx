"use client";

import {useState} from "react";
import {FormDialog} from "@/components/admin/catalog/CatalogParts";
import {FormField, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {ProductTaxClassification} from "@/types/productTaxClassification";
import {codeFromName} from "@/utils/adminCatalog";

interface TaxTypeDialogProps {
  /** Null adds a new tax type. */
  taxType: ProductTaxClassification | null;
  onSaved: () => Promise<void>;
  onClose: () => void;
}

export function TaxTypeDialog({taxType, onSaved, onClose}: TaxTypeDialogProps) {
  const {showSuccess} = useSuccessToast();
  const [name, setName] = useState(taxType?.name ?? "");
  const [description, setDescription] = useState(taxType?.description ?? "");
  const [stripeCode, setStripeCode] = useState(taxType?.stripeTaxCode ?? "");
  const [isActive, setIsActive] = useState(taxType?.isActive ?? true);
  const [confirms, setConfirms] = useState(taxType?.requiresStoreConfirmation ?? false);
  const [errors, setErrors] = useState<{name?: string; description?: string; code?: string}>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const id = taxType?.id ?? codeFromName(name, 80);
    const next = {
      ...(name.trim().length < 2 || !id ? {name: "Enter a name with at least 2 letters."} : {}),
      ...(description.trim().length < 10 ? {description: "Write at least 10 characters."} : {}),
      ...(/^txcd_\d{8}$/.test(stripeCode) ? {} : {code: "Enter txcd_ and then 8 digits."}),
    };
    setErrors(next);
    setError("");
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    try {
      const details = {name: name.trim(), description: description.trim(), stripeTaxCode: stripeCode, isActive, requiresStoreConfirmation: confirms};
      if (taxType) await adminWorkspaceClientService.updateProductTaxClassification(id, details);
      else await adminWorkspaceClientService.createProductTaxClassification({id, ...details});
      showSuccess(taxType ? "Tax type saved." : "Tax type added.");
      onClose();
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The tax type could not be saved. Please try again.");
      setSaving(false);
    }
  };

  return (
    <FormDialog title={taxType ? "Edit tax type" : "Add a tax type"} saving={saving} error={error} saveLabel={taxType ? "Save tax type" : "Add tax type"} onSubmit={() => void save()} onClose={onClose}>
      <FormField id="tax-name" label="Name" error={errors.name}>
        {(control) => <input {...control} autoFocus value={name} maxLength={100} placeholder="Snack foods" onChange={(event) => { setName(event.target.value); setErrors({...errors, name: undefined}); }} className={inputClass} />}
      </FormField>
      <FormField id="tax-code" label="Stripe tax code" hint="Copy it from Stripe’s list of product tax codes." error={errors.code}>
        {(control) => <input {...control} value={stripeCode} maxLength={13} autoCapitalize="none" spellCheck={false} placeholder="txcd_40070005" onChange={(event) => { setStripeCode(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")); setErrors({...errors, code: undefined}); }} className={inputClass} />}
      </FormField>
      <FormField id="tax-description" label="What belongs here" hint="Stores read this when they choose." error={errors.description}>
        {(control) => <textarea {...control} rows={4} value={description} maxLength={500} placeholder="Chips, nuts and popcorn. Not cookies or crackers." onChange={(event) => { setDescription(event.target.value); setErrors({...errors, description: undefined}); }} className={`${inputClass} !h-auto py-3 leading-6`} />}
      </FormField>
      <SwitchField label="On" description="Stores can use it for their products." checked={isActive} onChange={setIsActive} />
      <SwitchField label="Ask the store to confirm" description="The store checks that it fits before the product goes on sale." checked={confirms} onChange={setConfirms} />
    </FormDialog>
  );
}

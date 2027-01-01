"use client";

import {useCallback, useState} from "react";
import {LoaderCircle} from "lucide-react";
import {Segments} from "@/components/admin/Segments";
import {MeaningCard, NumberSetting, SettingsCard, SettingsFormBody, SettingsPage, SwitchSetting} from "@/components/admin/settings/SettingsParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {formatCents, PRICE_FIELDS, PRICE_RULES, priceExample, priceProblems} from "@/utils/adminPrices";
import {numberToText, textToNumber} from "@/utils/settingsNumbers";

interface SavedPrices {
  policy: Record<string, number | boolean>;
  zone: {name: string; maximumRouteMiles: number} | null;
  /** The zone has no prices of its own. */
  usesStandard: boolean;
}

const AMOUNTS = [{value: "20", label: "$20"}, {value: "60", label: "$60"}, {value: "120", label: "$120"}] as const;
const MILES = [{value: "2", label: "2 miles"}, {value: "5", label: "5 miles"}, {value: "10", label: "10 miles"}] as const;

const toValues = ({policy}: SavedPrices): SettingsValues => ({
  ...Object.fromEntries(PRICE_FIELDS.map((field) => [field, numberToText(policy[field], PRICE_RULES[field])])),
  peakSurchargeEnabled: policy.peakSurchargeEnabled === true,
  pickupEnabled: policy.pickupEnabled === true,
  firstOrderFreeDelivery: policy.firstOrderFreeDelivery !== false,
});

/** Any order, with the prices as typed. */
function ExampleCard({values}: {values: SettingsValues}) {
  const [amount, setAmount] = useState<(typeof AMOUNTS)[number]["value"]>("60");
  const [miles, setMiles] = useState<(typeof MILES)[number]["value"]>("5");
  const example = priceExample(values, Number(amount) * 100, Number(miles));

  return (
    <MeaningCard title="What a customer pays" note="Try an order with the prices on this page.">
      <div className="space-y-2.5">
        <Segments label="Products" options={AMOUNTS} value={amount} onChange={setAmount} className="sm:!w-full" />
        <Segments label="Distance" options={MILES} value={miles} onChange={setMiles} className="sm:!w-full" />
      </div>
      {example && !example.refused ? (
        <dl aria-live="polite" className="mt-5 space-y-2.5 text-sm">
          {[
            {label: "Products", value: formatCents(example.subtotalCents)},
            {label: "Delivery", value: example.deliveryCents === 0 ? "Free" : formatCents(example.deliveryCents)},
            {label: "Service fee", value: formatCents(example.serviceCents)},
          ].map(({label, value}) => <div key={label} className="flex justify-between gap-3"><dt className="text-slate-700">{label}</dt><dd className="font-medium tabular-nums text-slate-900">{value}</dd></div>)}
          <div className="flex items-baseline justify-between gap-3 border-t border-slate-100 pt-3"><dt className="font-semibold text-slate-900">Before tax and tip</dt><dd className="text-xl font-bold tabular-nums text-slate-900">{formatCents(example.subtotalCents + example.deliveryCents + example.serviceCents)}</dd></div>
        </dl>
      ) : (
        <p aria-live="polite" className="mt-5 rounded-2xl bg-amber-50 p-3.5 text-sm text-amber-950">{!example ? "Fill in every price to see this order." : example.refused === "distance" ? "It’s too far, so the customer can’t order." : "It’s below the smallest order, so the customer can’t order."}</p>
      )}
    </MeaningCard>
  );
}

/** Prices for customers: the standard ones, or one delivery zone's own. */
export function AdminPricesView({zoneId}: {zoneId?: string}) {
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const writable = useAdminAccess().canWrite(zoneId ? "delivery_zones" : "settings");
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async (): Promise<SavedPrices> => {
    if (!zoneId) return {policy: (await adminWorkspaceClientService.getMarketplacePricingPolicy.fresh()).policy ?? {}, zone: null, usesStandard: false};
    const {policy, zone, inherited} = await adminWorkspaceClientService.getDeliveryZonePricing(zoneId);
    return {policy: policy as unknown as SavedPrices["policy"], zone, usesStandard: inherited};
  }, [zoneId]);

  const save = (values: SettingsValues, saved: SavedPrices) => {
    const policy = {
      ...saved.policy,
      ...Object.fromEntries(PRICE_FIELDS.map((field) => [field, textToNumber(String(values[field]), PRICE_RULES[field])])),
      peakSurchargeEnabled: values.peakSurchargeEnabled === true,
      pickupEnabled: values.pickupEnabled === true,
      ...(zoneId ? {} : {firstOrderFreeDelivery: values.firstOrderFreeDelivery === true}),
    };
    return zoneId ? adminWorkspaceClientService.saveDeliveryZonePricing(zoneId, policy) : adminWorkspaceClientService.saveMarketplacePricingPolicy(policy);
  };
  const form = useSettingsForm({load, toValues, save, rules: PRICE_RULES, check: priceProblems, writable});
  const {zone = null, usesStandard = false} = form.saved ?? {};

  const resetToStandard = async () => {
    if (!zoneId || !await confirm({title: "Use the standard prices?", message: "This deletes the zone’s own prices. New orders use the standard ones right away. Orders already placed don’t change.", confirmLabel: "Use standard prices", cancelLabel: "Keep its own", destructive: true})) return;
    setResetting(true);
    try {
      await adminWorkspaceClientService.resetDeliveryZonePricing(zoneId);
      showSuccess("This zone uses the standard prices now.");
      await form.reload();
    } catch (reason) {
      form.setError(reason instanceof Error ? reason.message : "The prices couldn’t be changed. Please try again.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <SettingsPage
      title={zoneId ? zone ? `Prices in ${zone.name}` : "Prices in this zone" : "Customer prices"}
      note={zoneId ? "What customers pay for delivery here" : "For everyone, unless a delivery zone has its own prices"}
      back={zoneId ? {href: `/delivery-zones/${encodeURIComponent(zoneId)}`, label: "Back to the zone"} : undefined}
      aside={form.saved && <ExampleCard values={form.values} />}
    >
      {zone && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-orange-200 bg-orange-50 p-4 sm:px-5">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-sm font-semibold text-slate-900">{usesStandard ? "This zone uses the standard prices" : "This zone has its own prices"}</p>
            <p className="mt-0.5 text-sm text-slate-700">{usesStandard ? "If you change something here, it gets its own prices." : "Changes to the standard prices don’t reach it."}</p>
          </div>
          {!usesStandard && writable && (
            <button type="button" disabled={resetting || form.saving} onClick={() => void resetToStandard()} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 text-sm font-semibold text-orange-800 transition-colors hover:bg-orange-100 disabled:opacity-60 ${focusRing}`}>
              {resetting && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Use standard prices
            </button>
          )}
        </section>
      )}
      {form.error && !form.changed && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{form.error}</p>}

      <SettingsFormBody form={form}>
        <SettingsCard title="Delivery">
          <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
            <NumberSetting form={form} name="baseDeliveryFeeCents" />
            <NumberSetting form={form} name="baseDistanceMiles" hint="After this, each mile costs extra." />
            <NumberSetting form={form} name="costPerMileCents" />
            <NumberSetting form={form} name="freeDeliveryMinimumCents" hint="Delivery is free for orders this big. A free delivery promotion replaces this while it shows." />
            {!zone && <NumberSetting form={form} name="maxRadiusMiles" hint="Customers can’t order from farther away." />}
          </div>
          {zone && <p className="text-sm text-slate-600">Stores here deliver up to {zone.maximumRouteMiles} miles. You can change that on the zone’s page.</p>}
          {!zoneId && <SwitchSetting form={form} name="firstOrderFreeDelivery" label="Free delivery on a customer’s first order" note="In every zone. LIA pays the fee, and the driver earns the same." />}
          <SwitchSetting form={form} name="peakSurchargeEnabled" label="It’s a busy time" note="Adds the extra below to every delivery fee until you turn it off." />
          <div className="sm:max-w-[calc(50%-0.5rem)]"><NumberSetting form={form} name="peakSurchargeCents" /></div>
        </SettingsCard>
        <SettingsCard title="Service fee and smallest order" columns>
          <NumberSetting form={form} name="serviceFeeRate" hint="Part of the price of the products" />
          <NumberSetting form={form} name="defaultMinimumOrderCents" hint="A store can have its own." />
          <NumberSetting form={form} name="minimumServiceFeeCents" />
          <NumberSetting form={form} name="maximumServiceFeeCents" />
        </SettingsCard>
        <SettingsCard title="Driver pay" note="Tips are always extra. LIA pays the free delivery amounts." columns>
          <NumberSetting form={form} name="driverMinimumPayCents" hint="When the customer pays for delivery" />
          <span className="hidden sm:block" />
          <NumberSetting form={form} name="freeDeliveryDriverIncentiveWithoutTipCents" />
          <NumberSetting form={form} name="freeDeliveryDriverIncentiveWithTipCents" />
        </SettingsCard>
        {!zoneId && (
          <SettingsCard title="Pickup" note="The same in every zone">
            <SwitchSetting form={form} name="pickupEnabled" label="Customers can pick up orders" note="Each store also chooses if it offers pickup." />
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
              <NumberSetting form={form} name="pickupMinimumOrderCents" />
              <NumberSetting form={form} name="pickupServiceFeeRate" />
              <NumberSetting form={form} name="pickupMinimumServiceFeeCents" />
              <NumberSetting form={form} name="pickupMaximumServiceFeeCents" />
              <NumberSetting form={form} name="pickupPreparationMinutes" />
              <NumberSetting form={form} name="pickupMaximumDistanceMiles" hint="In their own area, any distance is fine." />
            </div>
          </SettingsCard>
        )}
      </SettingsFormBody>
    </SettingsPage>
  );
}

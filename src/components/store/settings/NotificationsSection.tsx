"use client";

import {DeviceNotificationTestPanel} from "@/components/notification/DeviceNotificationTestPanel";
import {FormCard, SwitchField} from "@/components/store/StoreFormFields";
import {useStoreWording} from "@/hooks/useStoreWording";
import type {EditableSectionProps} from "./settingsSectionProps";

export function NotificationsSection({store, onChange}: EditableSectionProps) {
  const wording = useStoreWording();

  return (
    <div className="space-y-5">
      <FormCard title="Tell me about">
        <SwitchField label="Orders" description="New orders as they come in." checked={store.orderNotifications !== false} onChange={(orderNotifications) => onChange({orderNotifications})} />
        <SwitchField label="Payments" description="Payouts, transfers and payment updates." checked={store.paymentNotifications !== false} onChange={(paymentNotifications) => onChange({paymentNotifications})} />
        <SwitchField label={wording.stockNotificationsLabel} description={`${wording.stockNotificationsDescription}.`} checked={store.productStockNotifications !== false} onChange={(productStockNotifications) => onChange({productStockNotifications})} />
        <div className="border-t border-slate-100 pt-5">
          <SwitchField label="Push notifications" description="Alerts on your phone or computer, even when LIA is closed." checked={store.pushNotifications !== false} onChange={(pushNotifications) => onChange({pushNotifications})} />
        </div>
      </FormCard>
      <DeviceNotificationTestPanel description={`Receive new orders, ${wording.inventoryAlerts}, payout updates, and support messages on this device.`} />
    </div>
  );
}

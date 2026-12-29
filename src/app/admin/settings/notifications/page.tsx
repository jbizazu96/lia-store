import {SettingsPage} from "@/components/admin/settings/SettingsParts";
import {DeviceNotificationTestPanel} from "@/components/notification/DeviceNotificationTestPanel";

export default function AdminDeviceAlertsPage() {
  return (
    <SettingsPage title="Alerts on this device" note="Turn this on for each phone or computer you use.">
      <DeviceNotificationTestPanel description="Refunds, support requests, new applications, payments and problems, even when LIA is closed." />
    </SettingsPage>
  );
}

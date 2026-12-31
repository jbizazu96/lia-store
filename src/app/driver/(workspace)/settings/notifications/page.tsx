"use client";

import {AccountPage} from "@/components/driver/account/DriverAccountPage";
import {DeviceNotificationTestPanel} from "@/components/notification/DeviceNotificationTestPanel";

export default function DriverDeviceAlertsPage() {
  return (
    <AccountPage title="Alerts on this device">
      <DeviceNotificationTestPanel description="Get news about your pay and your documents even when this site is closed." />
    </AccountPage>
  );
}

import {StoreLogo} from "@/components/store/StoreBrand";
import {WorkspaceMobileBar, type WorkspaceMobileBarState} from "@/components/workspace/WorkspaceMobileBar";

interface StoreMobileBarProps extends WorkspaceMobileBarState {
  storeName: string;
  logoUrl?: string;
}

export function StoreMobileBar({storeName, logoUrl, ...bar}: StoreMobileBarProps) {
  return (
    <WorkspaceMobileBar
      {...bar}
      title={storeName}
      logo={<StoreLogo logoUrl={logoUrl} className="h-9 w-9 rounded-lg" />}
      notificationsHref="/store/notifications"
      menuId="store-sidebar"
    />
  );
}

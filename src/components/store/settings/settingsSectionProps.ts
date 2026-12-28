import type {StoreWorkspaceStore} from "@/services/store/storeWorkspaceClientService";
import type {StoreSettingsErrors} from "@/utils/storeSettings";

/** A section whose edits are saved from the settings page's save bar. */
export interface EditableSectionProps {
  store: StoreWorkspaceStore;
  onChange: (values: Partial<StoreWorkspaceStore>) => void;
  errors: StoreSettingsErrors;
}

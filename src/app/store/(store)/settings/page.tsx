"use client";

import dynamic from "next/dynamic";
import {useRouter, useSearchParams} from "next/navigation";
import {useCallback, useEffect, useRef, useState} from "react";
import {ChevronLeft} from "lucide-react";
import {SettingsMenu, settingsGroups, type SettingsSection} from "@/components/store/settings/SettingsMenu";
import {SettingsSaveBar} from "@/components/store/settings/SettingsSaveBar";
import {SettingsLoadError, SettingsLoading} from "@/components/store/settings/SettingsStates";
import {focusRing} from "@/components/store/StoreFormFields";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useStoreWording} from "@/hooks/useStoreWording";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import {auth} from "@/lib/firebase";
import {storeWorkspaceClientService, type StoreWorkspaceStore, type StoreWorkspaceUser} from "@/services/store/storeWorkspaceClientService";
import {copySection, defaultSchedule, SAVABLE_SECTIONS, scheduleToSave, sectionHasChanges, storeSettingsErrors, type SavableSettingsSection} from "@/utils/storeSettings";

const loading = () => <SettingsLoading label="Loading settings" />;
const ProfileSection = dynamic(() => import("@/components/store/settings/ProfileSection").then((module) => module.ProfileSection), {loading});
const BusinessSection = dynamic(() => import("@/components/store/settings/BusinessSection").then((module) => module.BusinessSection), {loading});
const StoreSchedule = dynamic(() => import("@/components/store/settings/StoreSchedule").then((module) => module.StoreSchedule), {loading});
const FulfillmentSection = dynamic(() => import("@/components/store/settings/FulfillmentSection").then((module) => module.FulfillmentSection), {loading});
const PaymentSection = dynamic(() => import("@/components/store/settings/PaymentSection").then((module) => module.PaymentSection), {loading});
const NotificationsSection = dynamic(() => import("@/components/store/settings/NotificationsSection").then((module) => module.NotificationsSection), {loading});
const SecuritySection = dynamic(() => import("@/components/store/settings/SecuritySection").then((module) => module.SecuritySection), {loading});
const SettingsActivitySection = dynamic(() => import("@/components/store/settings/SettingsActivitySection").then((module) => module.SettingsActivitySection), {loading});
const StoreStaffSection = dynamic(() => import("@/components/store/settings/StoreStaffSection").then((module) => module.StoreStaffSection), {loading});
const DangerSection = dynamic(() => import("@/components/store/settings/DangerSection").then((module) => module.DangerSection), {loading});
const AccountSupportForm = dynamic(() => import("@/components/support/AccountSupportForm").then((module) => module.AccountSupportForm), {loading});

const SAVE_MESSAGES: Record<SavableSettingsSection, string> = {
  profile: "Customers will see your updated details.",
  business: "Your updated business information will be saved.",
  schedule: "Customers will see your new opening hours.",
  fulfillment: "Your delivery and pickup choices will be updated.",
  notifications: "Your notification choices will be saved.",
};

export default function SettingsPage() {
  const wording = useStoreWording();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  /* Coming back from Stripe needs fresh data, not the cached copy. */
  const returnedFromStripe = useRef(searchParams.get("stripe") === "return");
  const contentRef = useRef<HTMLDivElement>(null);
  const [store, setStore] = useState<StoreWorkspaceStore | null>(null);
  const [savedStore, setSavedStore] = useState<StoreWorkspaceStore | null>(null);
  const [user, setUser] = useState<StoreWorkspaceUser | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  /*
    The address holds the open section, so links, refresh and Back all work.
    Without one, phones show the menu and larger screens show the profile.
  */
  const groups = settingsGroups(wording);
  const items = groups.flatMap((group) => group.items);
  const requested = items.find((item) => item.id === searchParams.get("section"));
  const active = requested ?? items[0];
  const savable = SAVABLE_SECTIONS.find((section) => section === active.id);
  const isDirty = Boolean(savable && store && savedStore && sectionHasChanges(savable, store, savedStore));
  const errors = savable && store && showErrors ? storeSettingsErrors(savable, store) : {};

  useUnsavedChanges(Boolean(store && savedStore && SAVABLE_SECTIONS.some((section) => sectionHasChanges(section, store, savedStore))));

  const load = useCallback(async () => {
    setLoadFailed(false);
    if (!auth.currentUser) {
      router.push("/login");
      return;
    }
    try {
      /* The callable verifies the signed-in owner before returning data. */
      const workspace = await storeWorkspaceClientService.getSettings(returnedFromStripe.current);
      const loaded = {...workspace.store, schedule: workspace.store.schedule?.length ? workspace.store.schedule : defaultSchedule()};
      setStore(loaded);
      setSavedStore(loaded);
      setUser(workspace.user);
    } catch (error) {
      console.error("Error fetching settings:", error);
      setLoadFailed(true);
    }
  }, [router]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const change = useCallback((values: Partial<StoreWorkspaceStore>) => {
    setStore((current) => current ? {...current, ...values} : current);
  }, []);

  const discard = async (title: string) => {
    const confirmed = await confirm({
      title,
      message: "Your changes in this section have not been saved.",
      confirmLabel: "Discard changes",
      cancelLabel: "Keep editing",
      destructive: true,
    });
    if (confirmed && savable && savedStore) setStore((current) => current ? copySection(current, savedStore, savable) : current);
    return confirmed;
  };

  const openSection = async (section: SettingsSection | null) => {
    if (saving || (section && section === requested?.id)) return;
    if (isDirty && section !== active.id && !await discard("Leave without saving?")) return;
    setShowErrors(false);
    setSaveError("");
    window.history.pushState(null, "", section ? `/store/settings?section=${section}` : "/store/settings");
    window.scrollTo({top: 0});
  };

  const save = async () => {
    if (!savable || !store || !auth.currentUser) return;
    setSaveError("");
    if (Object.keys(storeSettingsErrors(savable, store)).length > 0) {
      setShowErrors(true);
      setSaveError("Check the highlighted fields.");
      window.requestAnimationFrame(() => {
        const invalid = contentRef.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? contentRef.current?.querySelector<HTMLElement>("#schedule-error");
        invalid?.focus({preventScroll: true});
        invalid?.scrollIntoView({block: "center"});
      });
      return;
    }
    if (!await confirm({title: "Save changes?", message: SAVE_MESSAGES[savable], confirmLabel: "Save changes", cancelLabel: "Keep editing"})) return;

    setSaving(true);
    try {
      if (savable === "schedule") {
        const {schedule} = await storeWorkspaceClientService.saveSchedule(scheduleToSave(store.schedule));
        change({schedule});
        setSavedStore((current) => current ? {...current, schedule} : current);
      } else {
        /* The server checks and locates the address before saving it. */
        const workspace = await storeWorkspaceClientService.saveSettings(store, user ?? {}, savable);
        setStore((current) => current ? copySection(current, workspace.store, savable) : current);
        setSavedStore((current) => current ? copySection(current, workspace.store, savable) : current);
        if (savable === "profile") setUser(workspace.user);
      }
      setShowErrors(false);
      showSuccess(`${active.label} saved.`);
    } catch (error) {
      console.error("Error saving settings:", error);
      setSaveError(error instanceof Error ? error.message : "Your changes could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loadFailed) return <div className="mx-auto max-w-7xl"><SettingsLoadError message={`Your ${wording.business} settings could not be loaded.`} onRetry={() => void load()} /></div>;
  if (!store || !savedStore) return <PageContentSkeleton cards={2} rows={4} />;

  const editable = {store, onChange: change, errors};
  const sectionContent: Record<SettingsSection, () => React.ReactNode> = {
    profile: () => <ProfileSection {...editable} />,
    business: () => <BusinessSection {...editable} />,
    schedule: () => <StoreSchedule {...editable} />,
    fulfillment: () => <FulfillmentSection {...editable} />,
    payment: () => <PaymentSection store={store} onChange={change} />,
    notifications: () => <NotificationsSection {...editable} />,
    security: () => <SecuritySection />,
    activity: () => <SettingsActivitySection />,
    support: () => <AccountSupportForm accountLabel="store" />,
    users: () => <StoreStaffSection />,
    danger: () => <DangerSection />,
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <div className={requested ? "hidden lg:block" : ""}>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your {wording.business} and your account.</p>
      </div>

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className={`h-full ${requested ? "hidden lg:block" : ""}`}>
          <SettingsMenu groups={groups} active={active.id} onSelect={(section) => void openSection(section)} />
        </div>

        <div ref={contentRef} className={`min-w-0 max-w-3xl space-y-5 ${requested ? "" : "hidden lg:block"}`}>
          <div>
            <button type="button" onClick={() => void openSection(null)} className={`-ml-1 mb-3 inline-flex h-10 items-center gap-1 rounded-lg pr-2 text-sm font-semibold text-slate-600 hover:text-slate-900 lg:hidden ${focusRing}`}><ChevronLeft aria-hidden="true" className="h-5 w-5" /> Settings</button>
            <h3 className="text-xl font-bold tracking-tight text-slate-900">{active.label}</h3>
            <p className="mt-1 text-sm text-slate-500">{active.description}</p>
          </div>
          <fieldset key={active.id} disabled={saving} className="min-w-0">{sectionContent[active.id]()}</fieldset>
          {isDirty && <SettingsSaveBar error={saveError} saving={saving} onDiscard={() => void discard("Discard changes?").then((confirmed) => {if (confirmed) {setShowErrors(false); setSaveError("");}})} onSave={() => void save()} />}
        </div>
      </div>
    </div>
  );
}

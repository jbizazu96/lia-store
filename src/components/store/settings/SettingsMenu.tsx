import {Bell, Building2, ChevronRight, Clock, CreditCard, Headphones, History, Shield, ShoppingBag, Store, Trash2, Users, type LucideIcon} from "lucide-react";
import type {StoreWording} from "@/config/storeWording";

export type SettingsSection =
  | "profile" | "business" | "schedule" | "fulfillment" | "payment" | "notifications"
  | "security" | "activity" | "support" | "users" | "danger";

interface SettingsMenuItem {
  id: SettingsSection;
  label: string;
  description: string;
  icon: LucideIcon;
}

export function settingsGroups(wording: StoreWording): Array<{title: string; items: SettingsMenuItem[]}> {
  return [
    {title: `Your ${wording.business}`, items: [
      {id: "profile", label: `${wording.Business} profile`, description: "Photos, contact details and address", icon: Store},
      {id: "schedule", label: "Opening hours", description: "When customers can order", icon: Clock},
      {id: "fulfillment", label: "Delivery & pickup", description: "Pickup and scheduled orders", icon: ShoppingBag},
    ]},
    {title: "Business", items: [
      {id: "business", label: "Business info", description: "Legal details and LIA agreement", icon: Building2},
      {id: "payment", label: "Payments & payouts", description: "Your Stripe account", icon: CreditCard},
      {id: "users", label: "Staff accounts", description: "Who can help run orders", icon: Users},
    ]},
    {title: "Account", items: [
      {id: "notifications", label: "Notifications", description: "What LIA tells you about", icon: Bell},
      {id: "security", label: "Security", description: "Your password and sign-in", icon: Shield},
      {id: "activity", label: "Recent changes", description: "The last 25 settings updates", icon: History},
      {id: "support", label: "LIA Support", description: "Send us a question", icon: Headphones},
      {id: "danger", label: "Delete account", description: `Close your ${wording.business} on LIA`, icon: Trash2},
    ]},
  ];
}

interface SettingsMenuProps {
  groups: ReturnType<typeof settingsGroups>;
  active: SettingsSection;
  onSelect: (section: SettingsSection) => void;
}

/** Full-width list on phones, side menu on larger screens. */
export function SettingsMenu({groups, active, onSelect}: SettingsMenuProps) {
  return (
    <nav aria-label="Settings" className="space-y-5 lg:sticky lg:top-8 lg:space-y-0 lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white lg:p-3">
      {groups.map((group) => (
        <div key={group.title} className="lg:pt-3 lg:first:pt-0">
          <h3 className="px-1 pb-2 text-xs font-medium text-slate-500 lg:px-3 lg:pb-1.5">{group.title}</h3>
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white p-1.5 lg:divide-y-0 lg:rounded-none lg:border-0 lg:p-0">
            {group.items.map((item) => {
              const isActive = item.id === active;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => onSelect(item.id)}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 lg:py-2.5 ${isActive ? "text-slate-900 lg:bg-orange-50 lg:text-orange-800" : "text-slate-900 hover:bg-slate-50 lg:text-slate-600 lg:hover:text-slate-900"}`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600 lg:h-auto lg:w-auto lg:bg-transparent ${isActive ? "" : "lg:text-slate-400"}`}>
                      <item.icon aria-hidden="true" className="h-5 w-5 lg:h-[18px] lg:w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold lg:font-medium">{item.label}</span>
                      <span className="mt-0.5 block text-xs font-normal text-slate-500 lg:hidden">{item.description}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 lg:hidden" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

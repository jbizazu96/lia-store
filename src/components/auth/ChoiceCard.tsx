import {ChevronRight, type LucideIcon} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

interface ChoiceCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
}

/** One large tappable option in the register steps. */
export function ChoiceCard({icon: Icon, title, description, onClick}: ChoiceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-4 rounded-2xl border border-slate-300 bg-white p-4 text-left transition-colors hover:border-orange-500 hover:bg-orange-50 ${focusRing}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700 transition-colors group-hover:bg-orange-600 group-hover:text-white">
        <Icon aria-hidden="true" className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="mt-0.5 block text-sm text-slate-500">{description}</span>
      </span>
      <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-orange-700" />
    </button>
  );
}

"use client";

import Link from "next/link";
import {
  AlertCircle,
  type LucideIcon,
  PackageOpen,
  RefreshCw,
  SearchX,
  ShoppingBag,
  WifiOff,
} from "lucide-react";
import {mainButton} from "@/components/customer/ui/Dialog";

type CustomerPageStateKind = "empty" | "error" | "offline" | "search-empty";

interface CustomerPageStateProps {
  kind: CustomerPageStateKind;
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  icon?: LucideIcon;
  compact?: boolean;
}

const defaultIcons: Record<CustomerPageStateKind, LucideIcon> = {
  empty: PackageOpen,
  error: AlertCircle,
  offline: WifiOff,
  "search-empty": SearchX,
};

/* Shared customer-facing empty, failed, offline, and no-results treatment. */
export function CustomerPageState({
  kind,
  title,
  description,
  action,
  icon: Icon = defaultIcons[kind],
  compact = false,
}: CustomerPageStateProps) {
  return (
    <section
      className={
        "mx-auto flex max-w-sm flex-col items-center px-6 text-center " +
        (compact ? "py-10" : "min-h-[52vh] justify-center py-16")
      }
    >
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-700">
        <Icon className="h-8 w-8" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-2 text-[15px] leading-6 text-slate-600">{description}</p>

      {action && (
        action.href ? (
          <Link
            href={action.href}
            className={`${mainButton} mt-5 gap-2`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {action.label}
          </Link>
        ) : (
          <button
            type="button"
            onClick={action.onClick}
            className={`${mainButton} mt-5 gap-2`}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {action.label}
          </button>
        )
      )}
    </section>
  );
}

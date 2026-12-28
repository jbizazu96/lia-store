"use client";
import {useStoreWording} from "@/hooks/useStoreWording";

/*
|--------------------------------------------------------------------------
| Store Dashboard Page
|--------------------------------------------------------------------------
|
| Dashboard data is loaded through useStoreDashboard.
|
| This page handles:
|
| - Authentication redirects
| - Store setup redirects
| - Loading and error states
| - Rendering dashboard UI
|
*/

import {
  useEffect,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {AlertCircle} from "lucide-react";

import {
  useStoreDashboard,
} from "@/hooks/useStoreDashboard";

import {
  PageContentSkeleton,
} from "@/components/ui/PageContentSkeleton";

import {StoreDashboardView} from "@/components/store/dashboard/StoreDashboardView";

/*
|--------------------------------------------------------------------------
| Page
|--------------------------------------------------------------------------
*/

export default function DashboardPage() {
  const wording = useStoreWording();
  const router =
    useRouter();

  const {
    data,
    loading,
    error,
    isAuthenticated,
    needsStoreSetup,
    refreshDashboard,
  } = useStoreDashboard();

  /*
  |--------------------------------------------------------------------------
  | Redirects
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (needsStoreSetup) {
      router.replace(
        "/store/onboarding/owner"
      );
    }
  }, [
    loading,
    isAuthenticated,
    needsStoreSetup,
    router,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return <PageContentSkeleton />;
  }

  /*
  |--------------------------------------------------------------------------
  | Redirect State
  |--------------------------------------------------------------------------
  */

  if (
    !isAuthenticated ||
    needsStoreSetup
  ) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | Error
  |--------------------------------------------------------------------------
  */

  if (
    error ||
    !data
  ) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
        <AlertCircle className="mx-auto mb-4 h-16 w-16 text-gray-300" />

        <p className="text-lg text-gray-500">
          {error ??
            "Dashboard data is unavailable."}
        </p>

        <button
          type="button"
          onClick={() =>
            refreshDashboard()
          }
          className="mt-4 rounded-xl bg-orange-500 px-6 py-2 font-semibold text-white transition hover:bg-orange-600"
        >
          Try Again
        </button>
      </div>
    );
  }

  return <StoreDashboardView data={data} wording={wording} />;
}

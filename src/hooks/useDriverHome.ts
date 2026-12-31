import {useCallback, useEffect, useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {useDriverSummary} from "@/hooks/useDriverSummary";
import {driverWorkspaceClientService, lastDriverPage} from "@/services/driver/driverWorkspaceClientService";
import type {DriverPayment} from "@/types/driverWorkspace";

/** Everything on the driver's Home. Shows what it showed last while it loads again. */
export function useDriverHome() {
  const {user} = useAuth();
  const {summary, failed, load} = useDriverSummary();
  const [payments, setPayments] = useState<DriverPayment[] | null>(null);
  const [paymentsFailed, setPaymentsFailed] = useState(false);

  const loadPayments = useCallback(() => {
    setPaymentsFailed(false);
    setPayments((shown) => shown ?? lastDriverPage.payments()?.payments ?? null);
    void driverWorkspaceClientService.getPayments().then((page) => setPayments(page.payments)).catch(() => setPaymentsFailed(true));
  }, []);

  useEffect(() => {
    if (user) queueMicrotask(loadPayments);
  }, [loadPayments, user]);

  return {
    summary,
    payments,
    failed,
    paymentsFailed,
    reload: () => {
      void load();
      loadPayments();
    },
  };
}

"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {AnimatePresence} from "framer-motion";
import {ChevronRight, CircleHelp, CreditCard, History, type LucideIcon} from "lucide-react";
import {HelpDialog} from "@/components/customer/orders/HelpDialog";
import {RefundDialog} from "@/components/customer/orders/RefundDialog";
import {Dialog, mainButton} from "@/components/customer/ui/Dialog";
import {SupportHistory} from "@/components/support/SupportChat";
import {useLoad} from "@/hooks/useLoad";
import {orderSupportClientService} from "@/services/order/orderSupportClientService";
import {refundClaimClientService} from "@/services/refund/refundClaimClientService";
import type {Order} from "@/types/order";
import {canRequestRefund, refundHeadline, type RefundClaim} from "../../../../shared/order/customerOrder";

interface HelpRowProps {
  icon: LucideIcon;
  title: string;
  detail: string;
  /* Something the customer waits for has come. */
  news?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function HelpRow({icon: Icon, title, detail, news = false, disabled = false, onClick}: HelpRowProps) {
  return (
    <li>
      <button type="button" disabled={disabled} onClick={onClick} className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-3.5 rounded-xl px-2 py-3.5 text-left outline-none transition enabled:hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-orange-600">
        <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${news ? "bg-orange-700 text-white" : "bg-stone-100"}`}><Icon className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold leading-5">{title}</span><span className={`mt-0.5 block text-sm leading-5 ${news ? "font-semibold text-orange-800" : "text-slate-600"}`}>{detail}</span></span>
        <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:text-slate-900" aria-hidden="true" />
      </button>
    </li>
  );
}

const NOT_LOADED = "This didn't load. Try again";

/** Everything about help with an order, without leaving it. */
export function OrderHelp({order}: {order: Order}) {
  const router = useRouter();
  const [open, setOpen] = useState<"help" | "refund" | "history" | null>(null);
  const ended = canRequestRefund(order);
  const help = useLoad(`help-${order.id}`, async () => (await orderSupportClientService.getCustomer(order.id)).request);
  const refund = useLoad(ended ? `refund-${order.id}` : "", async () => (await refundClaimClientService.get(order.id)).claim as RefundClaim | null);
  const close = () => setOpen(null);
  const answered = Boolean(help.data?.adminResponse);
  /* The server doesn't take help requests for cancelled orders. An earlier one can still be read. */
  const mayAsk = order.status !== "cancelled" || Boolean(help.data);

  return (
    <section aria-labelledby="order-help" className="rounded-2xl border border-slate-200 p-5 sm:p-6">
      <h2 id="order-help" className="text-lg font-bold tracking-tight sm:text-xl">Need help?</h2>
      <ul className="mt-2 divide-y divide-slate-200/70">
        {mayAsk && (
          <HelpRow
            icon={CircleHelp}
            title={help.data ? "Your request" : "Get help with this order"}
            detail={help.failed ? NOT_LOADED : help.data ? answered ? "LIA answered you" : "Waiting for LIA" : "Late, missing items or something else"}
            news={answered}
            disabled={help.data === undefined && !help.failed}
            onClick={() => help.failed ? void help.reload() : setOpen("help")}
          />
        )}
        {ended && (
          <HelpRow
            icon={CreditCard}
            title={refund.data ? "Your refund request" : "Ask for a refund"}
            detail={refund.failed ? NOT_LOADED : refund.data ? refundHeadline(refund.data) : "LIA checks every request"}
            disabled={refund.data === undefined && !refund.failed}
            onClick={() => refund.failed ? void refund.reload() : setOpen("refund")}
          />
        )}
        <HelpRow icon={History} title="Support history" detail="Earlier conversations with LIA" onClick={() => setOpen("history")} />
      </ul>
      <AnimatePresence>
        {open === "help" && help.data !== undefined && <HelpDialog key="help" orderId={order.id} request={help.data} onSent={help.reload} onClose={close} />}
        {open === "refund" && refund.data !== undefined && <RefundDialog key="refund" order={order} claim={refund.data} onSent={refund.reload} onClose={close} />}
        {open === "history" && (
          <Dialog key="history" title="Support history" onClose={close} buttons={<button type="button" onClick={() => router.push("/contact-support")} className={`${mainButton} w-full`}>Chat with LIA Support</button>}>
            <div className="mt-5"><SupportHistory onNew={() => router.push("/contact-support")} /></div>
          </Dialog>
        )}
      </AnimatePresence>
    </section>
  );
}

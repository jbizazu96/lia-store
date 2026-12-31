import {MapPin, MessageSquareText, Phone, ShoppingBag, Truck, type LucideIcon} from "lucide-react";
import type {ReactNode} from "react";
import type {Order} from "@/types/order";

function Detail({icon: Icon, label, children}: {icon: LucideIcon; label: string; children: ReactNode}) {
  return (
    <div className="flex items-start gap-3">
      <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm text-slate-800">{children}</dd>
      </div>
    </div>
  );
}

export function CustomerInfo({order, business}: {order: Order; business: string}) {
  const {customer} = order;
  const isPickup = order.fulfillmentType === "pickup";
  const driver = order.delivery?.driverName || order.shipday?.driverName;
  const note = isPickup ? order.pickup?.customerInstructions : order.delivery?.instructions;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <h3 className="text-base font-semibold text-slate-900">Customer</h3>
      <div className="mt-4 flex items-center gap-3">
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 font-semibold uppercase text-orange-700">
          {customer.name.trim().charAt(0) || "C"}
        </span>
        <p className="min-w-0 break-words font-semibold text-slate-900">{customer.name}</p>
      </div>
      <dl className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
        {customer.phone && (
          <Detail icon={Phone} label="Phone">
            <a href={`tel:${customer.phone}`} className="rounded font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500">{customer.phone}</a>
          </Detail>
        )}
        {isPickup
          ? <Detail icon={ShoppingBag} label="Pickup">Customer collects at the {business}</Detail>
          : customer.address && <Detail icon={MapPin} label="Delivery address">{customer.address}</Detail>}
        {note && <Detail icon={MessageSquareText} label={isPickup ? "Customer note" : "Delivery instructions"}>{note}</Detail>}
        {!isPickup && driver && <Detail icon={Truck} label="Driver">{driver}</Detail>}
      </dl>
    </section>
  );
}

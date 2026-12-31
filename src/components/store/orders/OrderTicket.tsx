/* eslint-disable @next/next/no-img-element -- the printed logo must be loaded before the print window opens */
import {QRCodeSVG} from "qrcode.react";
import {orderCodeLink} from "@/config/customerApp";
import type {Order, OrderItem} from "@/types/order";
import {displayOrderNumber} from "@/utils/orderDisplay";
import {
  shortOrderNumber,
  ticketCustomerName,
  ticketItemCount,
  ticketItemSize,
  ticketPaidAt,
  ticketTime,
  type TicketPaper,
} from "@/utils/orderTicket";
import {formatProductName} from "@/utils/productDisplay";

interface OrderTicketProps {
  order: Order;
  paper: TicketPaper;
}

/* Receipt printers leave about 4 to 5 mm empty on each side. */
const RECEIPT = {
  "80mm": {page: "w-[80mm] px-[4mm]", logo: 74, qr: 80, name: "text-[44px]", title: "text-[19px]", item: "text-[15px]", small: "text-[13px]", tiny: "text-[11.5px]"},
  "58mm": {page: "w-[58mm] px-[5mm]", logo: 60, qr: 84, name: "text-[34px]", title: "text-[16px]", item: "text-[13px]", small: "text-[12px]", tiny: "text-[10.5px]"},
};

function CheckBox({size}: {size: number}) {
  return <span className="shrink-0 rounded-[2px] border-[1.5px] border-black" style={{width: size, height: size}} />;
}

function ItemDetails({item, small, size}: {item: OrderItem; small: string; size?: string}) {
  return (
    <>
      {size && <p className={small}>{size}</p>}
      {item.choices?.map((choice, index) => <p key={`${choice.name}-${index}`} className={small}>+ {choice.name}</p>)}
      {item.specialInstructions && <p className={`mt-1 w-fit max-w-full border border-black px-1.5 py-1 font-bold ${small}`}>Note: {item.specialInstructions}</p>}
    </>
  );
}

const itemKey = (item: OrderItem, index: number) => item.lineId ?? `${item.id}-${index}`;
const CODE_HELP = "Scan to see its status, get help or order again.";
const line = "border-t border-dashed border-black";

/** The paper that goes in the bag. Black and white only, for receipt printers. */
export function OrderTicket({order, paper}: OrderTicketProps) {
  const pickup = order.fulfillmentType === "pickup";
  const driver = order.delivery?.driverName || order.shipday?.driverName;
  const name = ticketCustomerName(order.customer?.name);
  const number = displayOrderNumber(order.orderNumber);
  const link = orderCodeLink(order.id, window.location);
  const paid = `Paid ${ticketPaidAt(order.payment?.paidAt ?? order.createdAt)}`;
  const title = pickup ? "PICKUP" : "DELIVERY";

  if (paper === "letter") {
    return (
      <div className="text-[15px] leading-snug text-black [print-color-adjust:exact]">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-4">
              <img src="/brand/lia-logo-black.png" alt="LIA" width={106} height={62} className="shrink-0" />
              <p className="min-w-0 text-[21px] font-bold break-words">{order.store?.name}</p>
            </div>
            <p className="mt-3 w-fit bg-black px-4 py-1 text-[19px] font-bold tracking-wider text-white">{title}</p>
            <p className="mt-2 text-[64px] leading-[1.1] font-extrabold tracking-tight break-words">{name}</p>
            <p className="mt-1 text-[26px] font-bold">Order {shortOrderNumber(number)}</p>
            {!pickup && (
              <p className="mt-1 flex items-end gap-2 text-[18px]">
                Driver {driver ? <strong>{driver}</strong> : <span className="mb-1 w-56 border-b border-black" />}
              </p>
            )}
            <p className="mt-0.5 text-[17px] font-medium">{ticketTime(order)}</p>
          </div>
          <div className="w-[164px] shrink-0 text-center">
            <QRCodeSVG value={link} size={144} className="mx-auto" />
            <p className="mt-2 font-bold">See your order in LIA</p>
            <p className="text-[13px]">{CODE_HELP}</p>
          </div>
        </div>
        <ul className="mt-6 border-t-2 border-black">
          {order.items.map((item, index) => (
            <li key={itemKey(item, index)} className="flex break-inside-avoid items-start gap-4 border-b border-black py-3">
              <CheckBox size={24} />
              <span className="w-[50px] shrink-0 text-[21px] leading-6 font-bold">{item.quantity || 1}×</span>
              <div className="min-w-0 flex-1 break-words">
                <p className="text-[19px] leading-6 font-bold">{formatProductName(item.name || "Unnamed Item")}</p>
                <ItemDetails item={item} small="text-[15px]" />
              </div>
              <span className="shrink-0 text-[16px] leading-6">{ticketItemSize(item)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex break-inside-avoid items-end justify-between">
          <p className="text-[20px] font-bold">{ticketItemCount(order.items)}</p>
          <p className="flex items-end gap-2 text-[17px]">Number of bags <span className="w-20 border-b border-black" /></p>
        </div>
        <div className={`mt-16 flex break-inside-avoid justify-between gap-6 pt-3 ${line}`}>
          <div>
            <p className="text-[17px] font-bold">Thank you for your order!</p>
            <p>Your receipt with prices comes by email.</p>
          </div>
          <div className="text-right">
            <p>{paid}</p>
            <p>{number}</p>
          </div>
        </div>
      </div>
    );
  }

  const {page, logo, qr, ...text} = RECEIPT[paper];
  const narrow = paper === "58mm";

  return (
    <div className={`bg-white py-[4mm] leading-snug text-black [print-color-adjust:exact] ${page}`}>
      <img src="/brand/lia-logo-black.png" alt="LIA" width={logo} height={Math.round(logo * 350 / 600)} className="mx-auto" />
      <p className={`mt-1 text-center font-bold break-words ${text.item}`}>{order.store?.name}</p>
      <p className={`mt-2 bg-black py-1.5 text-center font-bold tracking-wider text-white ${text.title}`}>{title}</p>
      {/* A long name gets smaller letters instead of breaking in the middle. */}
      <p className={`mt-2 text-center leading-[1.1] font-extrabold tracking-tight break-words ${name.length > 11 ? "text-[26px]" : text.name}`}>{name}</p>
      <p className={`mt-1 text-center font-bold ${text.title}`}>Order {shortOrderNumber(number)}</p>
      <p className={`mt-0.5 text-center font-semibold ${text.small}`}>{ticketTime(order)}</p>
      {!pickup && (
        <p className={`mt-2 flex items-end gap-2 rounded-[3px] border border-black px-2 py-1.5 ${text.item}`}>
          Driver {driver ? <strong className="min-w-0 break-words">{driver}</strong> : <span className="flex-1 border-b border-black" />}
        </p>
      )}
      <ul className={`mt-3 space-y-2.5 py-3 ${line}`}>
        {order.items.map((item, index) => (
          <li key={itemKey(item, index)} className={`flex break-inside-avoid items-start ${narrow ? "gap-1.5" : "gap-2"}`}>
            <span className="flex h-[1.375em] items-center"><CheckBox size={14} /></span>
            <span className={`shrink-0 font-bold ${text.item} ${narrow ? "min-w-6" : "min-w-7"}`}>{item.quantity || 1}×</span>
            <div className="min-w-0 flex-1 break-words">
              <p className={`font-bold ${text.item}`}>{formatProductName(item.name || "Unnamed Item")}</p>
              <ItemDetails item={item} small={text.small} size={ticketItemSize(item)} />
            </div>
          </li>
        ))}
      </ul>
      <div className={`py-3 text-center ${line}`}>
        <p className={`font-bold ${text.item}`}>{ticketItemCount(order.items)}</p>
        <p className={`mt-2 flex items-end justify-center gap-1.5 ${text.small}`}>Number of bags <span className="w-11 border-b border-black" /></p>
      </div>
      <div className={`flex items-center gap-3 py-3 ${line} ${narrow ? "flex-col text-center" : ""}`}>
        <QRCodeSVG value={link} size={qr} className="shrink-0" />
        <div className={text.tiny}>
          <p className={`font-bold ${text.small}`}>See your order in LIA</p>
          <p>{CODE_HELP}</p>
        </div>
      </div>
      <div className={`pt-3 text-center ${text.tiny} ${line}`}>
        <p className={`font-bold ${text.small}`}>Thank you for your order!</p>
        <p>Your receipt with prices comes by email.</p>
        <p className="mt-2">{paid}</p>
        <p className="break-all">{number}</p>
      </div>
    </div>
  );
}

import {CheckCircle, CircleOff} from "lucide-react";

export const ZONE_STATUS = {
  on: {label: "On", color: "bg-green-100 text-green-800", icon: CheckCircle},
  off: {label: "Off", color: "bg-slate-200 text-slate-800", icon: CircleOff},
};

export function ZoneStatusBadge({active}: {active: boolean}) {
  const {label, color} = ZONE_STATUS[active ? "on" : "off"];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{label}</span>;
}

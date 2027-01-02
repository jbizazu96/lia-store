"use client";

import {useEffect, useId, useMemo, useState, type FormEvent, type InputHTMLAttributes} from "react";
import {House, Trash2} from "lucide-react";
import {Dialog, mainButton, quietButton} from "@/components/customer/ui/Dialog";
import {StreetMap, type MapPin} from "@/components/customer/ui/StreetMap";
import {UsStateSelect} from "@/components/ui/UsStateSelect";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import {hasValidRouteCoordinates} from "@/services/delivery/routing";
import {isStoreCustomerVisible} from "@/services/store/storeAvailability";
import {storeService} from "@/services/store/storeService";
import {customerProfileClientService, type CustomerProfileAddress} from "@/services/user/customerProfileClientService";

const MOST_STORES = 12;
const ZIP = /^\d{5}(-\d{4})?$/;
const field = "h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition focus:border-orange-600 focus:ring-2 focus:ring-orange-600/25";

interface AddressDialogProps {
  address: CustomerProfileAddress | null;
  startsEditing: boolean;
  onClose: () => void;
  onChange: (address: CustomerProfileAddress | null) => void;
}

const asForm = (address: CustomerProfileAddress | null) => ({
  street: address?.street ?? "",
  city: address?.city ?? "",
  state: address?.state ?? "",
  zip: address?.zip ?? "",
});

function Field({label, value, onValue, ...input}: {label: string; value: string; onValue: (value: string) => void} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-900">{label}</label>
      <input {...input} id={id} type="text" value={value} onChange={(event) => onValue(event.target.value)} className={field} />
    </div>
  );
}

/** Without an address, the map shows where LIA's stores are. */
function useStorePins(wanted: boolean): MapPin[] {
  const [pins, setPins] = useState<MapPin[]>([]);
  useEffect(() => {
    if (!wanted) return;
    let active = true;
    storeService.getStoresPage(null, 40)
      .then(({stores}) => {
        if (active) setPins(stores.filter((store) => isStoreCustomerVisible(store) && hasValidRouteCoordinates(store)).slice(0, MOST_STORES).map(({latitude, longitude}) => ({kind: "store", latitude, longitude})));
      })
      .catch((error) => console.warn("Unable to show the stores on the map:", error));
    return () => {
      active = false;
    };
  }, [wanted]);
  return pins;
}

/** Where orders go: the place on the map, and the form to add or change it. */
export function AddressDialog({address, startsEditing, onClose, onChange}: AddressDialogProps) {
  const {confirm} = useConfirmation();
  const formId = useId();
  const [editing, setEditing] = useState(!address || startsEditing);
  const [form, setForm] = useState(() => asForm(address));
  const [busy, setBusy] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [problem, setProblem] = useState("");
  const set = (name: keyof typeof form) => (value: string) => setForm((current) => ({...current, [name]: value}));

  const edited = editing && JSON.stringify(form) !== JSON.stringify(asForm(address));
  useUnsavedChanges(edited);

  const storePins = useStorePins(!address);
  const pins = useMemo<MapPin[]>(() => address ? [{kind: "home", latitude: address.latitude, longitude: address.longitude}] : storePins, [address, storePins]);

  const leaveForm = async (leave: () => void) => {
    if (busy) return;
    if (edited && !await confirm({title: "Leave without saving?", message: "The address you typed isn't saved yet.", confirmLabel: "Leave", cancelLabel: "Keep typing", destructive: true})) return;
    leave();
  };
  const close = () => void leaveForm(onClose);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const typed = {street: form.street.trim(), city: form.city.trim(), state: form.state, zip: form.zip.trim()};
    if (!typed.street || !typed.city || !typed.state || !typed.zip) return setProblem("Please fill in the street, city, state and ZIP code.");
    if (!ZIP.test(typed.zip)) return setProblem("A ZIP code has 5 numbers.");
    setBusy(true);
    setProblem("");
    try {
      const saved = await customerProfileClientService.saveDefaultAddress(typed);
      onChange(saved);
      setForm(asForm(saved));
      setEditing(false);
      setJustSaved(true);
    } catch (error) {
      console.error("Unable to save the address:", error);
      setProblem("We couldn't save this address. Please check it and try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!await confirm({title: "Remove this address?", message: "You won't see delivery times and prices until you add another one.", confirmLabel: "Remove", cancelLabel: "Keep it", destructive: true})) return;
    setBusy(true);
    setProblem("");
    try {
      await customerProfileClientService.deleteDefaultAddress();
      onChange(null);
      setForm(asForm(null));
      setJustSaved(false);
      setEditing(true);
    } catch (error) {
      console.error("Unable to remove the address:", error);
      setProblem("We couldn't remove this address. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const edit = () => {
    setProblem("");
    setForm(asForm(address));
    setEditing(true);
  };

  return (
    <Dialog
      title={editing ? address ? "Change your address" : "Where should we deliver?" : justSaved ? "Is the pin in the right place?" : "Delivering to"}
      onClose={close}
      top={<StreetMap pins={pins} className="h-44 sm:h-56" />}
      buttons={editing ? (
        <>
          {address && <button type="button" disabled={busy} onClick={() => void leaveForm(() => setEditing(false))} className={quietButton}>Back</button>}
          <button type="submit" form={formId} disabled={busy} className={`${mainButton} ${address ? "" : "sm:flex-1"}`}>{busy ? "Saving…" : "Save address"}</button>
        </>
      ) : (
        <>
          <button type="button" disabled={busy} onClick={edit} className={quietButton}>Change address</button>
          <button type="button" disabled={busy} onClick={onClose} className={mainButton}>{justSaved ? "Yes, looks right" : "Done"}</button>
        </>
      )}
    >
      {editing ? (
        <form id={formId} onSubmit={(event) => void save(event)} noValidate className="mt-1">
          <p className="text-[15px] leading-6 text-slate-600">We use it to show delivery times and prices.</p>
          <div className="mt-5 space-y-4">
            <Field label="Street and number" value={form.street} onValue={set("street")} placeholder="123 Main St, Apt 4" autoComplete="street-address" disabled={busy} />
            <Field label="City" value={form.city} onValue={set("city")} autoComplete="address-level2" disabled={busy} />
            <div className="grid grid-cols-[1.4fr_1fr] gap-3">
              <div>
                <label htmlFor={`${formId}-state`} className="mb-1.5 block text-sm font-semibold text-slate-900">State</label>
                <UsStateSelect id={`${formId}-state`} value={form.state} onChange={set("state")} placeholder="Choose" autoComplete="address-level1" disabled={busy} className={field} />
              </div>
              <Field label="ZIP code" value={form.zip} onValue={set("zip")} autoComplete="postal-code" inputMode="numeric" maxLength={10} disabled={busy} />
            </div>
          </div>
        </form>
      ) : address && (
        <>
          {justSaved && <p className="mt-1 text-[15px] leading-6 text-slate-600">Your address is saved. If the pin is wrong, check the street and number.</p>}
          <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-slate-200 p-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-700"><House className="h-5 w-5" aria-hidden="true" /></span>
            <p className="min-w-0 flex-1 text-[15px] leading-5"><b className="block font-semibold">{address.street}</b><span className="text-slate-600">{address.city}, {address.state} {address.zip}</span></p>
            <button type="button" disabled={busy} onClick={() => void remove()} aria-label="Remove this address" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 outline-none transition hover:bg-stone-100 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-orange-600"><Trash2 className="h-[18px] w-[18px]" /></button>
          </div>
        </>
      )}
      {problem && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{problem}</p>}
    </Dialog>
  );
}

"use client";

import {useRef, useState, type FormEvent, type ReactNode} from "react";
import {Camera} from "lucide-react";
import {FormCard, FormField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {UsStateSelect} from "@/components/ui/UsStateSelect";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useSaveDriverProfile} from "@/hooks/useSaveDriverProfile";
import {auth} from "@/lib/firebase";
import {driverImageService} from "@/services/driver/driverImageService";
import type {DriverProfile} from "@/types/driverWorkspace";
import {formatPhoneNumber} from "@/utils/phone";

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  hint?: string;
  input?: React.InputHTMLAttributes<HTMLInputElement>;
}

function TextField({id, label, value, onChange, optional, hint, input}: TextFieldProps) {
  return (
    <FormField id={id} label={label} optional={optional} hint={hint}>
      {(control) => <input {...control} {...input} required={!optional} value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} />}
    </FormField>
  );
}

function StateField({id, label, value, onChange}: {id: string; label: string; value: string; onChange: (value: string) => void}) {
  return (
    <FormField id={id} label={label}>
      {(control) => <UsStateSelect {...control} required value={value} onChange={onChange} className={inputClass} />}
    </FormField>
  );
}

function SaveForm({saving, error, onSave, children}: {saving: boolean; error: string; onSave: () => void; children: ReactNode}) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave();
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {children}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      <button type="submit" disabled={saving} className={`h-12 w-full rounded-xl bg-orange-600 px-6 font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:w-auto ${focusRing}`}>{saving ? "Saving…" : "Save"}</button>
    </form>
  );
}

const pairClass = "grid gap-5 sm:grid-cols-2";

function PhotoCard() {
  const {showSuccess} = useSuccessToast();
  const input = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file: File) => {
    const user = auth.currentUser;
    if (!user) return;
    setSending(true);
    setError("");
    try {
      await driverImageService.uploadOriginalImage({driverId: user.uid, field: "profile-photo", file});
      showSuccess("Your new photo was sent.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The photo could not be sent. Please try again.");
    }
    setSending(false);
    if (input.current) input.current.value = "";
  };

  return (
    <FormCard title="Your photo" description="A clear photo of your face.">
      <input ref={input} type="file" aria-label="Your photo" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(event) => {const file = event.target.files?.[0]; if (file) void upload(file);}} />
      <button type="button" disabled={sending} onClick={() => input.current?.click()} className={`inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}><Camera aria-hidden="true" className="h-4 w-4" /> {sending ? "Sending…" : "Change photo"}</button>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
    </FormCard>
  );
}

export function DetailsForm({profile}: {profile: DriverProfile}) {
  const {saving, error, save} = useSaveDriverProfile(profile);
  const [form, setForm] = useState({firstName: profile.firstName, middleName: profile.middleName, lastName: profile.lastName, phone: profile.phone});
  const [phoneError, setPhoneError] = useState("");
  const submit = () => {
    const complete = form.phone.replace(/\D/g, "").length === 10;
    setPhoneError(complete ? "" : "Enter all 10 digits.");
    if (complete) void save(form);
  };

  return (
    <>
      <SaveForm saving={saving} error={error} onSave={submit}>
        <FormCard title="Name and phone">
          <div className={pairClass}>
            <TextField id="first-name" label="First name" value={form.firstName} onChange={(firstName) => setForm({...form, firstName})} input={{autoComplete: "given-name"}} />
            <TextField id="last-name" label="Last name" value={form.lastName} onChange={(lastName) => setForm({...form, lastName})} input={{autoComplete: "family-name"}} />
            <TextField id="middle-name" label="Middle name" optional value={form.middleName} onChange={(middleName) => setForm({...form, middleName})} input={{autoComplete: "additional-name"}} />
            <FormField id="phone" label="Phone" error={phoneError}>
              {(control) => <input {...control} required type="tel" inputMode="tel" autoComplete="tel-national" value={form.phone} onChange={(event) => setForm({...form, phone: formatPhoneNumber(event.target.value)})} className={inputClass} />}
            </FormField>
          </div>
          <dl className="space-y-2 border-t border-slate-100 pt-5 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-slate-600">Email</dt><dd className="min-w-0 break-words text-right font-medium text-slate-900">{profile.email}</dd></div>
            {profile.dateOfBirth && <div className="flex justify-between gap-4"><dt className="text-slate-600">Date of birth</dt><dd className="font-medium text-slate-900">{new Date(`${profile.dateOfBirth}T00:00:00`).toLocaleDateString("en-US", {month: "long", day: "numeric", year: "numeric"})}</dd></div>}
          </dl>
          <p className="text-sm text-slate-600">{profile.dateOfBirth ? "Your email and date of birth can’t be changed here. Write to LIA from Help if one is wrong." : "Your email can’t be changed here. Write to LIA from Help if it is wrong."}</p>
        </FormCard>
      </SaveForm>
      <PhotoCard />
    </>
  );
}

export function AddressForm({profile}: {profile: DriverProfile}) {
  const {saving, error, save} = useSaveDriverProfile(profile);
  const [address, setAddress] = useState(profile.address);
  const [area, setArea] = useState(profile.serviceArea);
  const {approvedRadiusMiles} = profile.serviceArea;

  return (
    <SaveForm saving={saving} error={error} onSave={() => void save({address, serviceArea: area})}>
      <FormCard title="Home address">
        <TextField id="street" label="Street address" value={address.street} onChange={(street) => setAddress({...address, street})} input={{autoComplete: "address-line1"}} />
        <div className={pairClass}>
          <TextField id="apartment" label="Apartment or unit" optional value={address.apartment} onChange={(apartment) => setAddress({...address, apartment})} input={{autoComplete: "address-line2"}} />
          <TextField id="city" label="City" value={address.city} onChange={(city) => setAddress({...address, city})} input={{autoComplete: "address-level2"}} />
          <StateField id="state" label="State" value={address.state} onChange={(state) => setAddress({...address, state})} />
          <TextField id="zip" label="ZIP code" value={address.zip} onChange={(zip) => setAddress({...address, zip})} input={{autoComplete: "postal-code", inputMode: "numeric"}} />
        </div>
      </FormCard>
      <FormCard title="Where you want to deliver" description={approvedRadiusMiles ? `LIA approved you for up to ${approvedRadiusMiles} miles. A new distance here is only a wish until LIA approves it.` : "LIA looks at this and approves a distance for you."}>
        <div className={pairClass}>
          <TextField id="area-city" label="City" value={area.city} onChange={(city) => setArea({...area, city})} />
          <StateField id="area-state" label="State" value={area.state} onChange={(state) => setArea({...area, state})} />
          <TextField id="radius" label="How far, in miles" value={area.preferredRadiusMiles?.toString() ?? ""} onChange={(miles) => setArea({...area, preferredRadiusMiles: miles ? Number(miles) : null})} input={{type: "number", min: 1, max: 50, inputMode: "numeric"}} />
        </div>
      </FormCard>
    </SaveForm>
  );
}

export function CarForm({profile}: {profile: DriverProfile}) {
  const {saving, error, save} = useSaveDriverProfile(profile);
  const [car, setCar] = useState(profile.vehicle);

  return (
    <SaveForm saving={saving} error={error} onSave={() => void save({vehicle: car})}>
      <FormCard title="The car you deliver with" description="When you change the car or its plate, LIA checks your insurance and registration again.">
        <div className={pairClass}>
          <TextField id="make" label="Make" hint="Such as Toyota" value={car.make} onChange={(make) => setCar({...car, make})} />
          <TextField id="model" label="Model" hint="Such as Corolla" value={car.model} onChange={(model) => setCar({...car, model})} />
          <TextField id="year" label="Year" value={car.year?.toString() ?? ""} onChange={(year) => setCar({...car, year: year ? Number(year) : null})} input={{type: "number", min: 1900, max: new Date().getFullYear() + 1, inputMode: "numeric"}} />
          <TextField id="color" label="Color" value={car.color} onChange={(color) => setCar({...car, color})} />
          <TextField id="plate" label="License plate" value={car.licensePlate} onChange={(plate) => setCar({...car, licensePlate: plate.toUpperCase()})} input={{autoCapitalize: "characters"}} />
          <StateField id="plate-state" label="State on the plate" value={car.registrationState} onChange={(registrationState) => setCar({...car, registrationState})} />
        </div>
      </FormCard>
    </SaveForm>
  );
}

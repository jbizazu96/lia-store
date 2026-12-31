"use client";

import {useState} from "react";
import {Bike, Car, Motorbike, type LucideIcon} from "lucide-react";
import {StateField, TextField} from "@/components/driver/DriverFields";
import {FieldError, FormCard} from "@/components/store/StoreFormFields";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import type {DeliveryMethod} from "@/types/driverOnboarding";
import {vehicleErrors, type VehicleForm} from "@/utils/driverApplication";
import {useDriverApplication} from "./DriverApplicationProvider";
import {StepForm} from "./StepForm";

const METHODS: Array<{value: DeliveryMethod; label: string; icon: LucideIcon}> = [
  {value: "car", label: "Car", icon: Car},
  {value: "motorcycle", label: "Motorcycle", icon: Motorbike},
  {value: "scooter", label: "Scooter", icon: Bike},
];

export function VehicleStep() {
  const {draft} = useDriverApplication();
  const [form, setForm] = useState<VehicleForm>({...draft.vehicle, method: draft.deliveryMethod, year: draft.vehicle.year?.toString() ?? ""});
  const change = (values: Partial<VehicleForm>) => setForm((current) => ({...current, ...values}));

  return (
    <StepForm
      step="vehicle-information" title="What you drive" text="The one you’ll use to deliver. It must match your registration."
      problems={vehicleErrors(form)}
      save={() => driverOnboardingService.saveVehicleInformation(draft.driverId, form.method as DeliveryMethod, {
        make: form.make, model: form.model, year: Number(form.year), color: form.color, licensePlate: form.licensePlate, registrationState: form.registrationState,
      })}
    >
      {(errors) => (
        <>
          <fieldset className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <legend className="float-left mb-4 w-full text-base font-semibold text-slate-900">I’ll deliver by</legend>
            <div className="clear-both grid grid-cols-3 gap-2 sm:gap-3">
              {METHODS.map(({value, label, icon: Icon}) => (
                <label key={value} className="relative flex h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 transition-colors has-[:checked]:border-orange-600 has-[:checked]:bg-orange-50 has-[:checked]:text-orange-800 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 hover:bg-slate-50">
                  <input type="radio" name="method" checked={form.method === value} data-invalid={errors.method ? true : undefined} onChange={() => change({method: value})} className="absolute inset-0 cursor-pointer opacity-0" />
                  <Icon aria-hidden="true" className="h-6 w-6" /> {label}
                </label>
              ))}
            </div>
            {errors.method && <FieldError id="method-error">{errors.method}</FieldError>}
          </fieldset>
          <FormCard title="About it">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="make" label="Make" hint="Such as Toyota" value={form.make} error={errors.make} onChange={(make) => change({make})} />
              <TextField id="model" label="Model" hint="Such as Corolla" value={form.model} error={errors.model} onChange={(model) => change({model})} />
              <TextField id="year" label="Year" value={form.year} error={errors.year} onChange={(year) => change({year})} input={{type: "number", inputMode: "numeric"}} />
              <TextField id="color" label="Color" value={form.color} error={errors.color} onChange={(color) => change({color})} />
              <TextField id="licensePlate" label="License plate" value={form.licensePlate} error={errors.licensePlate} onChange={(plate) => change({licensePlate: plate.toUpperCase()})} input={{autoCapitalize: "characters"}} />
              <StateField id="registrationState" label="State on the plate" value={form.registrationState} error={errors.registrationState} onChange={(registrationState) => change({registrationState})} />
            </div>
          </FormCard>
        </>
      )}
    </StepForm>
  );
}

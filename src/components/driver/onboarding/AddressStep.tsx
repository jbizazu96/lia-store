"use client";

import {useState} from "react";
import {StateField, TextField} from "@/components/driver/DriverFields";
import {FormCard} from "@/components/store/StoreFormFields";
import {AddressAutocompleteInput} from "@/components/ui/AddressAutocompleteInput";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import {addressErrors, applicationPolicy, type AddressForm} from "@/utils/driverApplication";
import {useDriverApplication} from "./DriverApplicationProvider";
import {StepForm} from "./StepForm";

export function AddressStep() {
  const {draft} = useDriverApplication();
  const {address, serviceArea} = draft;
  const maximumMiles = applicationPolicy(draft).maximumPreferredRadiusMiles;
  /* Most drivers deliver where they live, so that city is filled in until they choose another. */
  const [ownArea, setOwnArea] = useState(Boolean(serviceArea.city));
  const [form, setForm] = useState<AddressForm>({
    street: address.street, apartment: address.apartment, city: address.city, state: address.state, zip: address.zip,
    areaCity: serviceArea.city, areaState: serviceArea.state, miles: serviceArea.preferredRadiusMiles?.toString() ?? "",
  });
  const changeHome = (values: Partial<AddressForm>) => setForm((current) => {
    const next = {...current, ...values};
    return ownArea ? next : {...next, areaCity: next.city, areaState: next.state};
  });
  const changeArea = (values: Partial<AddressForm>) => {
    setOwnArea(true);
    setForm((current) => ({...current, ...values}));
  };

  return (
    <StepForm
      step="address-service-area" title="Where you live and deliver" text="So LIA knows where you want to deliver."
      problems={addressErrors(form, maximumMiles)}
      save={() => driverOnboardingService.saveAddressAndServiceArea(draft.driverId, {
        address: {street: form.street, apartment: form.apartment, city: form.city, state: form.state, zip: form.zip},
        serviceArea: {city: form.areaCity, state: form.areaState, preferredRadiusMiles: Number(form.miles)},
      })}
    >
      {(errors) => (
        <>
          <FormCard title="Your home address">
            <AddressAutocompleteInput id="street" label="Street address" value={form.street} error={errors.street} onChange={(street) => changeHome({street})} onSelect={({address: street, city, state, zip}) => changeHome({street, city, state, zip})} />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="apartment" label="Apartment or unit" optional value={form.apartment} onChange={(apartment) => changeHome({apartment})} input={{autoComplete: "address-line2"}} />
              <TextField id="city" label="City" value={form.city} error={errors.city} onChange={(city) => changeHome({city})} input={{autoComplete: "address-level2"}} />
              <StateField id="state" label="State" value={form.state} error={errors.state} onChange={(state) => changeHome({state})} />
              <TextField id="zip" label="ZIP code" value={form.zip} error={errors.zip} onChange={(zip) => changeHome({zip})} input={{autoComplete: "postal-code", inputMode: "numeric"}} />
            </div>
          </FormCard>
          <FormCard title="Where you want to deliver" description="LIA looks at this and approves a distance for you.">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="areaCity" label="City to deliver in" value={form.areaCity} error={errors.areaCity} onChange={(areaCity) => changeArea({areaCity})} />
              <StateField id="areaState" label="State to deliver in" value={form.areaState} error={errors.areaState} onChange={(areaState) => changeArea({areaState})} />
              <TextField id="miles" label="How far you’ll go, in miles" hint={`Up to ${maximumMiles} miles.`} value={form.miles} error={errors.miles} onChange={(miles) => changeArea({miles})} input={{type: "number", min: 1, max: maximumMiles, inputMode: "numeric"}} />
            </div>
          </FormCard>
        </>
      )}
    </StepForm>
  );
}

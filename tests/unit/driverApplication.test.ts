import {describe, expect, it, vi} from "vitest";

vi.mock("@/lib/firebase", () => ({}));

import {mapDriverOnboardingDraft} from "@/mappers/driverOnboardingMapper";
import {applicationSteps, documentErrors, personalErrors} from "@/utils/driverApplication";

const now = new Date(2026, 11, 31, 12);
const personal = {firstName: "Dan", lastName: "Driver", phone: "(615) 555 - 0100", email: "dan@example.com", dateOfBirth: "1995-04-02"};
const documents = {
  driversLicense: {frontDocumentUrl: "front", backDocumentUrl: "back", issuingState: "TN", expirationDate: "2029-06-01", reviewStatus: "pending"},
  vehicleInsurance: {documentUrl: "insurance", expirationDate: "2027-06-01", reviewStatus: "pending"},
  vehicleRegistration: {documentUrl: "registration", expirationDate: "2027-09-01", reviewStatus: "pending"},
};
const complete = {
  ...personal,
  ...documents,
  address: {street: "1 MAIN ST", city: "NASHVILLE", state: "TN", zip: "37201", latitude: 36.1, longitude: -86.7},
  serviceArea: {city: "NASHVILLE", state: "TN", preferredRadiusMiles: 15},
  deliveryMethod: "car",
  vehicle: {make: "Toyota", model: "Corolla", year: 2020, color: "Blue", licensePlate: "ABC123", registrationState: "TN"},
  agreements: {terms: {accepted: true}, privacyPolicy: {accepted: true}, driverAgreement: {accepted: true}, informationCertifiedAccurate: true},
  stripeAccountStatus: "pending_verification",
};
const states = (data: object) => applicationSteps(mapDriverOnboardingDraft("driver", data), now).map(({state}) => state);

describe("the steps of a driver's application", () => {
  it("opens only the first step for a new driver, because the server needs that record first", () => {
    expect(states({})).toEqual(["open", "locked", "locked", "locked", "locked", "locked"]);
    expect(states(personal)).toEqual(["done", "open", "open", "open", "open", "open"]);
  });

  it("is ready to send while Stripe is still checking", () => {
    expect(states(complete)).toEqual(Array(6).fill("done"));
    expect(states({...complete, stripeAccountStatus: "in_progress"})[5]).toBe("open");
  });

  it("does not ask for the bank when LIA doesn't need it yet", () => {
    const applicationPolicy = {...mapDriverOnboardingDraft("driver", {}).applicationPolicy, minimumAge: 18, maximumPreferredRadiusMiles: 50, requireStripeAccount: false, requiredDocuments: {driversLicenseFront: true, driversLicenseBack: true, vehicleInsurance: true, vehicleRegistration: true}};
    expect(states({...complete, stripeAccountStatus: undefined, applicationPolicy})[5]).toBe("done");
  });

  it("knows the difference between photos that are missing and photos still being saved", () => {
    const saving = {...complete, driversLicense: {issuingState: "TN", expirationDate: "2029-06-01"}};
    expect(states(saving)[3]).toBe("preparing");
    expect(states({...complete, driversLicense: undefined})[3]).toBe("open");
  });

  it("asks again when LIA refused a document or it has ended", () => {
    expect(states({...complete, vehicleInsurance: {...documents.vehicleInsurance, reviewStatus: "rejected"}})[3]).toBe("fix");
    expect(states({...complete, vehicleInsurance: {...documents.vehicleInsurance, expirationDate: "2026-12-31"}})[3]).toBe("open");
  });
});

it("wants a new photo of a refused document, and any side of the license will do", () => {
  const draft = mapDriverOnboardingDraft("driver", {...complete, driversLicense: {...documents.driversLicense, reviewStatus: "rejected"}});
  const form = {issuingState: "TN", licenseExpirationDate: "2029-06-01", insuranceProvider: "", insuranceExpirationDate: "2027-06-01", registrationExpirationDate: "2027-09-01"};
  expect(Object.keys(documentErrors(draft, form, {}, now))).toEqual(["drivers-license-front", "drivers-license-back"]);
  expect(documentErrors(draft, form, {"drivers-license-front": {}}, now)).toEqual({});
});

it("counts age to the day", () => {
  const born = (dateOfBirth: string) => personalErrors({...personal, middleName: "", dateOfBirth}, 18, now).dateOfBirth;
  expect(born("2008-12-31")).toBeUndefined();
  expect(born("2009-01-01")).toBe("You must be at least 18 to drive with LIA.");
});

import {describe, expect, it} from "vitest";
import type {StoreWorkspaceStore} from "@/services/store/storeWorkspaceClientService";
import {changedFieldLabels, copySection, defaultSchedule, scheduleToSave, sectionHasChanges, setDayOpen, storeSettingsErrors} from "@/utils/storeSettings";

const store = {
  name: "Shop", email: "a@b.co", phone: "1", description: "d", address: "1 St", city: "C", state: "TX", zip: "75001",
  latitude: 1, businessType: "market", registeredName: "R", ein: "", businessStructure: "llc",
  pickupPreparationMinutes: 20, scheduledOrdersPerSlot: 5, schedule: defaultSchedule(), logoUrl: "old",
} as unknown as StoreWorkspaceStore;

describe("store settings", () => {
  it("ignores Stripe and photo updates when looking for unsaved edits", () => {
    const updated = {...store, logoUrl: "new", stripeAccountId: "acct_1"};
    expect(sectionHasChanges("profile", updated, store)).toBe(false);
    expect(sectionHasChanges("profile", {...store, name: "New"}, store)).toBe(true);
  });

  it("copies one section and keeps edits in the others", () => {
    const next = copySection({...store, name: "Edited", ein: "123456789"}, {...store, latitude: 9}, "profile");
    expect(next).toMatchObject({name: "Shop", latitude: 9, ein: "123456789"});
  });

  it("applies the server's rules", () => {
    expect(storeSettingsErrors("profile", store)).toEqual({});
    expect(Object.keys(storeSettingsErrors("profile", {...store, zip: "12", email: "x"}))).toEqual(["email", "zip"]);
    expect(storeSettingsErrors("business", {...store, ein: "12-34"}).ein).toBeTruthy();
    expect(storeSettingsErrors("fulfillment", {...store, pickupPreparationMinutes: 4}).pickupPreparationMinutes).toBeTruthy();
    expect(storeSettingsErrors("schedule", {...store, schedule: store.schedule.map((day) => ({...day, isClosed: true}))}).schedule).toBeTruthy();
  });

  it("gives a reopened day its hours back and saves closed days without hours", () => {
    const monday = {day: "Monday", open: "08:00", close: "20:00", isClosed: false};
    const closed = setDayOpen(monday, false);
    expect(setDayOpen(closed, true)).toEqual(monday);
    expect(scheduleToSave([closed])[0]).toMatchObject({open: "00:00", close: "00:00"});
    expect(setDayOpen({day: "Sunday", open: "00:00", close: "00:00", isClosed: true}, true)).toMatchObject({open: "09:00", close: "18:00"});
    const reopened = {...store, schedule: store.schedule.map((day, index) => index ? day : setDayOpen(setDayOpen(day, false), true))};
    expect(sectionHasChanges("schedule", reopened, store)).toBe(false);
  });

  it("names changed fields in plain words", () => {
    expect(changedFieldLabels(["ein", "latitude", "homeZoneId", "productStockNotifications"])).toEqual(["EIN", "Location", "Product stock notifications"]);
  });
});

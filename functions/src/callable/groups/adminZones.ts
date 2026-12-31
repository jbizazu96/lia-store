import {groupCallables} from "../groupCallables";
import {
  addAdminDeliveryZoneCity,
  createAdminDeliveryZone,
  deleteAdminDeliveryZone,
  getAdminDeliveryZonePricing,
  getAdminDeliveryZones,
  removeAdminDeliveryZoneCity,
  resetAdminDeliveryZonePricing,
  saveAdminDeliveryZonePricing,
  setAdminAccountZoneAssignment,
  updateAdminDeliveryZone,
} from "../adminDeliveryZones";

export const adminZones = groupCallables({
  addAdminDeliveryZoneCity,
  createAdminDeliveryZone,
  deleteAdminDeliveryZone,
  getAdminDeliveryZonePricing,
  getAdminDeliveryZones,
  removeAdminDeliveryZoneCity,
  resetAdminDeliveryZonePricing,
  saveAdminDeliveryZonePricing,
  setAdminAccountZoneAssignment,
  updateAdminDeliveryZone,
});

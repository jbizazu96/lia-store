import {groupCallables} from "../groupCallables";
import {createStoreStaffUser, deleteStoreStaffUser, getStoreStaffUsers, updateStoreStaffUser} from "../storeStaff";

export const storeStaff = groupCallables({
  createStoreStaffUser,
  deleteStoreStaffUser,
  getStoreStaffUsers,
  updateStoreStaffUser,
});

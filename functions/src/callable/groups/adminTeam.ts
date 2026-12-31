import {groupCallables} from "../groupCallables";
import {createAdminUser, deleteAdminUser, getAdminUsers, updateAdminUser} from "../adminUsers";

export const adminTeam = groupCallables({
  createAdminUser,
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
});

import {groupCallables} from "../groupCallables";
import {uploadAdminProductCategoryIcon} from "../adminProductCategories";
import {uploadAdminStoreBrandingImage} from "../adminStoreBranding";

export const adminImages = groupCallables({
  uploadAdminStoreBrandingImage,
  uploadAdminProductCategoryIcon,
});

import {groupCallables} from "../groupCallables";
import {deleteProductGalleryImage} from "../../images/deleteProductGalleryImage";
import {
  failStoreProductGalleryImageUpload,
  getOwnedStoreProductImages,
  prepareStoreProductGalleryImage,
} from "../storeProductGallery";

export const storeGallery = groupCallables({
  failStoreProductGalleryImageUpload,
  getOwnedStoreProductImages,
  prepareStoreProductGalleryImage,
  deleteProductGalleryImage,
});

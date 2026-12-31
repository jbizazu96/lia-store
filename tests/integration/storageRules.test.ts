import {readFileSync} from "node:fs";
import {
  RulesTestEnvironment,
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {afterAll, beforeAll, beforeEach, describe, it} from "vitest";

const PROJECT_ID = "demo-lia-store-tests";
const IMAGE_ID = "1723456789000-123e4567-e89b-12d3-a456-426614174000";
const SMALL_IMAGE = new Uint8Array([1, 2, 3, 4]);

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  const [storageHost = "127.0.0.1", storagePortText = "9199"] =
    (process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? "127.0.0.1:9199").split(":");
  const [firestoreHost = "127.0.0.1", firestorePortText = "8085"] =
    (process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8085").split(":");

  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: firestoreHost,
      port: Number(firestorePortText),
      rules: readFileSync("firestore.rules", "utf8"),
    },
    storage: {
      host: storageHost,
      port: Number(storagePortText),
      rules: readFileSync("storage.rules", "utf8"),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc("stores/store-1").set({
      ownerId: "owner-1",
      onboardingCompleted: false,
      isApproved: false,
    });
    await context.firestore().doc("users/customer-1").set({
      accountType: "customer",
      isActive: true,
    });
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

function storeMetadata(overrides: Record<string, string> = {}) {
  return {
    contentType: "image/jpeg",
    customMetadata: {
      storeId: "store-1",
      imageId: IMAGE_ID,
      imageField: "logo",
      processingType: "store-image-original",
      ...overrides,
    },
  };
}

function customerMetadata(overrides: Record<string, string> = {}) {
  return {
    contentType: "image/png",
    customMetadata: {
      userId: "customer-1",
      imageId: IMAGE_ID,
      processingType: "customer-profile-image-original",
      ...overrides,
    },
  };
}

function productMetadata(overrides: Record<string, string> = {}) {
  return {
    contentType: "image/jpeg",
    customMetadata: {
      storeId: "store-1",
      productId: "product-1",
      imageId: IMAGE_ID,
      galleryImageId: IMAGE_ID,
      processingType: "product-gallery-image-original",
      ...overrides,
    },
  };
}

describe("store product gallery rules", () => {
  const path = `stores/store-1/products/product-1/gallery/${IMAGE_ID}/original.jpg`;

  it("accepts the server-reserved original using the store upload claim", async () => {
    const storage = testEnv.authenticatedContext("owner-1", {storeUploadStoreId: "store-1"}).storage();
    await assertSucceeds(storage.ref(path).put(SMALL_IMAGE, productMetadata()));
  });

  it("rejects missing claims and mismatched reservation metadata", async () => {
    await assertFails(testEnv.authenticatedContext("owner-1").storage().ref(path).put(SMALL_IMAGE, productMetadata()));
    const storage = testEnv.authenticatedContext("owner-1", {storeUploadStoreId: "store-1"}).storage();
    await assertFails(storage.ref(path).put(SMALL_IMAGE, productMetadata({productId: "product-2"})));
    await assertFails(storage.ref(path).put(SMALL_IMAGE, productMetadata({processingType: "wrong"})));
  });
});

describe("store onboarding image rules", () => {
  it("accepts a supported claimed original without a Firestore store lookup", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc("stores/store-1").delete();
    });
    const storage = testEnv.authenticatedContext("owner-1", {
      storeUploadStoreId: "store-1",
    }).storage();
    await assertSucceeds(
      storage.ref(`stores/store-1/images/originals/logo/${IMAGE_ID}.jpg`)
        .put(SMALL_IMAGE, storeMetadata()),
    );
  });

  it("rejects an onboarding image without the server-issued store claim", async () => {
    await assertFails(
      testEnv.authenticatedContext("owner-1").storage()
        .ref(`stores/store-1/images/originals/logo/${IMAGE_ID}.jpg`)
        .put(SMALL_IMAGE, storeMetadata()),
    );
  });

  it("rejects unsupported fields, MIME types, filenames, and mismatched metadata", async () => {
    const storage = testEnv.authenticatedContext("owner-1", {
      storeUploadStoreId: "store-1",
    }).storage();
    await assertFails(
      storage.ref(`stores/store-1/images/originals/arbitrary/${IMAGE_ID}.jpg`)
        .put(SMALL_IMAGE, storeMetadata({imageField: "arbitrary"})),
    );
    await assertFails(
      storage.ref(`stores/store-1/images/originals/logo/${IMAGE_ID}.txt`)
        .put(SMALL_IMAGE, {...storeMetadata(), contentType: "text/plain"}),
    );
    await assertFails(
      storage.ref("stores/store-1/images/originals/logo/unreserved.jpg")
        .put(SMALL_IMAGE, storeMetadata()),
    );
    await assertFails(
      storage.ref(`stores/store-1/images/originals/logo/${IMAGE_ID}.jpg`)
        .put(SMALL_IMAGE, storeMetadata({storeId: "store-2"})),
    );
  });
});

describe("restaurant food permit rules", () => {
  const permitPath = `stores/store-1/images/originals/food-permit/${IMAGE_ID}.jpg`;

  it("accepts a claimed permit original and rejects other owners", async () => {
    const owner = testEnv.authenticatedContext("owner-1", {storeUploadStoreId: "store-1"}).storage();
    await assertSucceeds(owner.ref(permitPath).put(SMALL_IMAGE, storeMetadata({imageField: "food-permit"})));
    const otherOwner = testEnv.authenticatedContext("owner-2", {storeUploadStoreId: "store-2"}).storage();
    await assertFails(otherOwner.ref(permitPath).put(SMALL_IMAGE, storeMetadata({imageField: "food-permit"})));
    await assertFails(owner.ref(permitPath).put(SMALL_IMAGE, storeMetadata({imageField: "logo"})));
  });

  it("keeps the processed permit private to the store owner", async () => {
    const optimizedPath = `stores/store-1/images/optimized/food-permit/${IMAGE_ID}.webp`;
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.storage().ref(optimizedPath).put(SMALL_IMAGE, {contentType: "image/webp"});
    });
    await assertFails(testEnv.unauthenticatedContext().storage().ref(optimizedPath).getDownloadURL());
    await assertFails(testEnv.authenticatedContext("customer-1").storage().ref(optimizedPath).getDownloadURL());
    await assertSucceeds(
      testEnv.authenticatedContext("owner-1", {storeUploadStoreId: "store-1"}).storage().ref(optimizedPath).getDownloadURL(),
    );
    await assertFails(
      testEnv.authenticatedContext("owner-1", {storeUploadStoreId: "store-1"}).storage().ref(optimizedPath).put(SMALL_IMAGE, {contentType: "image/webp"}),
    );
  });
});

describe("customer profile image rules", () => {
  it("accepts the callable-reserved original with matching metadata", async () => {
    const storage = testEnv.authenticatedContext("customer-1").storage();
    await assertSucceeds(
      storage.ref(`users/customer-1/images/originals/profile/${IMAGE_ID}.png`)
        .put(SMALL_IMAGE, customerMetadata()),
    );
  });

  it("rejects uploads for another user or without the reservation metadata", async () => {
    const storage = testEnv.authenticatedContext("customer-1").storage();
    await assertFails(
      storage.ref(`users/customer-2/images/originals/profile/${IMAGE_ID}.png`)
        .put(SMALL_IMAGE, customerMetadata({userId: "customer-2"})),
    );
    await assertFails(
      storage.ref(`users/customer-1/images/originals/profile/${IMAGE_ID}.png`)
        .put(SMALL_IMAGE, customerMetadata({processingType: "wrong"})),
    );
    await assertFails(
      storage.ref("users/customer-1/images/originals/profile/random.png")
        .put(SMALL_IMAGE, customerMetadata()),
    );
  });

  it("rejects oversized originals", async () => {
    const storage = testEnv.authenticatedContext("customer-1").storage();
    await assertFails(
      storage.ref(`users/customer-1/images/originals/profile/${IMAGE_ID}.png`)
        .put(new Uint8Array(10 * 1024 * 1024 + 1), customerMetadata()),
    );
  });

  it("doesn't need a Firestore lookup, which can't reach LIA's named database", async () => {
    await testEnv.clearFirestore();
    const storage = testEnv.authenticatedContext("customer-1").storage();
    await assertSucceeds(
      storage.ref(`users/customer-1/images/originals/profile/${IMAGE_ID}.png`)
        .put(SMALL_IMAGE, customerMetadata()),
    );
    await assertFails(
      testEnv.unauthenticatedContext().storage()
        .ref(`users/customer-1/images/originals/profile/${IMAGE_ID}.png`)
        .put(SMALL_IMAGE, customerMetadata()),
    );
  });
});

describe("customer refund evidence rules", () => {
  const orderId = "order-1";
  const uploadId = "evidence-1";
  const fileName = "original.jpg";
  const path = `users/customer-1/refund-claim-evidence/${orderId}/${uploadId}/${fileName}`;
  const metadata = {
    contentType: "image/jpeg",
    customMetadata: {
      customerId: "customer-1",
      orderId,
      evidenceUploadId: uploadId,
    },
  };

  it("accepts a photo in the customer's own folder without a Firestore lookup", async () => {
    await testEnv.clearFirestore();
    await assertSucceeds(testEnv.authenticatedContext("customer-1").storage().ref(path).put(SMALL_IMAGE, metadata));
  });

  it("rejects other people, wrong metadata and files that aren't photos", async () => {
    await assertFails(testEnv.unauthenticatedContext().storage().ref(path).put(SMALL_IMAGE, metadata));
    await assertFails(testEnv.authenticatedContext("customer-2").storage().ref(path).put(SMALL_IMAGE, metadata));
    const storage = testEnv.authenticatedContext("customer-1").storage();
    await assertFails(storage.ref(path).put(SMALL_IMAGE, {
      ...metadata, customMetadata: {...metadata.customMetadata, orderId: "order-2"},
    }));
    await assertFails(storage.ref(path).put(SMALL_IMAGE, {...metadata, contentType: "application/pdf"}));
    await assertFails(storage.ref(path.replace("original.jpg", "other.jpg")).put(SMALL_IMAGE, metadata));
  });

  it("keeps photos unreadable and unchangeable", async () => {
    const photo = testEnv.authenticatedContext("customer-1").storage().ref(path);
    await assertSucceeds(photo.put(SMALL_IMAGE, metadata));
    await assertFails(photo.getDownloadURL());
    await assertFails(photo.updateMetadata({customMetadata: {orderId: "x"}}));
    await assertFails(photo.delete());
  });
});

describe("driver photo rules", () => {
  const path = (driverId = "driver-1", field = "drivers-license-front") => `drivers/${driverId}/images/originals/${field}/upload-1.jpg`;
  const metadata = (overrides: Record<string, string> = {}) => ({
    contentType: "image/jpeg",
    customMetadata: {driverId: "driver-1", imageId: "upload-1", uploadId: "upload-1", imageField: "drivers-license-front", processingType: "driver-image-original", ...overrides},
  });
  const storageOf = (uid: string) => testEnv.authenticatedContext(uid).storage();

  it("accepts a driver's own photo without looking in Firestore", async () => {
    await assertSucceeds(storageOf("driver-1").ref(path()).put(SMALL_IMAGE, metadata()));
  });

  it("refuses other accounts, other names, other files and a second try over the first", async () => {
    await assertFails(testEnv.unauthenticatedContext().storage().ref(path()).put(SMALL_IMAGE, metadata()));
    await assertFails(storageOf("driver-2").ref(path()).put(SMALL_IMAGE, metadata()));
    await assertFails(storageOf("driver-1").ref(path("driver-1", "vehicle-insurance")).put(SMALL_IMAGE, metadata()));
    await assertFails(storageOf("driver-1").ref(path()).put(SMALL_IMAGE, metadata({uploadId: "upload-2"})));
    await assertFails(storageOf("driver-1").ref(path()).put(SMALL_IMAGE, {...metadata(), contentType: "application/pdf"}));
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.storage().ref("drivers/driver-1/images/optimized/drivers-license-front/photo.webp").put(SMALL_IMAGE);
    });
    await assertFails(storageOf("driver-2").ref("drivers/driver-1/images/optimized/drivers-license-front/photo.webp").getDownloadURL());
  });
});

describe("store contract rules", () => {
  const path = (contractId = "contract-1") => `stores/store-1/contracts/${contractId}.pdf`;
  const metadata = (overrides: Record<string, string> = {}, contentType = "application/pdf") => ({
    contentType,
    customMetadata: {storeId: "store-1", contractId: "contract-1", processingType: "store-contract-original", ...overrides},
  });
  const storageOf = (claims?: object) => testEnv.authenticatedContext("admin-1", claims).storage();
  const allowed = {contractUploadId: "contract-1"};

  it("accepts the one contract the server reserved for this administrator", async () => {
    await assertSucceeds(storageOf(allowed).ref(path()).put(SMALL_IMAGE, metadata()));
    await assertFails(storageOf(allowed).ref(path()).getDownloadURL());
    await assertFails(storageOf(allowed).ref(path()).delete());
  });

  it("refuses everyone else and every other file", async () => {
    await assertFails(testEnv.unauthenticatedContext().storage().ref(path("contract-2")).put(SMALL_IMAGE, metadata({contractId: "contract-2"})));
    await assertFails(storageOf().ref(path("contract-2")).put(SMALL_IMAGE, metadata({contractId: "contract-2"})));
    await assertFails(storageOf(allowed).ref(path("contract-2")).put(SMALL_IMAGE, metadata({contractId: "contract-2"})));
    await assertFails(storageOf(allowed).ref(path("contract-2")).put(SMALL_IMAGE, metadata()));
    await assertFails(storageOf({contractUploadId: "contract-3"}).ref(path("contract-3")).put(SMALL_IMAGE, metadata({contractId: "contract-3", storeId: "store-2"})));
    await assertFails(storageOf({contractUploadId: "contract-3"}).ref(path("contract-3")).put(SMALL_IMAGE, metadata({contractId: "contract-3"}, "image/png")));
  });
});

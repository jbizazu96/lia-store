/*
|--------------------------------------------------------------------------
| Customer Store Events
|--------------------------------------------------------------------------
|
| News about a store's products goes only to customers who already ordered
| from it, and news about its sale to customers it can deliver to. This avoids
| sending unrelated store activity to every customer in the marketplace.
|
*/

import { getFirestore } from "firebase-admin/firestore";

import { notificationService } from "../services/notificationService";
import { notificationStore } from "../services/notificationStore";
import type { NotificationPreference } from "../services/notificationService";

const CUSTOMERS_AT_ONCE = 50;

interface StoreCustomerNotification {
  storeId: string;
  title: string;
  body: string;
  icon: string;
  color: string;
  deepLink: string;
  preference: NotificationPreference;
}

async function getStoreCustomerUids(
  storeId: string
): Promise<string[]> {
  const snapshot = await getFirestore("default")
    .collection("orders")
    .where("store.id", "==", storeId)
    .get();

  return Array.from(
    new Set(
      snapshot.docs
        .map((order) => order.data().customer?.uid)
        .filter(
          (uid): uid is string =>
            typeof uid === "string" && uid.trim().length > 0
        )
    )
  );
}

export class CustomerStoreEvents {
  private async notifyAllCustomers(
    input: Omit<StoreCustomerNotification, "storeId">
  ): Promise<void> {
    const customers = await getFirestore("default")
      .collection("users")
      .where("accountType", "==", "customer")
      .get();

    await Promise.allSettled(
      customers.docs.map(async (customer) => {
        await notificationStore.createNotification({
          uid: customer.id,
          title: input.title,
          body: input.body,
          type: "promotion",
          icon: input.icon,
          color: input.color,
          navigationPath: input.deepLink,
        });
        await notificationService.sendToUser(
          customer.id,
          input.title,
          input.body,
          input.deepLink,
          input.preference,
        );
      }),
    );
  }
  private async notifyPreviousCustomers(
    input: StoreCustomerNotification
  ): Promise<void> {
    const customerUids = await getStoreCustomerUids(input.storeId);

    if (customerUids.length === 0) {
      console.log(
        `No previous customers to notify for store ${input.storeId}.`
      );
      return;
    }

    await Promise.allSettled(
      customerUids.map(async (uid) => {
        await notificationStore.createNotification({
          uid,
          title: input.title,
          body: input.body,
          type: "promotion",
          icon: input.icon,
          color: input.color,
          navigationPath: input.deepLink,
        });

        await notificationService.sendToUser(
          uid,
          input.title,
          input.body,
          input.deepLink,
          input.preference,
        );
      })
    );
  }

  async newProduct(
    storeId: string,
    productId: string,
    productName: string,
    storeName: string
  ): Promise<void> {
    await this.notifyPreviousCustomers({
      storeId,
      title: "New product available",
      body: `${productName} is now available at ${storeName}.`,
      icon: "package",
      color: "green",
      deepLink: `/product/${productId}`,
      preference: "productUpdates",
    });
  }

  /* One message for a whole sale, to customers the store delivers to. */
  async newStoreSale({customers, saleId, storeId, title, body}: {
    customers: string[];
    saleId: string;
    storeId: string;
    title: string;
    body: string;
  }): Promise<void> {
    const deepLink = `/store/${storeId}`;
    for (let start = 0; start < customers.length; start += CUSTOMERS_AT_ONCE) {
      await Promise.allSettled(customers.slice(start, start + CUSTOMERS_AT_ONCE).map(async (uid) => {
        const isNew = await notificationStore.createNotification({
          uid,
          title,
          body,
          type: "promotion",
          icon: "tag",
          color: "orange",
          navigationPath: deepLink,
          dedupeKey: `store-sale-${saleId}`,
        });
        if (isNew) await notificationService.sendToUser(uid, title, body, deepLink, "promotions");
      }));
    }
  }

  async newPlatformPromotion(
    title: string,
    body: string,
    deepLink: string,
  ): Promise<void> {
    await this.notifyAllCustomers({
      title,
      body,
      icon: "tag",
      color: "orange",
      deepLink,
      preference: "marketing",
    });
  }
}

export const customerStoreEvents = new CustomerStoreEvents();

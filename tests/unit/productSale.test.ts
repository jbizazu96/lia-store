import {describe, expect, it} from "vitest";
import {productSale, saleLine} from "../../functions/src/payment/pricing/productSale";
import {STORE_SALE_LIMITS as SERVER_LIMITS} from "../../functions/src/services/storeSales";
import {lineTotalCents, nextIsFree, orderLineTotal, usualLineTotalCents} from "../../shared/product/lineTotal";
import {promotionService} from "../../shared/product/promotionService";
import type {Promotion} from "../../shared/types/promotion";
import {STORE_SALE_LIMITS, storeSaleStatus} from "../../shared/types/storeSale";

const past = "2020-01-01T00:00:00.000Z";
const future = "2999-01-01T00:00:00.000Z";
const promotions = [
  null,
  {type: "discount", discountPercentage: 15},
  {type: "discount", discountPercentage: 33},
  {type: "discount", discountAmount: 2.5},
  {type: "discount", discountAmount: 50},
  {type: "discount", discountPercentage: 100},
  {type: "discount"},
  {type: "bogo"},
  {type: "bogo", startsAt: past, endsAt: future},
  {type: "bogo", startsAt: future},
  {type: "discount", discountPercentage: 20, endsAt: past},
  {type: "discount", discountPercentage: 20, startsAt: null, endsAt: null},
  {type: "discount", discountPercentage: 20, endsAt: "not a date"},
  {type: "bogo", isActive: false},
  {type: "free_shipping"},
] as unknown as (Promotion | null)[];

describe("a product's sale", () => {
  it("costs the same in the cart and at checkout", () => {
    for (const promotion of promotions) {
      for (const price of [0.99, 2.5, 4.29, 10.1, 49.99, 50]) {
        for (const extra of [0, 235]) {
          for (const quantity of [1, 2, 3, 6]) {
            const sale = productSale(price, promotion);
            const line = {
              price: (Math.round(promotionService.getDiscountedPrice(price, promotion) * 100) + extra) / 100,
              quantity,
              buyOneGetOne: promotionService.isBuyOneGetOne(promotion),
              choices: extra ? [{price: extra / 100}] : [],
            };
            const said = JSON.stringify({promotion, price, extra, quantity});
            expect(lineTotalCents(line), said).toBe(saleLine(sale, extra, quantity).lineTotalAmount);
            expect(lineTotalCents(line), said).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it("is only shown when it really changes what customers pay", () => {
    const offer = (promotion: unknown, price = 4) => promotionService.getOffer({price, promotion: promotion as Promotion});
    expect(offer({type: "bogo"})).toBe("Buy 1, get 1 free");
    expect(offer({type: "discount", discountPercentage: 20})).toBe("20% Off");
    expect(offer({type: "discount", discountAmount: 5})).toBe("");
    expect(offer({type: "free_shipping"})).toBe("");
    expect(offer({type: "bogo", endsAt: past})).toBe("");
  });

  it("tells when one more is free", () => {
    expect(nextIsFree({quantity: 1, buyOneGetOne: true, stock: 5})).toBe(true);
    expect(nextIsFree({quantity: 2, buyOneGetOne: true, stock: 5})).toBe(false);
    expect(nextIsFree({quantity: 1, buyOneGetOne: true, stock: 1})).toBe(false);
    expect(nextIsFree({quantity: 1})).toBe(false);
  });

  it("shows on an order what was charged", () => {
    expect(orderLineTotal({price: 5, quantity: 2, lineTotalAmount: 500})).toBe(5);
    expect(orderLineTotal({price: 5, quantity: 2})).toBe(10);
    expect(usualLineTotalCents({price: 4, originalPrice: 5, quantity: 2})).toBe(1000);
  });
});

describe("a store's sale", () => {
  it("has the same limits on the server", () => expect(SERVER_LIMITS).toEqual(STORE_SALE_LIMITS));

  it("follows its dates, unless LIA turned it off", () => {
    const now = Date.parse("2026-06-01T12:00:00.000Z");
    const status = (startsAt: string, endsAt: string | null, stoppedAt: string | null = null) => storeSaleStatus({startsAt, endsAt, stoppedAt}, now);
    expect(status(past, null)).toBe("live");
    expect(status(future, null)).toBe("scheduled");
    expect(status(past, "2026-06-01T12:00:00.000Z")).toBe("ended");
    expect(status(past, null, past)).toBe("stopped");
  });
});

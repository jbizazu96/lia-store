import {describe, expect, it} from "vitest";
import {claimReasonLabel, dollarsToCents, partialRefund} from "@/utils/refundClaims";

const paid = {merchandiseAmount: 2000, taxAmount: 140, deliveryFeeAmount: 500, serviceFeeAmount: 199, driverTipAmount: 0, totalAmount: 2839};

describe("refund claims", () => {
  it("reads typed dollars exactly", () => {
    expect(["", "4", "4.5", "$4.55", ".5", "19.99", "0"].map(dollarsToCents)).toEqual([0, 400, 450, 455, 50, 1999, 0]);
    expect(["-1", "4.555", "abc", ".", "1,5", "1e3"].map(dollarsToCents)).toEqual([null, null, null, null, null, null]);
  });
  it("adds up a partial refund and stops amounts above what was paid", () => {
    expect(partialRefund({merchandiseAmount: "10", taxAmount: "0.70"}, paid)).toMatchObject({total: 1070, errors: {}, everything: false});
    expect(partialRefund({merchandiseAmount: "20.01", driverTipAmount: "x"}, paid).errors).toEqual({merchandiseAmount: "The most is $20.00", driverTipAmount: "Use an amount like 4.50"});
  });
  it("notices when every part is returned", () => {
    expect(partialRefund({merchandiseAmount: "20", taxAmount: "1.40", deliveryFeeAmount: "5", serviceFeeAmount: "1.99"}, paid).everything).toBe(true);
    expect(partialRefund({}, {...paid, merchandiseAmount: 0, taxAmount: 0, deliveryFeeAmount: 0, serviceFeeAmount: 0}).everything).toBe(false);
  });
  it("names reasons in plain words", () => {
    expect(["missing_items", "quality_issue", ""].map(claimReasonLabel)).toEqual(["Missing items", "Poor quality", "Refund claim"]);
  });
});

import {describe, expect, it} from "vitest";
import {imageType, isShipdayFileUrl, shipdayProofUrls} from "../../functions/src/delivery/deliveryProof";

describe("delivery proof files", () => {
  it.each([
    ["ffd8ffe000104a46", "image/jpeg"],
    ["89504e470d0a1a0a", "image/png"],
    [Buffer.from("RIFF1234WEBPVP8 ").toString("hex"), "image/webp"],
    [Buffer.from("<html>not a picture</html>").toString("hex"), undefined],
    ["", undefined],
  ])("reads the type from the file itself: %s", (hex, type) => {
    expect(imageType(Buffer.from(hex, "hex"))?.contentType).toBe(type);
  });

  it("only opens Shipday's Amazon files", () => {
    expect(isShipdayFileUrl("https://bucket.s3.us-east-1.amazonaws.com/a")).toBe(true);
    for (const url of ["http://bucket.s3.amazonaws.com/a", "https://evilamazonaws.com/a", "https://amazonaws.com.evil.com/a", "https://169.254.169.254/", "nonsense", ""]) {
      expect(isShipdayFileUrl(url), url).toBe(false);
    }
  });

  it("copes with missing or odd answers", () => {
    for (const proof of [undefined, null, {}, {signaturePath: null, imageUrls: "x"}]) {
      expect(shipdayProofUrls(proof)).toEqual({signatureUrl: "", imageUrls: []});
    }
    expect(shipdayProofUrls({signaturePath: " s ", imageUrls: ["a", "", null, "b"]})).toEqual({signatureUrl: "s", imageUrls: ["a", "b"]});
  });
});

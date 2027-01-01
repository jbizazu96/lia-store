import {describe, expect, it} from "vitest";
import {accountDeletionEmail, adminActionEmail, deliveredOrderEmail, emailVerificationEmail, inventoryDigestEmail, newOrderEmail, passwordResetEmail, supportReplyEmail} from "../../functions/src/email/emailTemplates";

describe("transactional email templates", () => {
  it("creates secure deep-link calls to action", () => {
    const message = newOrderEmail({storeName: "LIA Market", orderNumber: "LIA-42", url: "https://liamarketplace.com/store/store-orders/order-42"});
    expect(message.subject).toContain("LIA-42");
    expect(message.html).toContain("https://liamarketplace.com/store/store-orders/order-42");
    expect(message.text).toContain("review and accept");
  });

  it("directs delivered customers to protected feedback", () => {
    const message = deliveredOrderEmail({
      customerName: "Customer",
      storeName: "LIA Market",
      orderNumber: "LIA-42",
      url: "https://liamarketplace.com/orders/42",
      items: [{name: "Plantain", quantity: 2, lineTotalAmount: 700, size: "2 lb"}],
      pricing: {
        currency: "usd",
        subtotalAmount: 700,
        deliveryFeeAmount: 499,
        serviceFeeAmount: 199,
        taxAmount: 50,
        tipAmount: 300,
        totalAmount: 1748,
      },
    });
    expect(message.html).toContain("delivery photo");
    expect(message.html).toContain("Receipt");
    expect(message.html).toContain("Plantain");
    expect(message.html).toContain("$17.48");
    expect(message.html).not.toContain("firebasestorage.googleapis.com");
  });

  it("escapes untrusted display values", () => {
    const message = inventoryDigestEmail({storeName: "<script>alert(1)</script>", productNames: ["<img src=x>"], url: "https://liamarketplace.com/store/products"});
    expect(message.html).not.toContain("<script>alert(1)</script>");
    expect(message.html).not.toContain("<img src=x>");
  });

  it("keeps sensitive admin details behind the workspace link", () => {
    const message = adminActionEmail({title: "Support needed", summary: "A request needs review.", url: "https://liamarketplace.com/admin/orders/42"});
    expect(message.html).toContain("protected Admin workspace");
  });

  it("creates branded Firebase-backed authentication messages", () => {
    const verification = emailVerificationEmail({displayName: "Alex <Owner>", url: "https://liamarketplace.com/verify-email?oobCode=secure"});
    const reset = passwordResetEmail({displayName: "Alex", url: "https://liamarketplace.com/reset-password?oobCode=secure"});
    expect(verification.subject).toContain("Confirm");
    expect(verification.html).toContain("https://liamarketplace.com/verify-email?oobCode=secure");
    expect(verification.html).not.toContain("Alex <Owner>");
    expect(reset.subject).toContain("Reset");
    expect(reset.html).toContain("https://liamarketplace.com/reset-password?oobCode=secure");
    expect(reset.text).toContain("password will remain unchanged");
  });

  it("sends the whole support reply, safely, with the question it answers", () => {
    const reply = `First line\n<b>second</b> ${"x".repeat(1500)}END`;
    const message = supportReplyEmail({name: "Ada <Example>", reply, question: "Where is <my> order?", number: 1001});
    expect(message.html).toContain("xEND");
    expect(message.html).toContain("First line<br>&lt;b&gt;second&lt;/b&gt;");
    expect(message.html).toContain("Where is &lt;my&gt; order?");
    expect(message.html).not.toContain("<my>");
    expect(message.html).not.toContain("<a href");
    expect(message.text).toContain(reply);
  });

  it("tells customers and stores what LIA decided about deleting their account", () => {
    const approved = accountDeletionEmail({name: "", isStore: false, update: {kind: "approved", date: "January 28, 2027"}});
    expect(approved.text).toContain("Hi there,");
    expect(approved.text).toContain("deleted on January 28, 2027");
    const question = accountDeletionEmail({name: "Ada", isStore: false, update: {kind: "more_information_required", message: "Is <this>\nyours?"}});
    expect(question.html).toContain("Is &lt;this&gt;<br>yours?");
    expect(question.text).toContain("Just reply to this email with your answer");
    const rejected = accountDeletionEmail({name: "Ada", isStore: true, update: {kind: "rejected", message: "Two orders are open."}});
    expect(rejected.text).toMatch(/Two orders are open\.[^]*hidden until LIA approves it again/);
    expect(accountDeletionEmail({name: "Ada", isStore: false, update: {kind: "reinstated"}}).text).not.toContain("hidden");
  });
});

import {defineConfig} from "vitest/config";
import type {Plugin} from "vite";
import {fileURLToPath} from "node:url";

const folder = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/* "@/" means src/ on the website and mobile/src/ in the mobile app, where
   "@shared/" is also a shortcut to shared/. */
const appPaths: Plugin = {
  name: "lia-app-paths",
  enforce: "pre",
  resolveId(source, importer) {
    if (source.startsWith("@shared/")) {
      return this.resolve(folder("./shared/") + source.slice(8), importer, {skipSelf: true});
    }
    if (!source.startsWith("@/")) return null;
    const root = importer?.startsWith(folder("./mobile/")) ? "./mobile/src/" : "./src/";
    return this.resolve(folder(root) + source.slice(2), importer, {skipSelf: true});
  },
};

export default defineConfig({
  plugins: [appPaths],
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "mobile/tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      reportsDirectory: "coverage/unit",
      include: [
        "shared/delivery/deliveryPricing.ts",
        "src/services/navigation/nativeCustomerRoutes.ts",
        "src/services/notification/notificationDeepLink.ts",
        "functions/src/payment/pricing/zonePricingResolutionService.ts",
        "functions/src/payment/marketplace/paymentAllocationService.ts",
        "functions/src/payment/marketplace/paymentRefundAllocationService.ts",
        "functions/src/common/usStateCodes.ts",
        "functions/src/orders/orderStatusTransitions.ts",
      ],
    },
  },
});

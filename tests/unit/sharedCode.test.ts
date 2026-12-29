import {readdirSync, readFileSync} from "node:fs";
import {join} from "node:path";
import {describe, expect, it} from "vitest";
import {mapStoreDocument} from "../../shared/store/publicStore";

const root = join(process.cwd(), "shared");
const files = (readdirSync(root, {recursive: true}) as string[]).filter((name) => /\.tsx?$/.test(name));

describe("shared code", () => {
  /* It runs in a browser and in React Native, so it can use neither's parts. */
  it("imports nothing from outside shared", () => {
    expect(files.length).toBeGreaterThan(20);
    for (const file of files) {
      const source = readFileSync(join(root, file), "utf8");
      const imports = [...source.matchAll(/^(?:import|export|\})[^;\n]*?from\s+["']([^"']+)["']/gm)];
      for (const [, path] of imports) {
        const target = join(root, file, "..", path);
        expect(path.startsWith(".") && target.startsWith(root), `${file} imports ${path}`).toBe(true);
      }
    }
  });

  it("never exposes private store fields", () => {
    const store = mapStoreDocument("s1", {
      name: "Mama's Kitchen",
      isApproved: true,
      isActive: true,
      ownerId: "owner",
      stripeAccountId: "acct_1",
      ein: "12-3456789",
    });
    expect(store).toMatchObject({id: "s1", name: "Mama's Kitchen", isApproved: true, isActive: true, ownerId: ""});
    expect(store.stripeAccountId).toBeUndefined();
    expect(store.ein).toBeUndefined();
  });
});

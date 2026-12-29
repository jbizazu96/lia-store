import {describe, expect, it} from "vitest";
import type {ManagedLegalDocument} from "@/services/legal/adminLegalDocumentsClientService";
import {BUILT_IN_DOCUMENTS, displayLegalDate, documentKeyFrom, groupLegalDocuments, legalDateLabel, legalDay, missingBuiltIns, nextVersion, today, versionLabel} from "@/utils/legalDocuments";

const make = (documentKey: string, version: string, status: ManagedLegalDocument["status"], title = documentKey) => ({id: version, documentKey, version, status, title}) as ManagedLegalDocument;

describe("legal documents", () => {
  it("groups versions, with the website's documents first", () => {
    const groups = groupLegalDocuments([make("a_guide", "a-guide-v1", "draft"), make("customer_privacy", "customer-privacy-v2", "draft", "New name"), make("customer_privacy", "customer-privacy-v1", "published", "Privacy Policy"), make("customer_terms", "customer-terms-v1", "archived")]);
    expect(groups.map(({documentKey}) => documentKey)).toEqual(["customer_terms", "customer_privacy", "a_guide"]);
    expect(groups[1]).toMatchObject({title: "Privacy Policy", live: {id: "customer-privacy-v1"}, drafts: [{id: "customer-privacy-v2"}], old: []});
  });
  it("never reuses a version name, including the ones that come with LIA", () => {
    const builtIn = Number(BUILT_IN_DOCUMENTS[0].version.split("-v")[1]);
    expect(nextVersion("customer_terms", [])).toBe(`customer-terms-v${builtIn + 1}`);
    expect(nextVersion("customer_terms", [{documentKey: "customer_terms", version: "customer-terms-v12"}])).toBe("customer-terms-v13");
    expect(nextVersion("driver_guide", [{documentKey: "driver_guide", version: "2026-07"}])).toBe("driver-guide-v1");
    expect(["customer-terms-v3", "2026-07-29"].map(versionLabel)).toEqual(["Version 3", "2026-07-29"]);
  });
  it("finds the built-in text that isn't saved yet", () => {
    expect(missingBuiltIns([])).toHaveLength(3);
    expect(missingBuiltIns(BUILT_IN_DOCUMENTS)).toEqual([]);
  });
  it("reads both saved date styles and writes one", () => {
    expect(["August 28, 2026", "2026-08-28", "soon"].map(legalDay)).toEqual(["2026-08-28", "2026-08-28", ""]);
    expect([legalDateLabel("2026-08-28"), displayLegalDate("2026-08-28"), displayLegalDate("soon")]).toEqual(["August 28, 2026", "August 28, 2026", "soon"]);
    expect(today(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
  it("makes a key the server accepts", () => {
    expect([" Politique d’été! ", "???"].map(documentKeyFrom)).toEqual(["politique_d_ete", ""]);
  });
});

import {describe, expect, it} from "vitest";
import {ADMIN_PERMISSIONS, type ManagedAdminUser} from "@/types/adminAccess";
import {accessEverywhere, accessSummary, ADMIN_AREA_SECTIONS, adminPasswordProblem, makeAdminPassword, samePermissions, sortTeam, withAccess} from "@/utils/adminTeam";

const member = (displayName: string, changes: Partial<ManagedAdminUser> = {}): ManagedAdminUser => ({uid: displayName, email: `${displayName}@example.com`, displayName, role: "staff_admin", permissions: {}, isActive: true, createdAt: null, lastWorkspaceAccessAt: null, ...changes});

describe("admin team", () => {
  it("offers every permission exactly once", () => {
    const offered = ADMIN_AREA_SECTIONS.flatMap(({areas}) => areas.map(({permission}) => permission));
    expect([...offered].sort()).toEqual([...ADMIN_PERMISSIONS].sort());
    expect(ADMIN_AREA_SECTIONS.flatMap(({areas}) => areas).find(({permission}) => permission === "finance")?.name).toBe("Payouts & refunds, Platform revenue");
  });

  it("sets one area or all of them", () => {
    expect(withAccess({orders: "read"}, "orders", "none")).toEqual({});
    expect(withAccess({orders: "read"}, "support", "write")).toEqual({orders: "read", support: "write"});
    expect(accessEverywhere("write")).toMatchObject({overview: "read", orders: "write"});
    expect(accessEverywhere("none")).toEqual({});
    expect(samePermissions({orders: "read"}, {orders: "write"})).toBe(false);
  });

  it("describes access in a few words", () => {
    expect(accessSummary({})).toBe("Can’t open anything");
    expect(accessSummary({overview: "write"})).toBe("Can view 1 area");
    expect(accessSummary({orders: "write"})).toBe("Can edit 1 area");
    expect(accessSummary({orders: "write", support: "write", reports: "read"})).toBe("Can edit 2 areas and view 1 more");
  });

  it("puts the master admin first and turned-off accounts last", () => {
    const team = sortTeam([member("Ann", {isActive: false}), member("Zoe"), member("Ben"), member("Max", {role: "master_admin"})]);
    expect(team.map(({displayName}) => displayName)).toEqual(["Max", "Ben", "Zoe", "Ann"]);
  });

  it("makes passwords the server accepts", () => {
    expect(adminPasswordProblem("Short1")).toBe("Use at least 12 characters.");
    expect(adminPasswordProblem("alllowercase1")).toBe("Add an uppercase letter.");
    const made = Array.from({length: 50}, makeAdminPassword);
    expect(made.every((password) => password.length === 19 && adminPasswordProblem(password) === null)).toBe(true);
    expect(new Set(made).size).toBe(50);
  });
});

import {ADMIN_MENU, isAdminGroup, type AdminPage} from "@/config/adminNavigation";
import {REQUEST_TYPES} from "@/config/requestTypes";
import type {AdminAccessLevel, AdminPermission, AdminPermissions, ManagedAdminUser} from "@/types/adminAccess";

export interface AdminArea {
  permission: AdminPermission;
  /** The pages this opens, named as in the menu. */
  name: string;
  /** False where there is nothing to change, only things to read. */
  canEdit: boolean;
}

/** Everything a staff admin can be given, in the menu's order and groups. */
export const ADMIN_AREA_SECTIONS: {section: string; areas: AdminArea[]}[] = (() => {
  const sections: {section: string; areas: AdminArea[]}[] = [];
  const pages = ADMIN_MENU.flatMap((entry): {name: string; permission: AdminPage["permission"]; section: string}[] => isAdminGroup(entry)
    ? entry.pages.map((page) => ({...page, section: entry.name}))
    : entry.permission === "requests"
      /* One page, but each kind of request is given on its own. */
      ? REQUEST_TYPES.map(({name, permission}) => ({name, permission, section: entry.name}))
      : [{...entry, section: "Every day"}]);
  for (const {name, section, permission} of pages) {
    if (permission === "any" || permission === "master" || permission === "requests") continue;
    /* One permission can open more than one page. */
    const known = sections.flatMap(({areas}) => areas).find((area) => area.permission === permission);
    if (known) {
      known.name = `${known.name}, ${name}`;
      continue;
    }
    let group = sections.find((item) => item.section === section);
    if (!group) sections.push(group = {section, areas: []});
    group.areas.push({permission, name, canEdit: permission !== "overview"});
  }
  return sections;
})();

const AREAS = ADMIN_AREA_SECTIONS.flatMap(({areas}) => areas);

export type AreaAccess = AdminAccessLevel | "none";

export function withAccess(permissions: AdminPermissions, permission: AdminPermission, access: AreaAccess): AdminPermissions {
  const next = {...permissions};
  if (access === "none") delete next[permission];
  else next[permission] = access;
  return next;
}

/** The same access everywhere, except that areas with nothing to change stay view only. */
export function accessEverywhere(access: AreaAccess): AdminPermissions {
  if (access === "none") return {};
  return Object.fromEntries(AREAS.map(({permission, canEdit}) => [permission, canEdit ? access : "read"]));
}

export function samePermissions(first: AdminPermissions, second: AdminPermissions): boolean {
  return AREAS.every(({permission}) => first[permission] === second[permission]);
}

const areas = (count: number) => `${count} ${count === 1 ? "area" : "areas"}`;

/** "Can edit 3 areas and view 2 more" */
export function accessSummary(permissions: AdminPermissions): string {
  const edit = AREAS.filter(({permission, canEdit}) => canEdit && permissions[permission] === "write").length;
  const view = AREAS.filter(({permission}) => permissions[permission]).length - edit;
  if (edit === 0 && view === 0) return "Can’t open anything";
  if (edit === 0) return `Can view ${areas(view)}`;
  return `Can edit ${areas(edit)}${view > 0 ? ` and view ${view} more` : ""}`;
}

/** The master admin first, then people who can sign in, then the rest, each by name. */
export function sortTeam(users: ManagedAdminUser[]): ManagedAdminUser[] {
  const rank = ({role, isActive}: ManagedAdminUser) => role === "master_admin" ? 0 : isActive ? 1 : 2;
  return [...users].sort((first, second) => rank(first) - rank(second) || memberName(first).localeCompare(memberName(second)));
}

export const memberName = ({displayName, email}: Pick<ManagedAdminUser, "displayName" | "email">) => displayName || email;

/** What is wrong with a first password, by the server's rules for admins. */
export function adminPasswordProblem(password: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (!/[a-z]/.test(password)) return "Add a lowercase letter.";
  if (!/[A-Z]/.test(password)) return "Add an uppercase letter.";
  if (!/\d/.test(password)) return "Add a number.";
  return null;
}

/* No letters or numbers that look alike, because people may type it from a message. */
const PASSWORD_CHARACTERS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A random first password like "abcD-eF2g-hJ3k-Lm4n". */
export function makeAdminPassword(): string {
  for (;;) {
    /* Skip the few highest values, so every character is equally likely. */
    const limit = 256 - (256 % PASSWORD_CHARACTERS.length);
    const picked: string[] = [];
    while (picked.length < 16) {
      for (const value of crypto.getRandomValues(new Uint8Array(32))) {
        if (value < limit && picked.length < 16) picked.push(PASSWORD_CHARACTERS[value % PASSWORD_CHARACTERS.length]);
      }
    }
    const password = picked.join("").replace(/(.{4})(?=.)/g, "$1-");
    if (!adminPasswordProblem(password)) return password;
  }
}

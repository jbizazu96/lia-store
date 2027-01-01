import type {LucideIcon} from "lucide-react";

export interface SearchablePage {
  name: string;
  /** Its group, or what it is for. */
  note: string;
  href: string;
  icon: LucideIcon;
}

const MOST = 8;

/** The pages whose words start with what was typed, by name first. Everything when nothing is typed. */
export function findAdminPages(pages: SearchablePage[], typed: string): SearchablePage[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return pages.slice(0, MOST);
  const has = (text: string) => {
    const parts = text.toLowerCase().split(/[^a-z0-9]+/);
    return words.every((word) => parts.some((part) => part.startsWith(word)));
  };
  const byName = pages.filter(({name}) => has(name));
  return [...byName, ...pages.filter((page) => !byName.includes(page) && has(`${page.name} ${page.note}`))].slice(0, MOST);
}

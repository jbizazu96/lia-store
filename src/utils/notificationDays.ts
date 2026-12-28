export interface NotificationDay<Item> {
  label: "Today" | "Yesterday" | "Earlier";
  items: Item[];
}

/** Groups a newest-first list under Today, Yesterday and Earlier. */
export function groupByDay<Item extends {createdAt: Date}>(items: Item[], now: Date): Array<NotificationDay<Item>> {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const days: Array<NotificationDay<Item>> = [];
  for (const item of items) {
    const label = item.createdAt >= today ? "Today" : item.createdAt >= yesterday ? "Yesterday" : "Earlier";
    const last = days.at(-1);
    if (last?.label === label) last.items.push(item);
    else days.push({label, items: [item]});
  }
  return days;
}

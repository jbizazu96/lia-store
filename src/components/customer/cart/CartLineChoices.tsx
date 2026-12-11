/*
|--------------------------------------------------------------------------
| Cart Line Choices
|--------------------------------------------------------------------------
|
| Shows a restaurant line's picked options and note under the item name,
| for example "Protein: Beef (+$2.00)" and "Sides: Rice, Plantain".
|
*/

import type {CartItemChoice} from "@/types/optionGroup";

interface CartLineChoicesProps {
  choices?: Pick<CartItemChoice, "groupName" | "name" | "price">[];
  specialInstructions?: string;
  className?: string;
}

export function CartLineChoices({choices, specialInstructions, className = ""}: CartLineChoicesProps) {
  const list = choices ?? [];
  if (list.length === 0 && !specialInstructions) return null;

  /* Group picks under their group name, keeping the restaurant's order. */
  const groups: Array<{name: string; picks: string[]}> = [];
  list.forEach((choice) => {
    const label = choice.price > 0 ? `${choice.name} (+$${choice.price.toFixed(2)})` : choice.name;
    const existing = groups.find((group) => group.name === choice.groupName);
    if (existing) existing.picks.push(label);
    else groups.push({name: choice.groupName, picks: [label]});
  });

  return (
    <div className={`space-y-0.5 text-xs leading-4 text-gray-500 ${className}`}>
      {groups.map((group) => (
        <p key={group.name}>
          <span className="font-medium text-gray-600">{group.name}:</span> {group.picks.join(", ")}
        </p>
      ))}
      {specialInstructions && (
        <p className="italic">Note: {specialInstructions}</p>
      )}
    </div>
  );
}

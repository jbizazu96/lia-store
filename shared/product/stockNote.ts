/* Nothing to say between a few and many. */
export function stockNote(stock: number): {text: string; low: boolean} | null {
  if (stock <= 0) return null;
  if (stock <= 5) return {text: `Only ${stock} left`, low: true};
  return stock > 20 ? {text: "Many in stock", low: false} : null;
}

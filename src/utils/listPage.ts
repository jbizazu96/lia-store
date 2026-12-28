/** One page of a list that is already loaded. Pages past the end show the last one. */
export function listPage<Item>(items: Item[], requestedPage: number, pageSize: number): {items: Item[]; page: number; hasNext: boolean} {
  const lastPage = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(Math.max(1, requestedPage), lastPage);
  return {items: items.slice((page - 1) * pageSize, page * pageSize), page, hasNext: page < lastPage};
}

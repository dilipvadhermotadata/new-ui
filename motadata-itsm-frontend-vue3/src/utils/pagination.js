// Smallest selectable page size — below this a list can never span more than
// one page, so the pagination bar carries no information.
export const MIN_ITEMS_FOR_PAGINATION = 10

export function shouldShowPagination(total) {
  return (total || 0) > MIN_ITEMS_FOR_PAGINATION
}

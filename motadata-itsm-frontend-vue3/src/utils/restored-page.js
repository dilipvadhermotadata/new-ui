/**
 * Page a list should open on, given its stored page data.
 *
 * Assign this synchronously in the setup body — never in onMounted.
 * FlotoPaginatedList reads its `page` prop while it mounts, which happens
 * before the parent view's onMounted runs, so a value assigned there arrives
 * too late and the list has already fetched offset 0. The Vue 2 originals did
 * this in created() for the same reason.
 *
 * @param {{ current?: number }} pageData Stored page data, may be empty.
 * @returns {number} Restored page, or 1 when nothing usable is stored.
 */
export function restoredPageFrom(pageData) {
  return (pageData || {}).current || 1
}

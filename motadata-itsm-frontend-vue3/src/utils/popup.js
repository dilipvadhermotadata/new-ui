/**
 * `getPopupContainer` value that mounts an Ant Design overlay at
 * `document.body` so it isn't clipped by an ancestor's `overflow`.
 *
 * Pair with `v-floto-popup-scroll` on the scroll container — the directive
 * shifts/clips the body-mounted popup so it appears to belong to the
 * scrolling region.
 *
 * Usage on any picker:
 *   <FlotoDepartmentPicker :get-popup-container="popupAtBody" ... />
 */
export const popupAtBody = () => document.body

/**
 * provide/inject key: a container that wraps a form in a bounded, overflow-hidden
 * shell (e.g. FieldsFormModal) provides `popupAtBody` under it, and every
 * FlotoDropdownPicker / FlotoTreePicker inside honours it unless given its own
 * `get-popup-container`. Pair the provider with `v-floto-popup-scroll`.
 */
export const POPUP_CONTAINER_KEY = 'flotoPopupContainer'

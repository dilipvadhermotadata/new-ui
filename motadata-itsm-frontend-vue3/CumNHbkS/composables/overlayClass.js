export const OVERLAY_CLASS = 'm-overlay'

/**
 * Merge the stable overlay marker class with an optional caller-supplied class.
 * @param {string} [extra] caller's class string (may be undefined/empty)
 * @returns {string}
 */
export function withOverlayClass(extra) {
  return extra ? `${OVERLAY_CLASS} ${extra}` : OVERLAY_CLASS
}

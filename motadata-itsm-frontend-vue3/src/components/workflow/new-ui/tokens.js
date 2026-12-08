/**
 * new-ui design tokens for the redesigned Advanced Workflow builder.
 *
 * The redesign reuses the application's existing palette (see `@utils/color`)
 * and CSS custom properties (`--primary`, `--border-color`, …). This module is
 * the SINGLE source of truth for the few node-specific mappings the new visual
 * language needs (per-type accent colour, port colour by connection label,
 * validation colours). Keep it presentational only — no behaviour lives here.
 *
 * Colours are resolved from `colors` so a future palette change flows through
 * automatically. CSS-variable equivalents are noted for components that prefer
 * theme-reactive vars in their <style> blocks.
 */
import { colors } from '@utils/color'
import { NODE_TYPES } from '@constants/workflowTypes'

/**
 * Accent colour per node type. Drives the node icon tint, the type pill accent
 * and the selected-state affordances. Conditional-flow nodes (if_else, branch)
 * use orange per the new design; trigger is primary blue, actions are green.
 */
export const NODE_TYPE_COLOR = {
  [NODE_TYPES.trigger]: colors.primary,
  [NODE_TYPES.action]: colors.success,
  [NODE_TYPES.if_else]: colors.orange,
  [NODE_TYPES.branch]: colors.orange,
  // Merge node = blue per design; token defined as --merge-node in variable.less.
  [NODE_TYPES.merge]: 'var(--merge-node)',
  [NODE_TYPES.wait_node]: colors.yellow,
  [NODE_TYPES.loop]: colors.purple,
}

/** Fallback accent when a node type is unknown. */
export const DEFAULT_NODE_COLOR = colors.primary

/**
 * Connection-port / edge-label colour by connection label.
 * - true / success  → green   (the "happy" path)
 * - false           → red     (the negative branch)
 * - timeout         → amber    (wait-node timeout path)
 * - everything else → primary  (default + branch labels)
 */
export const PORT_COLOR_BY_LABEL = {
  true: colors.success,
  success: colors.success,
  false: colors.error,
  timeout: colors.warning,
}

/**
 * Resolve a node type's accent colour.
 * @param {string} nodeType - a NODE_TYPES value
 * @returns {string} hex colour
 */
export function getNodeColor(nodeType) {
  return NODE_TYPE_COLOR[nodeType] || DEFAULT_NODE_COLOR
}

/**
 * Per-type icon-tile style override. Most node types derive their tile style from
 * the accent colour at 20% alpha (via getTagStyleFromColor). A type listed here
 * pins an exact { backgroundColor, color } per design instead.
 *
 * Merge (design): tile background #579FDD @ 12% opacity, icon glyph #64A2D9.
 */
export const NODE_TYPE_ICON_STYLE = {
  [NODE_TYPES.merge]: {
    backgroundColor: 'var(--merge-node-tile)',
    color: 'var(--merge-node)',
  },
}

/**
 * Resolve the icon-tile style ({ backgroundColor, color }) for a node type.
 * Returns the design override when one exists, otherwise null so callers fall
 * back to the generic accent-tint path (getTagStyleFromColor).
 * @param {string} nodeType - a NODE_TYPES value
 * @returns {{backgroundColor: string, color: string}|null}
 */
export function getNodeIconStyle(nodeType) {
  return NODE_TYPE_ICON_STYLE[nodeType] || null
}

/**
 * Resolve a connection port colour from its label.
 * @param {string} [label] - connection label ('true' | 'false' | 'success' | 'timeout' | branch name | '')
 * @returns {string} hex colour
 */
export function getPortColor(label) {
  if (!label) return colors.primary
  return PORT_COLOR_BY_LABEL[String(label).toLowerCase()] || colors.primary
}

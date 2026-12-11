/**
 * DEV tab: which of our component pages have a page in the developers' Storybook.
 *
 *   DEV             = the developers' Storybook (DEV_SOURCE), mirrored into dev-library/
 *                     by scripts/sync-dev-library.mjs and served at /dev-library/
 *   DEV SUGGESTED   = their library (same M* components) made consistent + rules
 *                     (stories/_proposed/rules.js RULES[key].dev)
 *   CODE            = our pages: the product code as it renders today
 *   CODE SUGGESTED  = the proposed design system (stories/_proposed) + rules (RULES[key].code)
 *
 * code: true = the component has a CODE SUGGESTED page (stories/_proposed/specs).
 * To add a component: add a line here, run `npm run sync-dev`, and add its rules
 * (dev and code) to stories/_proposed/rules.js.
 * A story of ours opens the developers' story with the same id suffix
 * (components-alert--types → feedback-alert--types); with no such story, their
 * Docs page for the component.
 */
export const DEV_SOURCE = 'https://motadata-ui-storybook.surge.sh'

export const DEV_COMPONENTS = [
  { key: 'Alert', ours: 'components-alert', devTitle: 'Feedback/Alert', dev: 'feedback-alert', code: true },
  { key: 'AutoComplete', ours: 'components-autocomplete', devTitle: 'Data Entry/AutoComplete', dev: 'data-entry-autocomplete', code: true },
  { key: 'Avatar', ours: 'components-avatar', devTitle: 'Data Display/Avatar', dev: 'data-display-avatar', code: true },
  { key: 'Badge', ours: 'components-badge', devTitle: 'Data Display/Badge', dev: 'data-display-badge', code: true },
  { key: 'Button', ours: 'components-button', devTitle: 'General/Button', dev: 'general-button', code: true },
  { key: 'Card', ours: 'components-card', devTitle: 'Data Display/Card', dev: 'data-display-card', code: true },
  { key: 'Checkbox', ours: 'components-checkbox', devTitle: 'Data Entry/Checkbox', dev: 'data-entry-checkbox', code: true },
  { key: 'Collapse', ours: 'components-collapse', devTitle: 'Data Display/Collapse', dev: 'data-display-collapse', code: true },
  { key: 'Comment', ours: 'components-comment', devTitle: 'Data Display/Comment', dev: 'data-display-comment', code: true },
  // Confirm Dialog (2026-12-11): the developers document the product's FlotoConfirmModal; confirm() itself is never called.
  { key: 'ConfirmDialog', ours: 'components-confirm-dialog', devTitle: 'App components/Overlays/FlotoConfirmModal', dev: 'app-components-overlays-flotoconfirmmodal', code: true },
  { key: 'ConfirmBtn', ours: 'components-confirmbtn', devTitle: 'Feedback/ConfirmBtn', dev: 'feedback-confirmbtn', code: true },
  { key: 'DatePicker', ours: 'components-datepicker', devTitle: 'Data Entry/DatePicker', dev: 'data-entry-datepicker', code: true },
  { key: 'Divider', ours: 'layout-divider', devTitle: 'Layout/Divider', dev: 'layout-divider', code: true },
  { key: 'Drawer', ours: 'components-drawer', devTitle: 'Feedback/Drawer', dev: 'feedback-drawer', code: true },
  { key: 'Dropdown', ours: 'components-dropdown', devTitle: 'Navigation/Dropdown', dev: 'navigation-dropdown', code: true },
  // The developers' site has four D components; Empty States is the next one in their list.
  { key: 'EmptyState', ours: 'components-empty-states', devTitle: 'Data Display/Empty States', dev: 'data-display-empty-states', code: true },
  // Not on the developers' site (no DEV mirror): DEV SUGGESTED only, from the product's own use.
  { key: 'Placeholder', ours: 'components-placeholder', devTitle: null, dev: null, code: true },
  // Batch A (2026-12-11). DEV SUGGESTED rules: stories/_proposed/rules-dev-rest-a.js.
  { key: 'Affix', ours: 'layout-affix', devTitle: 'Navigation/Affix', dev: 'navigation-affix', code: false },
  { key: 'FloatButton', ours: 'components-floatbutton', devTitle: 'General/FloatButton', dev: 'general-floatbutton', code: false },
  { key: 'Grid', ours: 'layout-grid', devTitle: 'Layout/Grid', dev: 'layout-grid', code: false },
  { key: 'Layout', ours: 'layout-layout', devTitle: 'Layout/Layout', dev: 'layout-layout', code: false },
  { key: 'Icon', ours: 'components-icon', devTitle: 'General/Icon', dev: 'general-icon', code: false },
]

/** The DEV entry for one of our page ids ('components-alert--types'), or null. */
export const devComponentFor = (ourId) => {
  const prefix = String(ourId || '').split('--')[0]
  return DEV_COMPONENTS.find((c) => c.ours === prefix) || null
}

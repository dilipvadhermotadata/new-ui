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
  { key: 'ConfirmBtn', ours: 'components-confirmbtn', devTitle: 'Feedback/ConfirmBtn', dev: 'feedback-confirmbtn', code: true },
]

/** The DEV entry for one of our page ids ('components-alert--types'), or null. */
export const devComponentFor = (ourId) => {
  const prefix = String(ourId || '').split('--')[0]
  return DEV_COMPONENTS.find((c) => c.ours === prefix) || null
}

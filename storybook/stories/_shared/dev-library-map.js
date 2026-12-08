/**
 * DEV tab: which of our component pages have a page in the developers' Storybook.
 *
 *   DEV        = the developers' Storybook (DEV_SOURCE), mirrored into dev-library/
 *                by scripts/sync-dev-library.mjs and served at /dev-library/
 *   CODE       = our pages: the product code as it renders today
 *   SUGGESTED  = the proposed design system (stories/_proposed)
 *
 * To add a component: add a line here, run `node scripts/sync-dev-library.mjs`.
 * A story of ours opens the developers' story with the same id suffix
 * (components-alert--types → feedback-alert--types); with no such story, their
 * Docs page for the component.
 */
export const DEV_SOURCE = 'https://motadata-ui-storybook.surge.sh'

export const DEV_COMPONENTS = [
  { ours: 'components-alert', devTitle: 'Feedback/Alert', dev: 'feedback-alert' },
  { ours: 'components-autocomplete', devTitle: 'Data Entry/AutoComplete', dev: 'data-entry-autocomplete' },
  { ours: 'components-avatar', devTitle: 'Data Display/Avatar', dev: 'data-display-avatar' },
  { ours: 'components-badge', devTitle: 'Data Display/Badge', dev: 'data-display-badge' },
  { ours: 'components-button', devTitle: 'General/Button', dev: 'general-button' },
]

/** The DEV entry for one of our page ids ('components-alert--types'), or null. */
export const devComponentFor = (ourId) => {
  const prefix = String(ourId || '').split('--')[0]
  return DEV_COMPONENTS.find((c) => c.ours === prefix) || null
}

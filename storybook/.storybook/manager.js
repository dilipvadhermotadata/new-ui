// Storybook interface (manager) setup.
//  - Sidebar like the reference design system: top-level groups are shown as
//    root headings (INTRODUCTION, FOUNDATION, COMPONENTS, LAYOUT, …).
//  - A "DEV | DEV SUGGESTED | CODE | CODE SUGGESTED" switch on the right of the
//    toolbar. It sets the `designMode` global:
//      DEV            ('dev')           the developers' Storybook page for the component,
//                                       mirrored in dev-library/ (stories/_shared/dev-library.js)
//      DEV SUGGESTED  ('dev-suggested') their library (same M* components) made consistent,
//                                       ending with the variant rules (stories/_proposed/rules.js)
//      CODE           ('before')        the product code as it renders today
//      CODE SUGGESTED ('suggested')     the proposed new design system: few variants, clear API,
//                                       states, guidance, migration and rules (stories/_proposed/)
//    DEV and DEV SUGGESTED are offered on the components listed in dev-library-map.js.
//    The CSS-only "After" restyle (stories/_shared/after.css, refinements.js)
//    is kept in the code but no longer offered in the switch.
//  - The switch is only offered on pages that look different in Suggested mode.
//    The preview reports such pages (markSwitchable in
//    stories/_proposed/switch/mode.js); elsewhere a muted note says there is
//    no suggested change, instead of a switch that does nothing.
import React from 'react'
import { addons, types, useGlobals, useChannel, useStorybookState } from 'storybook/manager-api'
import { create } from 'storybook/theming'
import { devComponentFor } from '../stories/_shared/dev-library-map.js'

// One font everywhere: Inter (the product's font), not Storybook's Nunito Sans.
const INTER = "'Inter', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
addons.setConfig({
  sidebar: { showRoots: true },
  theme: create({ base: 'light', fontBase: INTER, fontCode: "ui-monospace, Consolas, monospace" }),
})

const ADDON_ID = 'serviceops/design-mode'
const SWITCHABLE_EVENT = 'serviceops/design-mode/switchable'

// Pages (story or docs ids) that reported a CODE | CODE SUGGESTED difference.
const switchable = new Set()

// The four tabs. DEV and DEV SUGGESTED follow the developers' published site.
const TABS = [
  { value: 'dev', label: 'DEV', color: '#0369a1', title: "The developers' Storybook page, exactly as published (motadata-ui-storybook)", mirror: true },
  { value: 'dev-suggested', label: 'DEV SUGGESTED', color: '#0f766e', title: "The developers' library made consistent: one variant per use case, with rules", dev: true },
  { value: 'before', label: 'CODE', color: '#475569', title: 'The product code as it renders today' },
  { value: 'suggested', label: 'CODE SUGGESTED', color: '#7c3aed', title: 'The proposed design system, from the live use cases, with rules', suggested: true },
]
const MODES = TABS.map((t) => t.value)

function DesignModeSwitch() {
  const [globals, updateGlobals] = useGlobals()
  const { storyId } = useStorybookState()
  const [, rerender] = React.useState(0)
  useChannel(
    {
      [SWITCHABLE_EVENT]: () => {
        if (storyId && !switchable.has(storyId)) {
          switchable.add(storyId)
          rerender((n) => n + 1)
        }
      },
    },
    [storyId]
  )
  const c = devComponentFor(storyId)
  const hasDev = !!c
  // DEV mirrors the developers' page; a component they have no page for gets DEV SUGGESTED only.
  const hasMirror = !!c?.dev
  const hasSuggested = !!c?.code || switchable.has(storyId)
  // 'after' is no longer offered; old links that still carry it open as CODE SUGGESTED.
  const wanted = globals.designMode === 'after' ? 'suggested' : MODES.includes(globals.designMode) ? globals.designMode : 'before'
  if (!hasDev && !hasSuggested) {
    return React.createElement(
      'span',
      {
        title: 'This page looks the same in the suggested design system, so there is nothing to switch.',
        style: { alignSelf: 'center', margin: '0 10px', fontSize: 11, opacity: 0.6, whiteSpace: 'nowrap' },
      },
      'No suggested changes on this page'
    )
  }
  // A mode this page does not have shows as CODE (the page shows the product code).
  let mode = wanted
  if ((mode.startsWith('dev') && !hasDev) || (mode === 'dev' && !hasMirror) || (mode === 'suggested' && !hasSuggested)) mode = 'before'
  const option = (t) =>
    React.createElement(
      'button',
      {
        key: t.value,
        type: 'button',
        title: t.title,
        'aria-pressed': mode === t.value,
        onClick: () => updateGlobals({ designMode: t.value }),
        style: {
          border: 0,
          cursor: 'pointer',
          padding: '0 7px',
          height: 22,
          borderRadius: 3,
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: 0.2,
          whiteSpace: 'nowrap',
          background: mode === t.value ? t.color : 'transparent',
          color: mode === t.value ? '#ffffff' : 'inherit',
        },
      },
      t.label
    )
  return React.createElement(
    'div',
    {
      role: 'group',
      'aria-label': 'Design: DEV, DEV SUGGESTED, CODE or CODE SUGGESTED',
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        padding: 2,
        margin: '0 6px',
        borderRadius: 5,
        border: '1px solid rgba(100,116,139,.35)',
        alignSelf: 'center',
      },
    },
    TABS.filter((t) => (t.mirror ? hasMirror : t.dev ? hasDev : t.suggested ? hasSuggested : true)).map(option)
  )
}

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOLEXTRA,
    title: 'DEV / DEV SUGGESTED / CODE / CODE SUGGESTED',
    match: () => true,
    render: () => React.createElement(DesignModeSwitch),
  })
})

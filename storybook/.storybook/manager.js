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
import { devComponentFor } from '../stories/_shared/dev-library-map.js'

addons.setConfig({
  sidebar: { showRoots: true },
})

const ADDON_ID = 'serviceops/design-mode'
const SWITCHABLE_EVENT = 'serviceops/design-mode/switchable'

// Pages (story or docs ids) that reported a Before | Suggested difference.
const switchable = new Set()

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
  const hasDev = !!devComponentFor(storyId)
  const hasSuggested = switchable.has(storyId)
  if (!hasDev && !hasSuggested) {
    return React.createElement(
      'span',
      {
        title: 'This page looks the same in the suggested design system, so there is nothing to switch.',
        style: { alignSelf: 'center', margin: '0 12px', fontSize: 12, opacity: 0.6, whiteSpace: 'nowrap' },
      },
      'No suggested changes on this page'
    )
  }
  // 'after' is no longer offered; old links that still carry it open as Suggested.
  // A mode this page does not have shows as CODE (the page shows the product code).
  let mode = ['after', 'suggested'].includes(globals.designMode) ? 'suggested' : ['dev', 'dev-suggested'].includes(globals.designMode) ? globals.designMode : 'before'
  if ((mode.startsWith('dev') && !hasDev) || (mode === 'suggested' && !hasSuggested)) mode = 'before'
  const option = (value, label, title) =>
    React.createElement(
      'button',
      {
        key: value,
        type: 'button',
        title,
        'aria-pressed': mode === value,
        onClick: () => updateGlobals({ designMode: value }),
        style: {
          border: 0,
          cursor: 'pointer',
          padding: '0 12px',
          height: 26,
          borderRadius: 4,
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: 0.3,
          whiteSpace: 'nowrap',
          background: mode === value ? { dev: '#0369a1', 'dev-suggested': '#0f766e', before: '#475569', suggested: '#7c3aed' }[value] : 'transparent',
          color: mode === value ? '#ffffff' : 'inherit',
        },
      },
      label
    )
  return React.createElement(
    'div',
    {
      role: 'group',
      'aria-label': 'Design: DEV, DEV SUGGESTED, CODE or CODE SUGGESTED',
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        padding: 2,
        margin: '0 8px',
        borderRadius: 6,
        border: '1px solid rgba(100,116,139,.35)',
        alignSelf: 'center',
      },
    },
    [
      hasDev && option('dev', 'DEV', "The developers' Storybook page for this component (motadata-ui-storybook)"),
      hasDev && option('dev-suggested', 'DEV SUGGESTED', "The developers' library made consistent: one variant per use case, with rules"),
      option('before', 'CODE', 'The product code as it renders today'),
      hasSuggested && option('suggested', 'CODE SUGGESTED', 'The proposed new design system: fewer variants, clear API, with rules'),
    ].filter(Boolean)
  )
}

// Scroll to continue (stories/_shared/scroll-next.js): the preview asks for the
// next and previous pages; offered on docs pages and on the reading sections, not on
// single component stories, which are for trying things out.
const READING = /^(Introduction|Design System Audit|Suggested Design System)\//
const SCROLL_ASK = 'serviceops/scroll-next/ask'
const SCROLL_INFO = 'serviceops/scroll-next/info'
const SCROLL_GO = 'serviceops/scroll-next/go'

/** Sidebar pages in order: a component's docs page stands for the whole component. */
function pages(entries) {
  const all = Object.values(entries || {}).filter((e) => e.type === 'docs' || e.type === 'story')
  const withDocs = new Set(all.filter((e) => e.type === 'docs').map((e) => e.title))
  return all.filter((e) => e.type === 'docs' || !withDocs.has(e.title))
}

function neighbours(api) {
  const cur = api.getCurrentStoryData()
  const list = pages(api.getIndex()?.entries)
  const i = cur ? list.findIndex((e) => e.id === cur.id) : -1
  const enabled = !!cur && (cur.type === 'docs' || READING.test(cur.title || ''))
  return {
    next: enabled && i >= 0 ? list[i + 1] || null : null,
    prev: enabled && i > 0 ? list[i - 1] : null,
  }
}

const label = (e) =>
  e ? `${e.title.split('/').pop()}${e.type === 'story' && e.name && !/^(docs|spec|overview|summary)$/i.test(e.name) ? ` · ${e.name}` : ''}` : ''

addons.register(`${ADDON_ID}/scroll-next`, (api) => {
  api.on(SCROLL_ASK, () => {
    const { next, prev } = neighbours(api)
    api.emit(SCROLL_INFO, { next: !!next, nextTitle: label(next), prev: !!prev, prevTitle: label(prev) })
  })
  api.on(SCROLL_GO, (dir = 'next') => {
    const target = neighbours(api)[dir === 'prev' ? 'prev' : 'next']
    if (target) api.selectStory(target.id)
  })
})

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOLEXTRA,
    title: 'DEV / DEV SUGGESTED / CODE / CODE SUGGESTED',
    match: () => true,
    render: () => React.createElement(DesignModeSwitch),
  })
})

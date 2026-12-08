// Storybook interface (manager) setup.
//  - Sidebar like the reference design system: top-level groups are shown as
//    root headings (INTRODUCTION, FOUNDATION, COMPONENTS, LAYOUT, …).
//  - A "Before | Suggested" switch on the right of the toolbar. It sets the
//    `designMode` global:
//      Before    = the product as it renders today
//      Suggested = the proposed new design system: few variants, clear API,
//                  states, guidance and old → new migration (stories/_proposed/)
//    The CSS-only "After" restyle (stories/_shared/after.css, refinements.js)
//    is kept in the code but no longer offered in the switch.
//  - The switch is only offered on pages that look different in Suggested mode.
//    The preview reports such pages (markSwitchable in
//    stories/_proposed/switch/mode.js); elsewhere a muted note says there is
//    no suggested change, instead of a switch that does nothing.
import React from 'react'
import { addons, types, useGlobals, useChannel, useStorybookState } from 'storybook/manager-api'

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
  if (!switchable.has(storyId)) {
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
  const mode = ['after', 'suggested'].includes(globals.designMode) ? 'suggested' : 'before'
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
          background: mode === value ? { before: '#475569', after: '#16a34a', suggested: '#7c3aed' }[value] : 'transparent',
          color: mode === value ? '#ffffff' : 'inherit',
        },
      },
      label
    )
  return React.createElement(
    'div',
    {
      role: 'group',
      'aria-label': 'Design: before or suggested',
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
      option('before', 'Before', 'The product as it renders today'),
      option('suggested', 'Suggested', 'The proposed new design system: fewer variants, clear API'),
    ]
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
    title: 'Before / Suggested',
    match: () => true,
    render: () => React.createElement(DesignModeSwitch),
  })
})

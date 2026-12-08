/**
 * Components that are NOT replaced by a Suggested component, each with a
 * decision, so every component in the product is accounted for:
 *
 *   nonVisual   used, but renders no UI of its own: kept as a utility
 *   unused      declared in the library / global registry, 0 uses: removed,
 *               or folded into the Suggested component named in `into`
 *   thirdParty  vendor components: kept, used inside a Suggested component
 *
 * Everything else that is used is in a spec's `replaces` (stories/_proposed/specs).
 */
export const nonVisual = [
  { name: 'FlotoModule', file: 'components/_base-module.vue', note: 'Waits for module translations, then renders its slot. Logic only.' },
  { name: 'FlotoThemeComponent', file: 'components/_base-theme-component.vue', note: 'A wrapper <div> that passes the theme class. Logic only.' },
  { name: 'FlotoShortcutHandler', file: 'components/_base-shortcut-handler.vue', note: 'Keyboard shortcuts. Its help panel uses Popover.' },
]

export const unused = [
  { name: 'MCardGrid', into: 'Card', note: 'Card grid: use Grid + Card.' },
  { name: 'MCardMeta', into: 'Card', note: 'Card header slot covers it.' },
  { name: 'MMenuItemGroup', into: 'Menu', note: 'Menu group label.' },
  { name: 'MSelectOptGroup', into: 'Select', note: 'Option groups (group field on options).' },
  { name: 'MTreeSelect', into: 'Select', note: 'Hierarchical options (tree mode for category / location).' },
  { name: 'MInputSearch', into: 'Search & filter', note: 'Search field.' },
  { name: 'MLayoutFooter', into: 'App shell', note: 'Not part of the app layout.' },
  { name: 'MListItem', into: 'Data table', note: 'List variant rows.' },
  { name: 'MListItemMeta', into: 'Data table', note: 'List variant rows.' },
  { name: 'MRate', into: null, note: 'Star rating: no screen uses it. Remove.' },
  { name: 'FlotoTriggerView', into: 'Select', note: 'Picker trigger: one Select trigger.' },
  { name: 'MPopper', into: 'Popover', note: 'Positioning helper: Popover / Tooltip / Menu use one positioning engine.' },
  { name: 'VErrorMessage', into: 'Form field', note: 'Validation message (vee-validate): Form field error text.' },
]

export const thirdParty = [
  { name: 'RecycleScroller', from: 'vue-virtual-scroller', into: 'Data table', note: 'Virtual scrolling for long lists, used inside Data table and the Select menu.' },
  { name: 'DynamicScroller', from: 'vue-virtual-scroller', into: 'Data table', note: 'Same, for rows of different height.' },
  { name: 'DynamicScrollerItem', from: 'vue-virtual-scroller', into: 'Data table', note: 'Row of DynamicScroller.' },
]

export const nonVisualNames = new Set(nonVisual.map((c) => c.name))

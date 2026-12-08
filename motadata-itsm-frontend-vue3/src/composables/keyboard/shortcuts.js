import emitter from '@utils/emitter'
import { shortcutManager } from './shortcut-manager.js'
import { useShortcuts } from './useShortcuts.js'

/**
 * Every scoped shortcut in the app, so a combo cannot be defined twice or
 * collide with one you cannot see from here. To add a module: add a scope
 * below, add its labels to locale/en/shortcuts.json under `shortcutHelpers`,
 * then call `useScopedShortcuts('my-scope', { my_action: () => … })`.
 *
 * An entry with several `keys` is ONE action with a direction — the handler
 * gets the index of the key that fired, and the help lists them on one row.
 */
export const SHORTCUTS = {
  // Registered under a per-module scope name so split view's KeepAlive can
  // silence the records that are cached but not on screen.
  detail: {
    priority: 20,
    // Alt+M / Alt+F live in 'detail-panel' but belong on the page's help.
    helpWith: ['detail-panel'],
    keys: {
      close_current_tab: { keys: 'alt+w', section: 'shortcut_window' },
      close_all_tabs: { keys: 'alt+shift+w', section: 'shortcut_window' },
      // Not the legacy ctrl+left/right, which page through the list behind.
      next_prev_record: { keys: ['alt+]', 'alt+['], section: 'shortcut_navigation' },
      next_prev_content_tab: { keys: ['alt+.', 'alt+,'], section: 'shortcut_navigation' },
      open_close_ai: { keys: 'alt+i', section: 'shortcut_actions' },
      toggle_ai_summary: { keys: 'alt+a', section: 'shortcut_actions' },
      copy_id: { keys: 'alt+c', section: 'shortcut_actions' },
      copy_link: { keys: 'alt+u', section: 'shortcut_actions' },
      open_actions_menu: { keys: 'alt+o', section: 'shortcut_actions' },
    },
  },

  // Owned by the panel, not the detail inside it: minimizing unmounts the
  // detail, so a binding registered there could minimize but never restore.
  'detail-panel': {
    priority: 20,
    // Listed by the detail scope above, so it must not answer Shift+? itself —
    // both are priority 20 and the winner would be arbitrary.
    noHelp: true,
    keys: {
      minimize_restore_drawer: { keys: 'alt+m', section: 'shortcut_window' },
      toggle_small_full_view: { keys: 'alt+f', section: 'shortcut_window' },
    },
  },

  // Bare letters, so this scope stays inactive until the canvas has focus.
  'relationship-graph': {
    priority: 30,
    active: false,
    keys: {
      pan_graph: {
        keys: ['up', 'down', 'left', 'right'],
        section: 'shortcut_navigation',
        repeat: true,
      },
      zoom_in_out: { keys: ['+', '-'], section: 'shortcut_navigation', repeat: true },
      fit_center_nodes: { keys: 'f', section: 'shortcut_navigation' },
      graph_tree_list_view: { keys: ['1', '2', '3'], section: 'shortcut_view' },
      toggle_fullscreen: { keys: 'ctrl+shift+f', section: 'shortcut_view' },
      toggle_minimap: { keys: 'm', section: 'shortcut_ui' },
      toggle_legend: { keys: 'l', section: 'shortcut_ui' },
      reset_layout: { keys: 'r', section: 'shortcut_ui' },
      focus_search: { keys: 'ctrl+f', section: 'shortcut_ui' },
      clear_search_deselect: { keys: 'escape', section: 'shortcut_ui', allowInInput: true },
    },
  },

  // Same action names as the relationship graph on purpose: the two canvases
  // never share a page, and matching names mean one set of labels and one set
  // of keys for a user to learn.
  'superseded-graph': {
    priority: 30,
    active: false,
    keys: {
      pan_graph: {
        keys: ['up', 'down', 'left', 'right'],
        section: 'shortcut_navigation',
        repeat: true,
      },
      zoom_in_out: { keys: ['+', '-'], section: 'shortcut_navigation', repeat: true },
      fit_center_nodes: { keys: 'f', section: 'shortcut_navigation' },
      toggle_fullscreen: { keys: 'ctrl+shift+f', section: 'shortcut_view' },
      reset_layout: { keys: 'r', section: 'shortcut_ui' },
    },
  },
}

export const SECTION_ORDER = [
  'shortcut_window',
  'shortcut_navigation',
  'shortcut_view',
  'shortcut_ui',
  'shortcut_actions',
  'shortcut_help',
]

/** `event` anchors the popover under the clicked button. */
export function openShortcutHelp(event, { scopes } = {}) {
  const rect = event?.currentTarget?.getBoundingClientRect?.()
  emitter.emit('show_shortcut_popover', {
    scopes: scopes || shortcutManager.activeScopes(),
    position: rect ? { x: rect.left, y: rect.bottom + 8 } : null,
  })
}

// Appended to each scope, so a new module gets the help with no wiring. It
// lists that scope and its companions only — never every active scope, or the
// graph's popover would advertise the detail keys of the page behind it.
const helpBinding = (scope, def) => ({
  keys: 'shift+?',
  section: 'shortcut_help',
  labelKey: 'show_shortcut_help',
  handler: () => openShortcutHelp(null, { scopes: [scope, ...(def.helpWith || [])] }),
})

export function buildBindings(defName, handlers, scope = defName) {
  const def = SHORTCUTS[defName]
  const bindings = Object.entries(def.keys).flatMap(([labelKey, spec]) => {
    const handler = handlers[labelKey]
    if (!handler) return []
    const { run, available } = typeof handler === 'function' ? { run: handler } : handler
    const combos = [].concat(spec.keys)
    return combos.map((keys, i) => ({
      ...spec,
      keys,
      available,
      handler: (event) => run(i, event),
      // Only the first key of a set is listed; the rest ride on its row.
      ...(i === 0
        ? { labelKey, display: combos.length > 1 ? combos : undefined }
        : { section: undefined, hideInHelp: true }),
    }))
  })
  return def.noHelp ? bindings : [...bindings, helpBinding(scope, def)]
}

/**
 * `handlers` maps each labelKey to a function `(index, event)`, or to
 * `{ run, available }` when the key must go quiet — and drop out of the help —
 * where its feature does not exist.
 */
export function useScopedShortcuts(defName, handlers, { scope = defName } = {}) {
  const def = SHORTCUTS[defName]
  return useShortcuts(scope, buildBindings(defName, handlers, scope), {
    priority: def.priority,
    active: def.active !== false,
  })
}

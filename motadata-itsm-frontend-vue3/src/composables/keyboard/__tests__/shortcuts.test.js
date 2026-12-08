import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))

import emitter from '@utils/emitter'
import { SHORTCUTS, buildBindings } from '../shortcuts.js'

const byKeys = (bindings, keys) => bindings.find((b) => b.keys === keys)

describe('shortcut registry', () => {
  it('expands a multi-key entry into one help row plus hidden siblings', () => {
    const bindings = buildBindings('relationship-graph', { pan_graph: vi.fn() })
    const listed = bindings.filter((b) => !b.hideInHelp && b.labelKey === 'pan_graph')

    expect(listed).toHaveLength(1)
    expect(listed[0].display).toEqual(['up', 'down', 'left', 'right'])
    expect(['down', 'left', 'right'].every((k) => byKeys(bindings, k).hideInHelp)).toBe(true)
  })

  it('tells the handler which key of the set fired', () => {
    const pan = vi.fn()
    const bindings = buildBindings('relationship-graph', { pan_graph: pan })

    byKeys(bindings, 'right').handler()
    expect(pan.mock.calls[0][0]).toBe(3)
  })

  it('carries per-key flags onto every combo of the set', () => {
    const bindings = buildBindings('relationship-graph', {
      pan_graph: vi.fn(),
      clear_search_deselect: vi.fn(),
    })

    expect(byKeys(bindings, 'left').repeat).toBe(true)
    expect(byKeys(bindings, 'escape').allowInInput).toBe(true)
  })

  it('applies a shared availability gate to every key of the set', () => {
    const available = () => false
    const bindings = buildBindings('detail', {
      next_prev_record: { run: vi.fn(), available },
    })

    expect(byKeys(bindings, 'alt+]').available).toBe(available)
    expect(byKeys(bindings, 'alt+[').available).toBe(available)
  })

  it('skips keys the host declared no handler for', () => {
    const bindings = buildBindings('detail', { copy_link: vi.fn() })
    expect(byKeys(bindings, 'alt+w')).toBeUndefined()
  })

  it('gives every surface scope Shift+? without the host wiring it', () => {
    for (const [name, def] of Object.entries(SHORTCUTS)) {
      if (def.noHelp) continue
      const help = byKeys(buildBindings(name, {}), 'shift+?')
      expect(help?.labelKey, `no help binding for "${name}"`).toBe('show_shortcut_help')
    }
  })

  const helpScopesFor = (defName, scope) => {
    emitter.emit.mockClear()
    byKeys(buildBindings(defName, {}, scope), 'shift+?').handler()
    const [event, payload] = emitter.emit.mock.calls[0]
    expect(event).toBe('show_shortcut_popover')
    return payload.scopes
  }

  it('lists the detail scope together with the panel keys it owns', () => {
    expect(helpScopesFor('detail', 'asset-detail')).toEqual(['asset-detail', 'detail-panel'])
  })

  // The graph sits inside a detail page, so both scopes are active at once —
  // its help must not advertise the detail keys behind it.
  it('lists only its own scope for a scope with no companions', () => {
    expect(helpScopesFor('relationship-graph')).toEqual(['relationship-graph'])
  })

  it('does not let a companion scope answer the help key itself', () => {
    expect(byKeys(buildBindings('detail-panel', {}), 'shift+?')).toBeUndefined()
  })

  // The graph scopes share their action names so one set of labels under
  // shortcutHelpers covers both; a name only superseded uses would render blank.
  it('names every superseded-graph action the way the relationship graph does', () => {
    const known = Object.keys(SHORTCUTS['relationship-graph'].keys)
    expect(
      Object.keys(SHORTCUTS['superseded-graph'].keys).filter((k) => !known.includes(k))
    ).toEqual([])
  })

  // Two canvases that behave alike must not need two sets of keys learned.
  it('binds a shared graph action to the same combo in both scopes', () => {
    const relation = SHORTCUTS['relationship-graph'].keys
    for (const [action, spec] of Object.entries(SHORTCUTS['superseded-graph'].keys)) {
      expect(spec.keys, `"${action}" differs between the graph scopes`).toEqual(
        relation[action].keys
      )
    }
  })

  it('defines no combo twice within a scope', () => {
    for (const [name, def] of Object.entries(SHORTCUTS)) {
      const combos = Object.values(def.keys).flatMap((s) => [].concat(s.keys))
      expect(new Set(combos).size, `duplicate combo in "${name}"`).toBe(combos.length)
    }
  })
})

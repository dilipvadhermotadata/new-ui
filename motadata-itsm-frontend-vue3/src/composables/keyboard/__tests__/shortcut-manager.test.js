import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { parseCombo, eventMatches, formatCombo } from '../keys.js'
import { shortcutManager } from '../shortcut-manager.js'

const press = (key, opts = {}, target = document.body) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts })
  target.dispatchEvent(e)
  return e
}

describe('keys', () => {
  it('parses modifiers and key', () => {
    expect(parseCombo('ctrl+shift+f')).toMatchObject({ ctrl: true, shift: true, key: 'f' })
  })

  it('parses a literal plus', () => {
    expect(parseCombo('+').key).toBe('+')
  })

  it('maps aliases (esc, arrows)', () => {
    expect(parseCombo('esc').key).toBe('escape')
    expect(parseCombo('up').key).toBe('arrowup')
  })

  it('matches exact modifier state', () => {
    const p = parseCombo('ctrl+f')
    expect(eventMatches(p, new KeyboardEvent('keydown', { key: 'f', ctrlKey: true }))).toBe(true)
    expect(eventMatches(p, new KeyboardEvent('keydown', { key: 'f' }))).toBe(false)
    expect(
      eventMatches(p, new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, altKey: true }))
    ).toBe(false)
  })

  it('accepts meta as ctrl for mac', () => {
    const p = parseCombo('ctrl+f')
    expect(eventMatches(p, new KeyboardEvent('keydown', { key: 'f', metaKey: true }))).toBe(true)
  })

  it('accepts the shifted twin for + and ?', () => {
    expect(eventMatches(parseCombo('+'), new KeyboardEvent('keydown', { key: '=' }))).toBe(true)
    expect(
      eventMatches(
        parseCombo('shift+?'),
        new KeyboardEvent('keydown', { key: '?', shiftKey: true })
      )
    ).toBe(true)
  })

  it('formats combos as display chips', () => {
    expect(formatCombo('ctrl+shift+f')).toEqual(['Ctrl', 'Shift', 'F'])
    expect(formatCombo('up')).toEqual(['↑'])
  })
})

describe('shortcutManager', () => {
  let hit

  beforeEach(() => {
    hit = vi.fn()
    shortcutManager.setEnabled(true)
  })

  afterEach(() => {
    shortcutManager.unregister('a')
    shortcutManager.unregister('b')
  })

  it('fires a matching binding and prevents default', () => {
    shortcutManager.register('a', { bindings: [{ keys: 'f', handler: hit }] })
    const e = press('f')
    expect(hit).toHaveBeenCalledOnce()
    expect(e.defaultPrevented).toBe(true)
  })

  it('higher-priority scope shadows lower', () => {
    const low = vi.fn()
    shortcutManager.register('a', { priority: 10, bindings: [{ keys: 'f', handler: low }] })
    shortcutManager.register('b', { priority: 30, bindings: [{ keys: 'f', handler: hit }] })
    press('f')
    expect(hit).toHaveBeenCalledOnce()
    expect(low).not.toHaveBeenCalled()
  })

  it('inactive scopes are skipped', () => {
    shortcutManager.register('a', { bindings: [{ keys: 'f', handler: hit }] })
    shortcutManager.setActive('a', false)
    press('f')
    expect(hit).not.toHaveBeenCalled()
  })

  it('ignores keys while typing in an input', () => {
    shortcutManager.register('a', { bindings: [{ keys: 'f', handler: hit }] })
    const input = document.createElement('input')
    document.body.appendChild(input)
    press('f', {}, input)
    expect(hit).not.toHaveBeenCalled()
    input.remove()
  })

  it('allowInInput bindings still fire while typing', () => {
    shortcutManager.register('a', {
      bindings: [{ keys: 'escape', handler: hit, allowInInput: true }],
    })
    const input = document.createElement('input')
    document.body.appendChild(input)
    press('Escape', {}, input)
    expect(hit).toHaveBeenCalledOnce()
    input.remove()
  })

  it('drops repeats unless the binding opts in', () => {
    const pan = vi.fn()
    shortcutManager.register('a', {
      bindings: [
        { keys: 'f', handler: hit },
        { keys: 'up', handler: pan, repeat: true },
      ],
    })
    press('f', { repeat: true })
    press('ArrowUp', { repeat: true })
    expect(hit).not.toHaveBeenCalled()
    expect(pan).toHaveBeenCalledOnce()
  })

  it('the master enable flag silences everything', () => {
    shortcutManager.register('a', { bindings: [{ keys: 'f', handler: hit }] })
    shortcutManager.setEnabled(false)
    press('f')
    expect(hit).not.toHaveBeenCalled()
  })

  it('unregister removes the scope', () => {
    shortcutManager.register('a', { bindings: [{ keys: 'f', handler: hit }] })
    shortcutManager.unregister('a')
    press('f')
    expect(hit).not.toHaveBeenCalled()
  })

  it('list() exposes bindings without handlers, for help UIs', () => {
    shortcutManager.register('a', {
      bindings: [{ keys: 'f', handler: hit, section: 'nav', labelKey: 'fit' }],
    })
    expect(shortcutManager.list('a')).toEqual([{ keys: 'f', section: 'nav', labelKey: 'fit' }])
  })
})

describe('availability and Alt-menu suppression', () => {
  const hit = vi.fn()

  afterEach(() => {
    shortcutManager.unregister('a')
    vi.clearAllMocks()
  })

  it('list() omits bindings whose available() is false', () => {
    shortcutManager.register('a', {
      bindings: [
        { keys: 'x', handler: hit, section: 's', labelKey: 'on', available: () => true },
        { keys: 'y', handler: hit, section: 's', labelKey: 'off', available: () => false },
      ],
    })
    expect(shortcutManager.list('a').map((b) => b.labelKey)).toEqual(['on'])
  })

  it('unavailable bindings do not fire or preventDefault', () => {
    shortcutManager.register('a', {
      bindings: [{ keys: 'x', handler: hit, available: () => false }],
    })
    const e = press('x')
    expect(hit).not.toHaveBeenCalled()
    expect(e.defaultPrevented).toBe(false)
  })

  it('swallows the Alt keyup after an Alt combo, so the browser menu stays shut', () => {
    shortcutManager.register('a', { bindings: [{ keys: 'alt+m', handler: hit }] })
    press('m', { altKey: true })
    const up = new KeyboardEvent('keyup', { key: 'Alt', bubbles: true, cancelable: true })
    window.dispatchEvent(up)
    expect(up.defaultPrevented).toBe(true)
  })

  it('a fresh bare-Alt press clears a stale swallow (lost keyup)', () => {
    shortcutManager.register('a', { bindings: [{ keys: 'alt+m', handler: hit }] })
    press('m', { altKey: true }) // combo handled; its keyup is then "lost"
    press('Alt') // user later presses Alt deliberately
    const up = new KeyboardEvent('keyup', { key: 'Alt', bubbles: true, cancelable: true })
    window.dispatchEvent(up)
    expect(up.defaultPrevented).toBe(false)
  })
})

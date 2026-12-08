import { describe, it, expect } from 'vitest'

import { parseCombo, eventMatches, formatCombo } from '../keys.js'

const key = (k, mods = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
})

describe('parseCombo', () => {
  it('splits modifiers from the key', () => {
    expect(parseCombo('ctrl+shift+f')).toEqual({
      ctrl: true,
      shift: true,
      alt: false,
      meta: false,
      key: 'f',
    })
  })

  it('resolves aliases to their event.key name', () => {
    expect(parseCombo('esc').key).toBe('escape')
    expect(parseCombo('up').key).toBe('arrowup')
    expect(parseCombo('right').key).toBe('arrowright')
  })

  // '+' is also the separator, so a literal '+' would vanish on split.
  it('survives a literal plus, alone and after a modifier', () => {
    expect(parseCombo('+')).toMatchObject({ key: '+', ctrl: false })
    expect(parseCombo('ctrl++')).toMatchObject({ key: '+', ctrl: true })
  })

  it('is case-insensitive', () => {
    expect(parseCombo('ALT+W')).toEqual(parseCombo('alt+w'))
  })
})

describe('eventMatches', () => {
  it('matches a plain key only when no modifier is held', () => {
    const f = parseCombo('f')
    expect(eventMatches(f, key('f'))).toBe(true)
    expect(eventMatches(f, key('f', { ctrlKey: true }))).toBe(false)
    expect(eventMatches(f, key('g'))).toBe(false)
  })

  it('accepts Cmd wherever Ctrl is declared, so mac gets ⌘ for free', () => {
    const combo = parseCombo('ctrl+f')
    expect(eventMatches(combo, key('f', { ctrlKey: true }))).toBe(true)
    expect(eventMatches(combo, key('f', { metaKey: true }))).toBe(true)
  })

  it('requires Alt to match exactly', () => {
    const combo = parseCombo('alt+w')
    expect(eventMatches(combo, key('w', { altKey: true }))).toBe(true)
    expect(eventMatches(combo, key('w'))).toBe(false)
  })

  // '+' is Shift+'=' on many layouts, so the shifted twin has to be accepted
  // and Shift must not be compared for those keys.
  it('accepts the shifted twin of +, - and ?', () => {
    expect(eventMatches(parseCombo('+'), key('=', { shiftKey: true }))).toBe(true)
    expect(eventMatches(parseCombo('+'), key('+'))).toBe(true)
    expect(eventMatches(parseCombo('-'), key('_', { shiftKey: true }))).toBe(true)
    expect(eventMatches(parseCombo('shift+?'), key('/', { shiftKey: true }))).toBe(true)
  })

  it('is case-insensitive about the pressed key', () => {
    expect(eventMatches(parseCombo('shift+w'), key('W', { shiftKey: true }))).toBe(true)
  })

  it('never matches a combo with no key', () => {
    expect(
      eventMatches({ ctrl: true, shift: false, alt: false, meta: false, key: null }, key('f'))
    ).toBe(false)
  })
})

describe('formatCombo', () => {
  it('orders the chips Ctrl, Alt, Shift, key', () => {
    expect(formatCombo('ctrl+shift+f')).toEqual(['Ctrl', 'Shift', 'F'])
    expect(formatCombo('alt+shift+w')).toEqual(['Alt', 'Shift', 'W'])
  })

  it('renders arrows and named keys for display', () => {
    expect(formatCombo('up')).toEqual(['↑'])
    expect(formatCombo('down')).toEqual(['↓'])
    expect(formatCombo('esc')).toEqual(['Escape'])
  })

  it('uppercases single characters but leaves the punctuation keys alone', () => {
    expect(formatCombo('alt+]')).toEqual(['Alt', ']'])
    expect(formatCombo('+')).toEqual(['+'])
  })
})

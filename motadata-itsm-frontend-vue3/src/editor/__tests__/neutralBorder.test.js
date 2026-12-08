import { describe, expect, it } from 'vitest'
import { NEUTRAL_BORDER_COLOR, neutralizeBorderColor } from '../neutralBorder'

// Minimal CSSStyleDeclaration stand-in: jsdom never reports Chrome's `initial` color.
const styleOf = (props) => ({
  getPropertyValue: (name) => props[name] ?? '',
  setProperty: (name, value) => (props[name] = value),
  props,
})

describe('neutralizeBorderColor', () => {
  it.each(['', 'initial', 'currentcolor'])('greys a drawn border whose color is %j', (color) => {
    const style = styleOf({ 'border-top-style': 'solid', 'border-top-color': color })
    neutralizeBorderColor(style)
    expect(style.props['border-top-color']).toBe(NEUTRAL_BORDER_COLOR)
  })

  it('keeps explicit colors and leaves undrawn sides alone', () => {
    const style = styleOf({
      'border-top-style': 'solid',
      'border-top-color': 'rgb(0, 120, 212)',
      'border-left-style': 'none',
    })
    neutralizeBorderColor(style)
    expect(style.props['border-top-color']).toBe('rgb(0, 120, 212)')
    expect(style.props['border-left-color']).toBeUndefined()
  })
})

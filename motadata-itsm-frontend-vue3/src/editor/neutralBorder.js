// Same grey as toolbar tables. A pasted border that names no color would otherwise take the
// text color (near-black). A hex, not a theme variable: it is saved into emailed HTML.
export const NEUTRAL_BORDER_COLOR = '#ced4da'

const SIDES = ['top', 'right', 'bottom', 'left']

// Only sides that actually draw get a color, so borderless cells (signatures) stay borderless.
export const neutralizeBorderColor = (style) => {
  for (const side of SIDES) {
    const lineStyle = style.getPropertyValue(`border-${side}-style`)
    if (!lineStyle || lineStyle === 'none' || lineStyle === 'hidden') continue
    const color = style.getPropertyValue(`border-${side}-color`)
    // Chrome reports an omitted shorthand color as `initial`; jsdom as ''.
    if (!color || /^(currentcolor|initial)$/i.test(color)) {
      style.setProperty(`border-${side}-color`, NEUTRAL_BORDER_COLOR)
    }
  }
  return style
}

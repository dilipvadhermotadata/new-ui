// <MAvatar> → <DsAvatar>. Every avatar in the product is square (FlotoUserAvatar),
// so the suggested avatar is square whatever `shape` the call passes.
import { h, Comment, Fragment, Text } from 'vue'
import DsAvatar from '../../DsAvatar.vue'

/** True when a slot renders something visible (FlotoUserAvatar passes an empty <slot />). */
const filled = (nodes = []) =>
  nodes.some((n) =>
    n.type === Comment ? false
    : n.type === Text ? String(n.children).trim() !== ''
    : n.type === Fragment ? filled(n.children)
    : true
  )

/** Plain text of slot nodes ("PS"), or '' when the slot holds elements. */
const textOf = (nodes = []) =>
  nodes.map((n) => (n.type === Text ? String(n.children) : n.type === Fragment ? textOf(n.children) : typeof n.children === 'string' ? n.children : '')).join('').trim()

/** Free background colours (style="background-color:#…") are dropped: the colour comes from the name (solid tones). */
// A hand-set border (stacks use "2px solid page colour") becomes our ring, drawn on the rounded tile.
const withoutBackground = (style) => {
  if (!style) return style
  if (typeof style === 'string') return style.replace(/(background(-color)?|color|border)\s*:[^;]+;?/gi, '')
  const { background, backgroundColor, 'background-color': bc, color, border, ...rest } = style
  return rest
}
const hasBorder = (style) => (typeof style === 'string' ? /border\s*:/i.test(style) : !!style?.border)

export default (p, slots) => {
  const text = slots.default?.()
  const icon = slots.icon?.()
  const letters = textOf(text)
  const name = p.alt && p.alt !== 'Avatar' ? p.alt : letters
  return h(
    DsAvatar,
    {
      src: p.src || undefined,
      name,
      // Initials written in the slot ("PS") stay two letters (approved prototype: two letters everywhere).
      initials: letters && !/\s/.test(letters) && letters.length <= 3 ? letters : undefined,
      size: p.size ?? 50,
      class: [p.class, hasBorder(p.style) && 'ds-avatar--ring'],
      style: withoutBackground(p.style),
    },
    // Text initials become our two letters; other slot content (and icons) pass through.
    filled(text) && !letters ? { default: () => text } : filled(icon) ? { icon: () => icon } : {}
  )
}

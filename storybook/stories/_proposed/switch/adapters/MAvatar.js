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

export default (p, slots) => {
  const text = slots.default?.()
  const icon = slots.icon?.()
  return h(
    DsAvatar,
    {
      src: p.src || undefined,
      name: p.alt && p.alt !== 'Avatar' ? p.alt : '',
      size: p.size ?? 50,
      class: p.class,
      style: p.style,
    },
    {
      ...(filled(text) ? { default: () => text } : filled(icon) ? { icon: () => icon } : {}),
    }
  )
}

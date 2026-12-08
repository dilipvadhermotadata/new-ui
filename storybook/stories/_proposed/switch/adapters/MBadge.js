// <MBadge> → DsBadge count / dot. Same red count pill as the product
// (20px, --secondary-red-dark, white ring), same corner position on the icon.
import { h, Comment, Fragment, Text } from 'vue'
import DsBadge from '../../DsBadge.vue'

const STATUS = { success: 'success', processing: 'info', error: 'danger', warning: 'warning', default: 'neutral' }
const filled = (nodes = []) =>
  nodes.some((n) => (n.type === Comment ? false : n.type === Text ? String(n.children).trim() !== '' : n.type === Fragment ? filled(n.children) : true))

const RED = { '--ds-c-solid': 'var(--secondary-red-dark, var(--secondary-red))' }

export default (p, slots, { bool }) => {
  const child = slots.default?.()
  const hasChild = filled(child)
  const dot = bool(p.dot)
  const showZero = bool(p.showZero)
  const n = p.count === undefined || p.count === null || p.count === '' ? undefined : p.count
  const over = Number(p.overflowCount ?? 99)

  // Status dot with text: "● Online".
  if (p.status || (p.text && !hasChild)) {
    return h('span', { class: ['ds-badge-status', p.class], style: ['display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--page-text-color)', p.style], title: p.title }, [
      h(DsBadge, { dotOnly: true, tone: STATUS[p.status] || 'neutral', label: p.text || p.status }),
      p.text ? h('span', null, p.text) : null,
    ])
  }

  const zero = n === 0 || n === '0'
  const hide = !dot && (n === undefined ? !slots.count : zero && !showZero)
  const indicator = hide
    ? null
    : dot
      ? h(DsBadge, { dotOnly: true, tone: 'danger', label: p.title || 'New', style: RED })
      : n !== undefined
        ? h(DsBadge, {
            tone: 'danger', appearance: 'solid', size: 'sm', class: 'ds-badge--count', style: [RED, p.numberStyle],
            label: isNaN(Number(n)) ? String(n) : Number(n) > over ? `${over}+` : String(n),
            title: p.title,
          })
        : slots.count?.()

  if (!hasChild) return indicator ? h('span', { class: p.class, style: p.style }, [indicator]) : null
  const [dx = 0, dy = 0] = p.offset || []
  return h('span', { class: ['ds-badge-anchor', p.class], style: ['position:relative;display:inline-flex;vertical-align:middle', p.style] }, [
    child,
    indicator
      ? h('span', {
          class: 'ds-badge-anchor__mark',
          style: `position:absolute;top:${dy}px;right:${-dx}px;transform:translate(50%,-50%);display:inline-flex;box-shadow:0 0 0 1px var(--page-background-color);border-radius:999px;pointer-events:none`,
        }, [indicator])
      : null,
  ])
}

// <MTimeline> → Timeline. One side only (the product default "alternate" zig-zags
// items left and right); same dots and line, items keep their slot content.
import { h } from 'vue'
import '../../DsTimeline.vue' // its <style> (ds-timeline classes)

export default (p, slots, { bool }) => {
  const items = slots.default?.() || []
  const pending = slots.pending?.()
  return h('div', { class: ['ds-timeline', 'ds-timeline--slots', p.class], style: p.style }, [
    ...(bool(p.reverse) ? [...items].reverse() : items),
    pending
      ? h('div', { class: 'ds-timeline__item ds-timeline__item--pending' }, [
          h('div', { class: 'ds-timeline__rail', 'aria-hidden': 'true' }, [slots.pendingDot ? slots.pendingDot() : h('span', { class: 'ds-timeline__dot ds-timeline__dot--pending' })]),
          h('div', { class: 'ds-timeline__body', style: 'color:var(--neutral-regular)' }, pending),
        ])
      : null,
  ])
}

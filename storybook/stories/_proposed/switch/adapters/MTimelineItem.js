// <MTimelineItem> → Timeline item: rail with a dot (or the #dot slot) and the content.
import { h } from 'vue'

const TONE = { blue: 'info', green: 'success', red: 'danger', gray: 'neutral', grey: 'neutral', orange: 'warning' }

export default (p, slots) => {
  const tone = TONE[p.color] || (p.color ? null : 'info')
  return h('div', { class: ['ds-timeline__item', p.class], style: p.style }, [
    h('div', { class: 'ds-timeline__rail', 'aria-hidden': 'true' }, [
      slots.dot
        ? h('span', { class: 'ds-timeline__custom-dot' }, slots.dot())
        : h('span', { class: ['ds-timeline__dot', tone && `ds-timeline__dot--${tone}`], style: tone ? undefined : `background:${p.color}` }),
    ]),
    h('div', { class: 'ds-timeline__body' }, slots.default?.()),
  ])
}

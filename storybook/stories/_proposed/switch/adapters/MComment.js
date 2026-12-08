// <MComment> → a Timeline comment entry: square avatar, author and time on one
// line, the text in the same bordered box the product uses for "bordered" comments.
import { h } from 'vue'
import DsAvatar from '../../DsAvatar.vue'
import '../../DsTimeline.vue'

export default (p, slots) => {
  const author = slots.author ? slots.author() : p.author
  const time = slots.datetime ? slots.datetime() : p.datetime
  return h('div', { class: ['ds-comment', p.class], style: ['display:flex;gap:12px;font-size:13px;line-height:20px;color:var(--page-text-color)', p.style] }, [
    slots.avatar || p.avatarSrc
      ? h('div', { style: 'flex:none' }, slots.avatar ? slots.avatar() : [h(DsAvatar, { src: p.avatarSrc, name: typeof author === 'string' ? author : '', size: 'md' })])
      : null,
    h('div', { style: 'flex:1;min-width:0' }, [
      author || time
        ? h('div', { style: 'display:flex;align-items:baseline;gap:8px' }, [
            author ? h('b', { style: 'font-weight:600' }, author) : null,
            time ? h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, time) : null,
          ])
        : null,
      slots.content ? h('div', { class: 'ds-timeline__comment' }, slots.content()) : null,
      slots.actions ? h('div', { style: 'display:flex;gap:12px;margin-top:6px;font-size:12px' }, slots.actions()) : null,
      slots.default ? h('div', { style: 'margin-top:12px;padding-left:4px' }, slots.default()) : null,
    ]),
  ])
}

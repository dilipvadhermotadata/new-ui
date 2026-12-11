// <MComment> → a Timeline comment entry: square avatar, author and time on one
// line, the text in the same bordered box the product uses for "bordered" comments.
// Replies (the default slot) sit one level under the first message, however deep the product nests them
// (Slack, Teams, GitHub, Jira): each starts with a quiet "↩ Name" line saying whom it answers, as mail apps
// do. A long thread folds: the last 2 replies stay visible after "Show N earlier replies".
// THREAD = 'lines' switches back to the earlier look: a thread line from the parent's avatar curving into
// each reply's avatar (styles for both in DsTimeline.vue).
// Actions (Reply, Edit) look like our link buttons: text colour, dotted underline, solid on hover.
import { h, Comment, Fragment, cloneVNode, defineComponent, ref } from 'vue'
import DsIcon from '../../DsIcon.vue'
import DsAvatar from '../../DsAvatar.vue'
import '../../DsTimeline.vue'

const THREAD = 'reply-icon' // 'reply-icon' | 'lines'
const FOLD_AFTER = 3 // more replies than this: fold the older ones
const KEEP_LAST = 2 // replies always visible at the end of a folded thread
const nameOnly = (a) => (typeof a === 'string' ? a.split(' · ')[0] : '')
const isCommentVNode = (n) => n && typeof n.type === 'object' && (n.type.name === 'MComment' || (n.props && 'author' in n.props))

// One level deep: every reply in the tree (a reply to a reply to a reply …) becomes a reply of the first
// message, in reading order, and carries the name of the message it answers ("↩ Priya Sharma").
const flatten = (nodes, parentName, out = [], path = 'r') => {
  ;(nodes || []).forEach((n, i) => {
    if (!n || n.type === Comment) return
    if (n.type === Fragment) return flatten(n.children, parentName, out, `${path}${i}.`)
    if (!isCommentVNode(n)) return
    const slots = n.children && typeof n.children === 'object' && !Array.isArray(n.children) ? n.children : {}
    const nested = typeof slots.default === 'function' ? slots.default() : []
    const own = cloneVNode(n, { replyTo: parentName, key: `${path}${i}` })
    own.children = { ...slots, default: undefined }
    out.push(own)
    flatten(nested, nameOnly(n.props?.author), out, `${path}${i}.`)
  })
  return out
}

// The replies of the first message: all of them up to FOLD_AFTER; above that the last KEEP_LAST, with
// "Show N earlier replies" in front (and "Show fewer replies" once opened). No other state.
const Replies = defineComponent({
  name: 'DsCommentReplies',
  props: { items: Array },
  setup(props) {
    const open = ref(false)
    return () => {
      const n = props.items.length
      const folded = !open.value && n > FOLD_AFTER ? n - KEEP_LAST : 0
      const toggle = n > FOLD_AFTER
        ? h('button', { type: 'button', class: 'ds-comment__more', 'aria-expanded': String(open.value), onClick: () => (open.value = !open.value) }, [
            h(DsIcon, { name: open.value ? 'lucide-chevron-up' : 'lucide-message-square', 'aria-hidden': 'true' }),
            open.value ? 'Show fewer replies' : `Show ${folded} earlier ${folded === 1 ? 'reply' : 'replies'}`,
          ])
        : null
      return h('div', { class: 'ds-comment__replies', role: 'list', 'aria-label': `${n} ${n === 1 ? 'reply' : 'replies'}` }, [toggle, ...props.items.slice(folded)])
    }
  },
})

export default (p, slots) => {
  const author = slots.author ? slots.author() : p.author
  const time = slots.datetime ? slots.datetime() : p.datetime
  // Only real replies count: an empty v-for or a comment node must not draw a thread line.
  const real = (nodes) => (nodes || []).some((n) => n && n.type !== Comment && (n.type === Fragment ? real(n.children) : typeof n.children === 'string' ? n.children.trim() : true))
  const kids = slots.default ? slots.default() : null
  const lines = THREAD === 'lines'
  const replies = real(kids) ? (lines ? kids : flatten(kids, nameOnly(author))) : null
  return h('div', { class: ['ds-comment', replies && 'ds-comment--has-replies', p.replyTo && 'ds-comment--reply', p.class], style: ['display:flex;gap:12px;font-size:13px;line-height:20px;color:var(--page-text-color)', p.style] }, [
    slots.avatar || p.avatarSrc
      ? h('div', { class: 'ds-comment__avatar' }, [
          ...(slots.avatar ? slots.avatar() : [h(DsAvatar, { src: p.avatarSrc, name: typeof author === 'string' ? author : '', size: 'md' })]),
          replies && lines ? h('span', { class: 'ds-comment__thread', 'aria-hidden': 'true' }) : null,
        ])
      : null,
    h('div', { style: 'flex:1;min-width:0' }, [
      p.replyTo && !lines
        ? h('div', { class: 'ds-comment__reply-to' }, [h(DsIcon, { name: 'lucide-reply', 'aria-hidden': 'true' }), h('span', { class: 'ds-sr-only' }, 'Reply to '), p.replyTo])
        : null,
      author || time
        ? h('div', { style: 'display:flex;align-items:baseline;gap:8px' }, [
            author ? h('b', { style: 'font-weight:600' }, author) : null,
            time ? h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, time) : null,
          ])
        : null,
      slots.content ? h('div', { class: 'ds-timeline__comment' }, slots.content()) : null,
      slots.actions ? h('div', { class: 'ds-comment__actions' }, slots.actions()) : null,
      replies && lines ? h('div', { class: 'ds-comment__replies ds-comment__replies--lines', role: 'list', 'aria-label': 'Replies' }, replies) : null,
      replies && !lines ? h(Replies, { items: replies }) : null,
    ]),
  ])
}

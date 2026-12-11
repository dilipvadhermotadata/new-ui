<!--
  Proposed Timeline (Suggested Design System). One activity feed for
  request history, audit trails, approvals and comments.

  items   [{ day?, marker: dot | icon | avatar, tone?, icon?, actor, time,
            text, from?, to?, body? }]
          `day` starts a new day group; `from`/`to` render as Badges (old → new);
          `body` renders a comment card.
  density comfortable | compact                     (default: comfortable)
  more    shows a "Load older activity" button at the end
-->
<template>
  <div class="ds-timeline" :class="`ds-timeline--${density}`">
    <template v-for="(it, i) in items" :key="i">
      <div v-if="it.day" class="ds-timeline__day">{{ it.day }}</div>
      <div class="ds-timeline__item" :class="i === items.length - 1 && !more && 'ds-timeline__item--last'">
        <div class="ds-timeline__rail" aria-hidden="true">
          <DsAvatar v-if="it.marker === 'avatar'" :name="it.actor" size="sm" />
          <span v-else-if="it.marker === 'icon'" class="ds-timeline__icon" :class="`ds-timeline__icon--${it.tone || 'neutral'}`"><DsIcon :name="lucide(it.icon)" size="sm" /></span>
          <span v-else class="ds-timeline__dot" :class="`ds-timeline__dot--${it.tone || 'neutral'}`" />
        </div>
        <div class="ds-timeline__body">
          <div class="ds-timeline__line">
            <b>{{ it.actor }}</b>
            <span class="ds-timeline__text">{{ it.text }}</span>
            <template v-if="it.from || it.to">
              <DsBadge v-if="it.from" size="sm" :tone="it.fromTone || 'neutral'">{{ it.from }}</DsBadge>
              <span class="ds-timeline__arrow" aria-label="changed to">→</span>
              <DsBadge size="sm" :tone="it.toTone || 'neutral'">{{ it.to }}</DsBadge>
            </template>
            <time class="ds-timeline__time">{{ it.time }}</time>
          </div>
          <div v-if="it.body" class="ds-timeline__comment">{{ it.body }}</div>
        </div>
      </div>
    </template>
    <div v-if="more" class="ds-timeline__more">
      <DsButton variant="tertiary" size="sm">Load older activity</DsButton>
    </div>
  </div>
</template>

<script setup>
import { lucideRegistry } from '@ui/components/Icon/lucide-registry'
/** Lucide only: 'clock' → 'lucide-clock'; a name Lucide lacks shows a neutral square. */
const lucide = (n = '') => { const k = n.startsWith('lucide-') ? n : 'lucide-' + n; return lucideRegistry[k] ? k : 'lucide-square' }
import DsAvatar from './DsAvatar.vue'
import DsBadge from './DsBadge.vue'
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'

defineOptions({ name: 'DsTimeline' })
defineProps({
  items: { type: Array, default: () => [] },
  density: { type: String, default: 'comfortable', validator: (v) => ['comfortable', 'compact'].includes(v) },
  more: { type: Boolean, default: false },
})
</script>

<style>
.ds-timeline { --ds-tl-gap: 16px; display: flex; flex-direction: column; font-size: var(--ds-text-body); line-height: 20px; color: var(--page-text-color); }
.ds-timeline--compact { --ds-tl-gap: 8px; }
.ds-timeline__day {
  margin: 8px 0; font-size: var(--ds-text-caption); font-weight: 600; letter-spacing: 0.04em;
  text-transform: uppercase; color: var(--neutral-regular);
}
.ds-timeline__day:first-child { margin-top: 0; }
.ds-timeline__item { display: flex; gap: 12px; position: relative; padding-bottom: var(--ds-tl-gap); }
.ds-timeline__rail { position: relative; width: 20px; flex: none; display: flex; justify-content: center; padding-top: 0; }
.ds-timeline__item::before {
  content: ''; position: absolute; left: 9.5px; top: 22px; bottom: 2px;
  width: 1px; background: var(--border-color);
}
.ds-timeline__item--last::before { display: none; }
.ds-timeline__dot { width: 8px; height: 8px; margin-top: 6px; border-radius: 50%; background: var(--neutral-regular); }
.ds-timeline__dot--brand { background: var(--primary); }
.ds-timeline__dot--success { background: var(--secondary-green); }
.ds-timeline__dot--warning { background: var(--secondary-orange); }
.ds-timeline__dot--danger { background: var(--secondary-red); }
.ds-timeline__dot--info { background: var(--blue-600); }
.ds-timeline__icon {
  width: 20px; height: 20px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
  background: var(--neutral-lightest); color: var(--neutral-regular);
}
.ds-timeline__icon--success { background: var(--green-50); color: var(--green-600); }
.ds-timeline__icon--warning { background: var(--orange-50); color: var(--orange-600); }
.ds-timeline__icon--danger { background: var(--red-50); color: var(--red-600); }
.ds-timeline__icon--info { background: var(--blue-50); color: var(--blue-600); }
.ds-timeline__body { flex: 1; min-width: 0; }
.ds-timeline__line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.ds-timeline__text { color: var(--page-text-color); }
.ds-timeline__arrow { color: var(--neutral-regular); }
.ds-timeline__time { margin-left: auto; padding-left: 12px; font-size: var(--ds-text-small); color: var(--neutral-regular); white-space: nowrap; }
.ds-timeline__comment {
  margin-top: 6px; padding: 8px 12px; border: 1px solid var(--border-color); border-radius: 8px;
  background: var(--page-background-color); white-space: pre-line;
}
.ds-timeline__more { padding-left: 32px; }
/* Slot-based items (product <MTimeline>/<MTimelineItem> in Suggested mode). */
.ds-timeline--slots > .ds-timeline__item:last-child { padding-bottom: 0; }
.ds-timeline--slots > .ds-timeline__item:last-child::before { display: none; }
.ds-timeline__custom-dot { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; background: var(--page-background-color); position: relative; z-index: 1; }
.ds-timeline__dot--pending { background: transparent; border: 1.5px dashed var(--neutral-light); box-sizing: border-box; }

/* Comment thread (MComment → CODE SUGGESTED). The avatar column is 32px; replies start 44px right of the
   parent (avatar 32 + gap 12). A 2px line runs down the parent's avatar column (centre x = 16px) and each
   reply gets a curved arrow from that line into its avatar's middle (16px down): "this answers the message
   above". The arrow is an SVG shape used as a mask, filled with a solid token. Below the last reply's arrow
   the line is covered in the page colour, so the thread ends there. */
.ds-comment { --ds-thread: var(--border-color-hover, #c3cddf); } /* a border grey: visible, quieter than the text */
.ds-comment__avatar { flex: none; display: flex; flex-direction: column; align-items: center; }
.ds-comment__thread { flex: 1; width: 1.5px; margin-top: 6px; background: var(--ds-thread); }
.ds-comment__replies { margin-top: 12px; display: flex; flex-direction: column; gap: 16px; }
.ds-comment__replies > .ds-comment { position: relative; }
.ds-comment__replies--lines > .ds-comment::before {
  content: ''; position: absolute; z-index: 1; left: -28.75px; top: -10px; width: 26px; height: 32px; background: var(--ds-thread);
  /* curve (1.5px, radius 10) from the thread line into a small solid arrowhead that stops 4px before the avatar */
  --ds-reply-arrow: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='32' viewBox='0 0 26 32'%3E%3Cpath d='M.75 0v16a10 10 0 0 0 10 10h7.5' fill='none' stroke='black' stroke-width='1.5'/%3E%3Cpath d='M17.5 22.5 23 26l-5.5 3.5z' fill='black'/%3E%3C/svg%3E");
  -webkit-mask: var(--ds-reply-arrow) no-repeat; mask: var(--ds-reply-arrow) no-repeat;
}
.ds-comment__replies--lines > .ds-comment:last-child::after {
  content: ''; position: absolute; left: -31px; top: 5px; bottom: -3px; width: 6px; background: var(--page-background-color); /* from where the curve starts bending; the curve (z-index 1) stays on top */
}
[dir='rtl'] .ds-comment__replies--lines > .ds-comment::before { left: auto; right: -28.75px; transform: scaleX(-1); }
[dir='rtl'] .ds-comment__replies--lines > .ds-comment:last-child::after { left: auto; right: -31px; }
/* Reply marker (default): "↩ Meera Iyer" above the author, quiet, like the reply line in a mail app. */
/* the avatar lines up with the author name, not with the reply line above it (16px line + 2px gap) */
.ds-comment--reply > .ds-comment__avatar { margin-top: 18px; }
.ds-comment__reply-to { display: flex; align-items: center; gap: 6px; margin-bottom: 2px; font-size: 12px; line-height: 16px; color: var(--neutral-regular); }
.ds-comment__reply-to .ds-icon, .ds-comment__reply-to svg { width: 14px; height: 14px; flex: none; }
[dir='rtl'] .ds-comment__reply-to svg { transform: scaleX(-1); }
.ds-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ds-comment__more {
  display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; height: 28px; padding: 0 10px; cursor: pointer;
  border: 1px solid var(--border-color); border-radius: 999px; background: var(--page-background-color);
  font: inherit; font-size: 12px; font-weight: 500; color: var(--page-text-color);
}
.ds-comment__more svg { width: 14px; height: 14px; color: var(--neutral-regular); }
.ds-comment__more:hover { background: var(--neutral-lightest); border-color: var(--border-color-hover, #c3cddf); }
.ds-comment__more:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-comment__actions { display: flex; gap: 16px; margin-top: 6px; font-size: 12px; }
.ds-comment__actions a, .ds-comment__actions button {
  padding: 0; border: 0; background: none; font: inherit; font-weight: 500; cursor: pointer; color: var(--page-text-color);
  text-decoration: underline dotted var(--neutral-light); text-decoration-thickness: 2px; text-underline-offset: 4px;
}
.ds-comment__actions a:hover, .ds-comment__actions a:focus-visible, .ds-comment__actions button:hover, .ds-comment__actions button:focus-visible {
  color: var(--page-text-color); text-decoration: underline solid currentColor; text-decoration-thickness: 1.5px;
}
</style>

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
</style>

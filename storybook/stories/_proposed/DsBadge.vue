<!--
  Proposed Badge ("Suggested" mode). One component for status labels, tags,
  counts and status dots.

  tone        neutral | brand | info | success | warning | danger   (default: neutral)
  appearance  subtle | solid | outline | plain                      (default: subtle)
              plain = status text: a 6px dot and the label in the text colour, no box
              (status and priority in tables, the detail header and status pickers)
  size        sm 20px | md 24px                                     (default: md)
  kind        label | timer | key | money                           (default: label)
              timer: SLA time left, hourglass + duration. The tone gives the meaning:
                     success on track, warning due soon, danger breached, neutral "Met".
                     The sand in the hourglass follows the state.
              key:   a record ID (INC-30), neutral fill, text colour, never cut off
              money: an amount, danger tone, figures line up
              timer, key and money are 22px, semibold (approved prototype)
  dot         leading status dot
  removable   shows a × button, emits "remove" (aria-label "Remove <label>")
  count       numeric square; 100+ shows "99+"
  slots       default (label), #leading (icon)

  Status dot without a label: <DsBadge dot-only tone="success" label="Online" />
-->
<template>
  <span
    v-if="dotOnly"
    class="ds-badge-dot"
    :class="`ds-badge--${tone}`"
    role="img"
    :aria-label="label"
  />
  <span
    v-else
    class="ds-badge"
    :class="[`ds-badge--${tone}`, `ds-badge--${appearance}`, `ds-badge--${size}`, kind !== 'label' && `ds-badge--${kind}`, count !== undefined && 'ds-badge--count']"
    :title="kind === 'timer' && timerLabel ? timerLabel : undefined"
  >
    <span v-if="dot || appearance === 'plain'" class="ds-badge__dot" aria-hidden="true" />
    <svg v-if="kind === 'timer'" class="ds-badge__glass" viewBox="0 0 16 16" aria-hidden="true">
      <path class="ds-badge__glass-frame" d="M4 1.5h8M4 14.5h8M5 1.5v2.2c0 1.3 1.2 2.4 3 4.3 1.8-1.9 3-3 3-4.3V1.5M5 14.5v-2.2c0-1.3 1.2-2.4 3-4.3 1.8 1.9 3 3 3 4.3v2.2" />
      <path v-if="sand" class="ds-badge__glass-sand" :d="sand" />
    </svg>
    <span v-if="$slots.leading" class="ds-badge__icon"><slot name="leading" /></span>
    <span v-if="kind === 'timer' && timerLabel" class="ds-sr-only">{{ timerLabel }}: </span>
    <span class="ds-badge__label"><slot>{{ count !== undefined ? (count > 99 ? '99+' : count) : label }}</slot></span>
    <button
      v-if="removable"
      type="button"
      class="ds-badge__remove"
      :aria-label="`Remove ${label || ''}`.trim()"
      @click="$emit('remove')"
    >
      <DsIcon name="lucide-x" size="xs" />
    </button>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsBadge' })
defineEmits(['remove'])
const props = defineProps({
  tone: { type: String, default: 'neutral', validator: (v) => ['neutral', 'brand', 'info', 'success', 'warning', 'danger'].includes(v) },
  appearance: { type: String, default: 'subtle', validator: (v) => ['subtle', 'solid', 'outline', 'plain'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  kind: { type: String, default: 'label', validator: (v) => ['label', 'timer', 'key', 'money'].includes(v) },
  label: { type: String, default: undefined },
  dot: { type: Boolean, default: false },
  dotOnly: { type: Boolean, default: false },
  removable: { type: Boolean, default: false },
  count: { type: Number, default: undefined },
})
/* Sand in the hourglass: most of it on top = on track, some fallen = due soon, all fallen = breached, none = met. */
const SAND = {
  success: 'M5.8 2.4h4.4l-.2 1.1L8 5.6 6 3.5z',
  warning: 'M6.3 3.4h3.4L8 5.2zM6 13.8h4l-.4-1L8 11.2l-1.6 1.6z',
  danger: 'M5.6 13.8h4.8l-.3-1.4L8 10.2l-2.1 2.2z',
}
const sand = computed(() => SAND[props.tone] || '')
const timerLabel = computed(() => ({ success: 'On track', warning: 'Due soon', danger: 'SLA breached', neutral: '' })[props.tone] || '')
</script>

<style>
.ds-badge {
  --ds-c: var(--neutral-regular);
  --ds-c-bg: var(--neutral-lightest);
  --ds-c-strong: var(--neutral-dark);
  --ds-h: 24px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: var(--ds-h);
  max-width: min(240px, 100%);
  box-sizing: border-box;
  padding: 0 8px;
  border-radius: 4px;
  border: 1px solid transparent;
  font-size: var(--ds-text-small);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  vertical-align: middle;
}
/* Line height taller than the text so letters with tails (g, p, y) are not clipped by the ellipsis box. */
.ds-badge__label { min-width: 0; overflow: hidden; text-overflow: ellipsis; line-height: 1.4; }
.ds-badge--sm { --ds-h: 20px; padding: 0 6px; font-size: var(--ds-text-caption); }
/* Count: a small square in the neutral fill, the same in every state (approved prototype: tab counts, chip counts) */
.ds-badge--count { min-width: var(--ds-h); justify-content: center; padding: 0 5px; font-variant-numeric: tabular-nums; }
.ds-badge--count.ds-badge--neutral.ds-badge--subtle { color: var(--page-text-color); background: var(--neutral-lighter); border-color: var(--neutral-lighter); }

/* Tones: one colour pair each, from the product palette */
.ds-badge--neutral { --ds-c: var(--neutral-dark); --ds-c-bg: var(--neutral-lightest); --ds-c-solid: var(--neutral-regular); --ds-c-bd: var(--ds-neutral-border); }
.ds-badge--brand { --ds-c: var(--primary); --ds-c-bg: var(--ds-brand-tint); --ds-c-solid: var(--primary); --ds-c-bd: var(--ds-brand-border); }
.ds-badge--info { --ds-c: var(--blue-600); --ds-c-bg: var(--blue-50); --ds-c-solid: var(--blue-600); --ds-c-bd: var(--ds-info-border); }
.ds-badge--success { --ds-c: var(--green-600); --ds-c-bg: var(--green-50); --ds-c-solid: var(--secondary-green); --ds-c-bd: var(--ds-success-border); }
.ds-badge--warning { --ds-c: var(--orange-600); --ds-c-bg: var(--orange-50); --ds-c-solid: var(--secondary-orange); --ds-c-bd: var(--ds-warning-border); }
.ds-badge--danger { --ds-c: var(--red-600); --ds-c-bg: var(--red-50); --ds-c-solid: var(--secondary-red); --ds-c-bd: var(--ds-danger-border); }

/* Appearances */
/* subtle keeps the product tag's 1px border, tinted to the tone. */
.ds-badge--subtle { color: var(--ds-c); background: var(--ds-c-bg); border-color: var(--ds-c-bd, var(--ds-neutral-border)); }
.ds-badge--neutral.ds-badge--subtle { color: var(--tag-neutral-ligher-color, var(--neutral-dark)); background: var(--tag-neutral-ligher-bg, var(--neutral-lighter)); border-color: var(--tag-neutral-ligher-border, var(--neutral-lighter)); }
button.ds-badge { font-family: inherit; cursor: pointer; }
button.ds-badge:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
.ds-badge--solid { color: var(--page-background-color); background: var(--ds-c-solid); }
.ds-badge--outline { color: var(--ds-c); background: transparent; border-color: currentColor; }
/* plain: status text. Dot in the tone, label in the text colour, no box */
.ds-badge--plain { gap: 8px; padding: 0; border: 0; background: none; color: var(--page-text-color); }
.ds-badge--plain .ds-badge__dot { width: 6px; height: 6px; }
.ds-badge--plain.ds-badge--info .ds-badge__dot { background: var(--blue-600); }

/* timer, key, money: 22px, semibold, figures line up (approved prototype) */
.ds-badge--timer, .ds-badge--key, .ds-badge--money { --ds-h: 22px; padding: 0 8px; gap: 6px; border: 0; font-weight: 600; font-size: var(--ds-text-small); font-variant-numeric: tabular-nums; }
.ds-badge--timer .ds-badge__label, .ds-badge--key .ds-badge__label { overflow: visible; }
.ds-badge--key { max-width: none; color: var(--page-text-color); background: var(--neutral-lightest); }
.ds-badge--timer.ds-badge--neutral, .ds-badge--money.ds-badge--neutral { color: var(--neutral-regular); background: var(--neutral-lightest); }
.ds-badge--timer.ds-badge--danger, .ds-badge--money.ds-badge--danger { color: var(--severity-down, var(--red-600)); }
.ds-badge__glass { width: 14px; height: 14px; flex: none; }
.ds-badge__glass-frame { fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.ds-badge__glass-sand { fill: currentColor; }

.ds-badge__dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ds-c-solid); flex: none; }
.ds-badge--solid .ds-badge__dot { background: currentColor; }
.ds-badge__icon { display: inline-flex; }
.ds-badge__icon .ds-icon { --ds-icon: 12px; }
.ds-badge__remove {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; margin-right: -4px; padding: 0;
  border: 0; border-radius: 2px; background: transparent; color: inherit; cursor: pointer;
}
.ds-badge__remove:hover { background: var(--ds-c-bd, var(--ds-neutral-border)); }
.ds-badge__remove:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }

.ds-badge-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--ds-c-solid); vertical-align: middle; }
.ds-badge-dot.ds-badge--neutral { --ds-c-solid: var(--neutral-regular); }
.ds-badge-dot.ds-badge--brand { --ds-c-solid: var(--primary); }
.ds-badge-dot.ds-badge--info { --ds-c-solid: var(--blue-600); }
.ds-badge-dot.ds-badge--success { --ds-c-solid: var(--secondary-green); }
.ds-badge-dot.ds-badge--warning { --ds-c-solid: var(--secondary-orange); }
.ds-badge-dot.ds-badge--danger { --ds-c-solid: var(--secondary-red); }
.ds-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
</style>

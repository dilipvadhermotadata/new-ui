<!--
  Proposed Badge ("Suggested" mode). One component for status labels, tags,
  counts and status dots.

  tone        neutral | brand | info | success | warning | danger   (default: neutral)
  appearance  subtle | solid | outline                              (default: subtle)
  size        sm 20px | md 24px                                     (default: md)
  dot         leading status dot
  removable   shows a × button, emits "remove" (aria-label "Remove <label>")
  count       numeric pill; 100+ shows "99+"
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
    :class="[`ds-badge--${tone}`, `ds-badge--${appearance}`, `ds-badge--${size}`, count !== undefined && 'ds-badge--count']"
  >
    <span v-if="dot" class="ds-badge__dot" aria-hidden="true" />
    <span v-if="$slots.leading" class="ds-badge__icon"><slot name="leading" /></span>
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
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsBadge' })
defineEmits(['remove'])
defineProps({
  tone: { type: String, default: 'neutral', validator: (v) => ['neutral', 'brand', 'info', 'success', 'warning', 'danger'].includes(v) },
  appearance: { type: String, default: 'subtle', validator: (v) => ['subtle', 'solid', 'outline'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  label: { type: String, default: undefined },
  dot: { type: Boolean, default: false },
  dotOnly: { type: Boolean, default: false },
  removable: { type: Boolean, default: false },
  count: { type: Number, default: undefined },
})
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
.ds-badge__label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ds-badge--sm { --ds-h: 20px; padding: 0 6px; font-size: var(--ds-text-caption); }
.ds-badge--count { min-width: var(--ds-h); justify-content: center; border-radius: 999px; padding: 0 6px; font-variant-numeric: tabular-nums; }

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
</style>

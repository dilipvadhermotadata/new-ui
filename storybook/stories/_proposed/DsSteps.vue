<!--
  Proposed Steps ("Suggested" mode). Progress through a fixed sequence:
  wizards, approval stages, import flows. Replaces MSteps / MStep.

  steps       [{ title, description?, status?: 'complete'|'current'|'upcoming'|'error', disabled?, icon? }]
              status defaults from `current`: before = complete, at = current, after = upcoming
              icon: optional render function shown in the marker instead of the number
  current     index of the current step                     (default: 0)
  direction   horizontal | vertical                         (default: horizontal)
  size        sm 24px | md 32px marker                      (default: md)
  clickable   steps are buttons and emit select(index)      (wizards that allow going back)

  Re-based on the product's steps: 32px round markers, dark fill for done and
  current, a light numbered circle for upcoming, the title beside the marker and
  a line to the next step. Changes: one marker size per density, the description
  never wraps under the next step, and status is also written for screen readers.
-->
<template>
  <ol class="ds-steps" :class="[`ds-steps--${direction}`, `ds-steps--${size}`]">
    <li v-for="(s, i) in items" :key="i" class="ds-step" :class="[`ds-step--${s.status}`, s.disabled && 'ds-step--disabled']" :aria-current="s.status === 'current' ? 'step' : undefined">
      <component
        :is="clickable ? 'button' : 'div'"
        class="ds-step__head"
        :type="clickable ? 'button' : undefined"
        :disabled="clickable && s.disabled ? true : undefined"
        @click="clickable && !s.disabled && $emit('select', i)"
      >
        <span class="ds-step__marker" aria-hidden="true">
          <component :is="s.icon" v-if="s.icon" />
          <DsIcon v-else-if="s.status === 'complete'" name="lucide-check" size="sm" />
          <DsIcon v-else-if="s.status === 'error'" name="x" size="sm" />
          <span v-else>{{ i + 1 }}</span>
        </span>
        <span class="ds-step__text">
          <span class="ds-step__title">{{ s.title }}<span class="ds-sr"> ({{ s.status }})</span></span>
          <span v-if="s.description" class="ds-step__desc">{{ s.description }}</span>
        </span>
      </component>
      <span class="ds-step__line" aria-hidden="true" />
    </li>
  </ol>
</template>

<script setup>
import { computed } from 'vue'
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsSteps' })
const props = defineProps({
  steps: { type: Array, default: () => [] },
  current: { type: Number, default: 0 },
  direction: { type: String, default: 'horizontal', validator: (v) => ['horizontal', 'vertical'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  clickable: { type: Boolean, default: false },
})
defineEmits(['select'])
const items = computed(() =>
  props.steps.map((s, i) => ({ ...s, status: s.status || (i < props.current ? 'complete' : i === props.current ? 'current' : 'upcoming') }))
)
</script>

<style>
.ds-steps { --ds-m: 32px; display: flex; margin: 0; padding: 0; list-style: none; font-size: var(--text-base, 14px); color: var(--page-text-color); }
.ds-steps--sm { --ds-m: 24px; font-size: var(--text-sm, 13px); }
.ds-step { position: relative; display: flex; min-width: 0; }
.ds-step__head {
  display: flex; align-items: flex-start; gap: 8px; flex: none; max-width: 220px;
  padding: 0; margin: 0; border: 0; background: transparent; font: inherit; color: inherit; text-align: left;
}
button.ds-step__head { cursor: pointer; border-radius: 4px; }
button.ds-step__head:hover .ds-step__title { text-decoration: underline; }
button.ds-step__head:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-step__marker {
  flex: none; width: var(--ds-m); height: var(--ds-m); border-radius: 50%; box-sizing: border-box;
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--ds-text-body); font-weight: 600;
  border: 1px solid var(--border-color-hover, var(--border-color)); background: var(--neutral-lightest); color: var(--neutral-regular);
}
.ds-step--complete .ds-step__marker,
.ds-step--current .ds-step__marker { background: var(--primary); border-color: var(--primary); color: var(--primary-button-text); }
.ds-step--error .ds-step__marker { background: var(--secondary-red); border-color: var(--secondary-red); color: var(--error-button-text); }
.ds-step__text { display: flex; flex-direction: column; gap: 2px; min-width: 0; min-height: var(--ds-m); justify-content: center; }
.ds-step__title { font-weight: 500; line-height: 20px; }
.ds-step--upcoming .ds-step__title { color: var(--neutral-regular); }
.ds-step--error .ds-step__title, .ds-step--error .ds-step__desc { color: var(--secondary-red); }
.ds-step--disabled .ds-step__title, .ds-step--disabled .ds-step__desc { color: var(--ds-text-disabled); }
.ds-step--disabled .ds-step__marker { color: var(--ds-text-disabled); border-color: var(--ds-disabled-border); background: var(--ds-disabled-bg); }
.ds-step__desc { font-size: var(--ds-text-body); color: var(--neutral-regular); line-height: 16px; }
.ds-step__line { background: var(--border-color); }
.ds-step:last-child .ds-step__line { display: none; }
.ds-step--complete .ds-step__line { background: var(--primary); }

/* horizontal: marker · title, then a line that fills the gap to the next step */
.ds-steps--horizontal .ds-step { flex: 1; align-items: flex-start; }
.ds-steps--horizontal .ds-step:last-child { flex: none; }
.ds-steps--horizontal .ds-step__line { flex: 1; height: 1px; min-width: 24px; margin: calc(var(--ds-m) / 2) 12px 0; }

/* vertical: the line runs under the marker */
.ds-steps--vertical { flex-direction: column; }
.ds-steps--vertical .ds-step { flex-direction: column; padding-bottom: 8px; }
.ds-steps--vertical .ds-step__line { width: 1px; min-height: 20px; margin: 6px 0 0 calc(var(--ds-m) / 2); }
.ds-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>

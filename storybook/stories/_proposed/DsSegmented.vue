<!--
  Proposed SegmentedControl (Suggested Design System). Replaces radio groups
  drawn as buttons (MRadioGroup as-button). 2–5 short options, one selected.

  options   [{ value, label, icon?, disabled? }]
  size      sm 28px | md 32px
  block     fill the width, equal segments
  appearance solid (default: dark fill on the chosen option, view switches: List / Board)
             | subtle (sub-filters under tabs: no track, the chosen option gets a light fill;
               33px, 6px 12px padding, 14px medium, approved prototype)
-->
<template>
  <div class="ds-seg" :class="[`ds-seg--${size}`, `ds-seg--${appearance}`, block && 'ds-seg--block', disabled && 'ds-seg--disabled']" role="radiogroup">
    <button
      v-for="(o, i) in options"
      :key="o.value"
      type="button"
      role="radio"
      class="ds-seg__item"
      :class="current === o.value && 'ds-seg__item--on'"
      :aria-checked="current === o.value"
      :disabled="disabled || o.disabled"
      :data-state="i === 1 ? forceState : undefined"
      @click="set(o.value)"
    >
      {{ o.label }}
    </button>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import './forms.css'

defineOptions({ name: 'DsSegmented' })
const props = defineProps({
  modelValue: { type: [String, Number, Boolean], default: undefined },
  options: { type: Array, default: () => [] },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  block: { type: Boolean, default: false },
  appearance: { type: String, default: 'solid', validator: (v) => ['solid', 'subtle'].includes(v) },
  disabled: { type: Boolean, default: false },
  /** Storybook only: hover | focus on the second segment */
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const current = ref(props.modelValue ?? props.options[0]?.value)
watch(() => props.modelValue, (v) => (current.value = v))
const set = (v) => {
  current.value = v
  emit('update:modelValue', v)
}
</script>

<style>
/* The product's radio buttons (MRadioGroup as-button): dark pill for the
   selected option, grey text for the others, 5px radius, 0.8rem. Only change:
   one height (28px, the small control height) and a visible keyboard focus. */
.ds-seg { display: inline-flex; gap: 2px; box-sizing: border-box; }
.ds-seg--block { display: flex; width: 100%; }
.ds-seg--block .ds-seg__item { flex: 1; }
.ds-seg__item {
  height: 28px; padding: 0 12px; border: 0; border-radius: 5px;
  background: transparent; color: var(--neutral-regular);
  font-family: inherit; font-size: var(--ds-text-body); font-weight: 400; line-height: 1; cursor: pointer; white-space: nowrap;
  transition: background-color 0.15s, color 0.15s;
}
.ds-seg--sm .ds-seg__item { height: 24px; padding: 0 10px; }
.ds-seg__item:hover:not(:disabled):not(.ds-seg__item--on),
.ds-seg__item[data-state='hover']:not(.ds-seg__item--on) { color: var(--page-text-color); background: var(--neutral-lightest); }
.ds-seg__item:focus-visible,
.ds-seg__item[data-state='focus'] { outline: 2px solid var(--primary); outline-offset: 1px; }
.ds-seg__item--on { background: var(--primary); color: var(--page-background-color); }
.ds-seg__item:disabled { color: var(--ds-text-disabled); cursor: not-allowed; }
/* subtle: sub-filter row (All Activities | Technician | Requester) */
.ds-seg--subtle { gap: 8px; }
.ds-seg--subtle .ds-seg__item { height: 33px; padding: 6px 12px; border-radius: 4px; font-size: var(--ds-text-base); font-weight: var(--ds-weight-medium); }
.ds-seg--subtle.ds-seg--sm .ds-seg__item { height: 28px; padding: 4px 10px; font-size: var(--ds-text-body); }
.ds-seg--subtle .ds-seg__item:hover:not(:disabled):not(.ds-seg__item--on) { background: transparent; color: var(--page-text-color); }
.ds-seg--subtle .ds-seg__item--on { background: var(--neutral-lightest); color: var(--page-text-color); }
.ds-seg--subtle .ds-seg__item:disabled, .ds-seg--subtle .ds-seg__item--on:disabled { color: var(--ds-text-disabled); }
.ds-seg--subtle .ds-seg__item--on:disabled { background: var(--ds-disabled-bg); }
</style>

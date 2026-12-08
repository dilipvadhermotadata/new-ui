<!--
  Proposed Radio group (Suggested Design System). 16px circles.
  For 2–4 short options shown as tabs-like buttons, use DsSegmented instead.

  options      [{ value, label, description?, disabled? }]
  orientation  vertical | horizontal   (default: vertical)
  disabled, invalid, name
-->
<template>
  <div class="ds-radio-group" :class="orientation === 'horizontal' && 'ds-radio-group--h'" role="radiogroup" :aria-invalid="invalid || undefined">
    <label
      v-for="(o, i) in options"
      :key="o.value"
      class="ds-choice ds-radio"
      :class="(disabled || o.disabled) && 'ds-choice--disabled'"
      :data-state="i === 0 ? forceState : undefined"
    >
      <input type="radio" :name="groupName" :value="o.value" :checked="current === o.value" :disabled="disabled || o.disabled" @change="set(o.value)" />
      <span class="ds-radio__dot" :class="[current === o.value && 'ds-radio__dot--on', invalid && 'ds-radio__dot--invalid']" aria-hidden="true" />
      <span class="ds-choice__text">
        <span>{{ o.label }}</span>
        <span v-if="o.description" class="ds-choice__desc">{{ o.description }}</span>
      </span>
    </label>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import './forms.css'

defineOptions({ name: 'DsRadio' })
const props = defineProps({
  modelValue: { type: [String, Number, Boolean], default: undefined },
  options: { type: Array, default: () => [] },
  orientation: { type: String, default: 'vertical', validator: (v) => ['vertical', 'horizontal'].includes(v) },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  name: { type: String, default: undefined },
  /** Storybook only: hover | focus on the first option */
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const groupName = props.name || `ds-radio-${Math.random().toString(36).slice(2, 8)}`
const current = ref(props.modelValue)
watch(() => props.modelValue, (v) => (current.value = v))
const set = (v) => {
  current.value = v
  emit('update:modelValue', v)
}
</script>

<style>
.ds-radio-group { display: flex; flex-direction: column; gap: 8px; }
.ds-radio-group--h { flex-direction: row; flex-wrap: wrap; gap: 8px 20px; }
.ds-radio { position: relative; }
.ds-radio__dot {
  width: 16px; height: 16px; margin-top: 2px; flex: none; box-sizing: border-box;
  border: 1px solid var(--neutral-light); border-radius: 50%; background: var(--page-background-color);
  transition: border-color 0.15s, border-width 0.15s;
}
.ds-radio:hover:not(.ds-choice--disabled) .ds-radio__dot,
.ds-radio[data-state='hover'] .ds-radio__dot { border-color: var(--primary); }
.ds-radio input:focus-visible + .ds-radio__dot,
.ds-radio[data-state='focus'] .ds-radio__dot { outline: 2px solid var(--primary); outline-offset: 2px; }
/* The product radio (design/radio.less): dark ring with a 6px dark dot. */
.ds-radio__dot--on { border-color: var(--primary); background: radial-gradient(circle, var(--primary) 0 3px, var(--page-background-color) 3.5px); }
.ds-radio__dot--invalid { border-color: var(--secondary-red); }
.ds-choice--disabled .ds-radio__dot { background: var(--bg-disabled); border-color: var(--border-color-input); }
.ds-choice--disabled .ds-radio__dot--on { border-color: var(--button-disabled-text); background: radial-gradient(circle, var(--button-disabled-text) 0 3px, var(--bg-disabled) 3.5px); }
</style>

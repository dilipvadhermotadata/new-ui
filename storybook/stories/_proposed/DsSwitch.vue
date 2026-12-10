<!--
  Proposed Switch (Suggested Design System). The product's switch (44x22,
  small 28x16), label on the right, no ON/OFF text inside. Takes effect immediately; in forms that need a
  Save button, use a Checkbox instead.

  modelValue (boolean), size md | sm, disabled, loading, label, description
-->
<template>
  <label class="ds-choice ds-switch" :class="[disabled && 'ds-choice--disabled', size === 'sm' && 'ds-switch--sm']" :data-state="forceState">
    <input type="checkbox" role="switch" :checked="on" :disabled="disabled || loading" :aria-checked="on" @change="set($event.target.checked)" />
    <span class="ds-switch__track" :class="on && 'ds-switch__track--on'" aria-hidden="true">
      <span class="ds-switch__knob"><span v-if="loading" class="ds-spinner ds-switch__spin" /></span>
    </span>
    <span v-if="label || description || $slots.default" class="ds-choice__text">
      <span><slot>{{ label }}</slot></span>
      <span v-if="description" class="ds-choice__desc">{{ description }}</span>
    </span>
  </label>
</template>

<script setup>
import { ref, watch } from 'vue'
import './forms.css'

defineOptions({ name: 'DsSwitch' })
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  label: { type: String, default: undefined },
  description: { type: String, default: undefined },
  /** Storybook only: hover | focus */
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const on = ref(props.modelValue)
watch(() => props.modelValue, (v) => (on.value = v))
const set = (v) => {
  on.value = v
  emit('update:modelValue', v)
}
</script>

<style>
/* The product switch (ui override/switch.less, design/form.less): white track
   with a grey border, grey knob when off, green knob when on; 44x22, small
   28x16. Only changes: no ON/OFF text inside, and a visible keyboard focus. */
.ds-switch { position: relative; }
.ds-switch__track {
  position: relative; width: 44px; height: 22px; margin-top: -1px; flex: none; box-sizing: border-box;
  border-radius: 999px; border: 1px solid var(--neutral-light); background: var(--page-background-color);
  transition: border-color 0.15s;
}
.ds-switch--sm .ds-switch__track { width: 28px; height: 16px; margin-top: 2px; }
.ds-switch__knob {
  position: absolute; top: 1px; left: 1px; width: 18px; height: 18px; border-radius: 50%;
  background: var(--neutral-light); box-shadow: 0 1px 2px var(--ds-shadow-color); transition: transform 0.15s, background-color 0.15s;
  display: flex; align-items: center; justify-content: center; color: var(--page-background-color);
}
.ds-switch--sm .ds-switch__knob { width: 12px; height: 12px; }
.ds-switch__track--on .ds-switch__knob { transform: translateX(22px); background: var(--secondary-green); }
.ds-switch--sm .ds-switch__track--on .ds-switch__knob { transform: translateX(12px); }
.ds-switch__spin { width: 10px; height: 10px; border-width: 1.5px; }
.ds-switch:hover:not(.ds-choice--disabled) .ds-switch__track,
.ds-switch[data-state='hover'] .ds-switch__track { border-color: var(--page-text-color); }
.ds-switch input:focus-visible + .ds-switch__track,
.ds-switch[data-state='focus'] .ds-switch__track { outline: 2px solid var(--border-color-input-hover); outline-offset: 2px; }
.ds-choice--disabled .ds-switch__track { border-color: var(--ds-disabled-border); background: var(--ds-disabled-bg); }
.ds-choice--disabled .ds-switch__knob { background: var(--ds-disabled-border); }
@media (prefers-reduced-motion: reduce) { .ds-switch__knob, .ds-switch__track { transition: none; } }
</style>

<!--
  Proposed Checkbox (Suggested Design System). One 16px size.

  modelValue (boolean), indeterminate, disabled, invalid
  label, description (second line, 12px)
-->
<template>
  <label class="ds-choice ds-checkbox" :class="disabled && 'ds-choice--disabled'" :data-state="forceState">
    <input type="checkbox" :checked="checked" :disabled="disabled" :aria-invalid="invalid || undefined" @change="set($event.target.checked)" :indeterminate.prop="indeterminate" />
    <span class="ds-checkbox__box" :class="[(checked || indeterminate) && 'ds-checkbox__box--on', invalid && 'ds-checkbox__box--invalid']" aria-hidden="true">
      <DsIcon v-if="indeterminate" name="lucide-minus" size="xs" />
      <DsIcon v-else-if="checked" name="lucide-check" size="xs" />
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
import DsIcon from './DsIcon.vue'

defineOptions({ name: 'DsCheckbox' })
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  indeterminate: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  label: { type: String, default: undefined },
  description: { type: String, default: undefined },
  /** Storybook only: hover | focus */
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const checked = ref(props.modelValue)
watch(() => props.modelValue, (v) => (checked.value = v))
const set = (v) => {
  checked.value = v
  emit('update:modelValue', v)
}
</script>

<style>
.ds-checkbox { position: relative; }
.ds-checkbox__box {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; margin-top: 2px; flex: none; box-sizing: border-box;
  /* The product's own checkbox look (design/input.less): grey box, dark tick. */
  border: 1px solid var(--checkbox-checked-border-color, var(--neutral-light)); border-radius: 4px;
  background: var(--checkbox-bg, var(--neutral-lightest)); color: var(--checkbox-checked-color, var(--primary));
  transition: background-color 0.15s, border-color 0.15s;
}
.ds-checkbox__box svg { width: 12px; height: 12px; }
.ds-checkbox:hover:not(.ds-choice--disabled) .ds-checkbox__box,
.ds-checkbox[data-state='hover'] .ds-checkbox__box { border-color: var(--page-text-color); }
.ds-checkbox input:focus-visible + .ds-checkbox__box,
.ds-checkbox[data-state='focus'] .ds-checkbox__box { outline: 2px solid var(--checkbox-checked-border-color, var(--primary)); outline-offset: 2px; }
/* Checked: grey box from the theme with a dark tick (user direction), not a black fill. */
.ds-checkbox__box--on { background: var(--neutral-lighter); border-color: var(--checkbox-checked-border-color, var(--neutral-regular)); color: var(--page-text-color); }
.ds-checkbox__box--invalid { border-color: var(--secondary-red); }
.ds-choice--disabled .ds-checkbox__box { background: var(--bg-disabled); border-color: var(--border-color-input); color: var(--button-disabled-text); }
</style>

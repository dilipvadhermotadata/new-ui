<!--
  Proposed FormField (Suggested Design System): label + control + help/error.
  Wraps any control. Validation stays in the form logic; the field only shows it.

  label, required (red *), optional (shows "(optional)"), help, error
  layout   vertical (forms) | horizontal (read-only details only)
  readOnly shows `value` as text instead of a control
-->
<template>
  <div class="ds-field" :class="[layout === 'horizontal' && 'ds-field--horizontal', error && 'ds-field--error']">
    <label v-if="label" class="ds-field__label" :for="for_">
      {{ label }}<span v-if="required" class="ds-field__req" aria-hidden="true">*</span>
      <span v-if="optional" class="ds-field__opt">(optional)</span>
    </label>
    <div class="ds-field__body">
      <div v-if="readOnly" class="ds-field__readonly">{{ value || '—' }}</div>
      <slot v-else />
      <div v-if="error" class="ds-field__msg ds-field__msg--error" role="alert">
        <DsIcon name="circle-alert" size="xs" />
        {{ error }}
      </div>
      <div v-else-if="help" class="ds-field__msg">{{ help }}</div>
    </div>
  </div>
</template>

<script setup>
import './forms.css'
import DsIcon from './DsIcon.vue'

defineOptions({ name: 'DsFormField' })
const props = defineProps({
  label: { type: String, default: undefined },
  for: { type: String, default: undefined },
  required: { type: Boolean, default: false },
  optional: { type: Boolean, default: false },
  help: { type: String, default: undefined },
  error: { type: String, default: undefined },
  layout: { type: String, default: 'vertical', validator: (v) => ['vertical', 'horizontal'].includes(v) },
  readOnly: { type: Boolean, default: false },
  value: { type: [String, Number], default: undefined },
})
const for_ = props.for
</script>

<style>
.ds-field { display: flex; flex-direction: column; gap: 4px; width: 100%; }
/* The product form label (ant form + design/form.less): 12px grey. Kept. */
.ds-field__label { font-size: var(--ds-text-small); font-weight: 400; line-height: 18px; color: var(--neutral-regular); }
.ds-field__req { color: var(--secondary-red); margin-left: 2px; }
.ds-field__opt { margin-left: 4px; font-weight: 400; color: var(--neutral-regular); }
.ds-field__body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ds-field__msg { display: flex; align-items: center; gap: 4px; font-size: var(--ds-text-small); line-height: 16px; color: var(--neutral-regular); }
.ds-field__msg--error { color: var(--secondary-red); }
.ds-field__readonly { font-size: var(--ds-text-body); line-height: 20px; color: var(--page-text-color); }
.ds-field--horizontal { display: grid; grid-template-columns: 160px 1fr; gap: 16px; align-items: baseline; }
.ds-field--horizontal .ds-field__label { font-weight: 400; color: var(--neutral-regular); }
</style>

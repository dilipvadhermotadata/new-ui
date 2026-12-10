<!--
  Proposed TextField (Suggested Design System). One control for text, number,
  password, email and multi-line text.

  type      text | textarea | number | password | email   (default: text)
  size      sm 28px | md 32px                             (default: md)
  invalid, disabled, readonly, clearable
  maxlength shows a counter for textarea
  slots     #prefix, #suffix (icon or unit)
-->
<template>
  <div class="ds-textfield">
    <div
      class="ds-control"
      :class="[size === 'sm' && 'ds-control--sm', type === 'textarea' && 'ds-control--multiline', invalid && 'ds-control--invalid', disabled && 'ds-control--disabled', readonly && 'ds-control--readonly']"
      :data-state="forceState"
    >
      <span v-if="$slots.prefix" class="ds-control__affix"><slot name="prefix" /></span>
      <textarea
        v-if="type === 'textarea'"
        :id="id"
        :value="current"
        :rows="rows"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :maxlength="maxlength"
        :aria-invalid="invalid || undefined"
        @input="onInput"
      />
      <input
        v-else
        :id="id"
        :value="current"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :maxlength="maxlength"
        :aria-invalid="invalid || undefined"
        v-bind="inputAttrs"
        @input="onInput"
      />
      <button v-if="clearable && current && !disabled && !readonly" type="button" class="ds-control__clear" aria-label="Clear" @click="set('')">
        <DsIcon name="lucide-x" size="xs" />
      </button>
      <span v-if="$slots.suffix" class="ds-control__affix"><slot name="suffix" /></span>
    </div>
    <div v-if="type === 'textarea' && maxlength" class="ds-textfield__count">{{ String(current ?? '').length }} / {{ maxlength }}</div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import './forms.css'
import DsIcon from './DsIcon.vue'

defineOptions({ name: 'DsTextField' })
const props = defineProps({
  modelValue: { type: [String, Number], default: undefined },
  type: { type: String, default: 'text', validator: (v) => ['text', 'textarea', 'number', 'password', 'email'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  placeholder: { type: String, default: undefined },
  id: { type: String, default: undefined },
  rows: { type: Number, default: 3 },
  maxlength: { type: Number, default: undefined },
  invalid: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  clearable: { type: Boolean, default: false },
  /** Extra attributes for the inner <input> (e.g. role="combobox" when a molecule such as AutoComplete builds on it). */
  inputAttrs: { type: Object, default: () => ({}) },
  /** Storybook only: draw hover or focus without interacting. */
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const local = ref(props.modelValue)
watch(() => props.modelValue, (v) => (local.value = v))
const current = computed(() => local.value)
const set = (v) => {
  local.value = v
  emit('update:modelValue', v)
}
const onInput = (e) => set(props.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value)
</script>

<style>
.ds-textfield { display: flex; flex-direction: column; gap: 4px; width: 100%; }
.ds-textfield__count { align-self: flex-end; font-size: var(--ds-text-small); line-height: 16px; color: var(--neutral-regular); }
</style>

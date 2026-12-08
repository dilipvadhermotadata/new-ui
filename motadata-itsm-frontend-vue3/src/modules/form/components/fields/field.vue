<template>
  <MCol
    v-if="!isHide"
    v-show="!searchHidden"
    class="single-control"
    :class="[
      {
        'rich-editor': field.isSystemField && field.inputType === 'description',
        // Row-hover reveal for the label's pin (detail-v2-sidebar-panel.less).
        'pfr-row': isPinnable,
      },
      ...classes,
    ]"
    :size="size"
  >
    <MRow :gutter="0" class="w-full">
      <MCol
        :id="field.isSystemField ? `system-field-${field.paramName}` : `custom-field-${field.id}`"
        class="form-field-col mx-2 w-full"
      >
        <component
          :is="formField"
          :field="field"
          :apply-form-rules="applyFormRules"
          :field-rules-state="fieldRulesState"
          mode="consumer"
          v-bind="attrs"
          @update:model-value="handleUpdateModelValue"
          @update-value="handleUpdateValue"
          @name-blur="(...args) => emit('name-blur', ...args)"
          @time-unit-update="(data) => emit('time-unit-update', data)"
          @field-blur="(...args) => emit('field-blur', ...args)"
          @set-default-value="(...args) => emit('set-default-value', ...args)"
        >
          <slot />
        </component>
      </MCol>
    </MRow>
  </MCol>
</template>

<script setup>
import { computed, h, inject, provide, useAttrs } from 'vue'
import {
  useCustomFieldPin,
  customFieldPinKey,
  FORM_ITEM_LABEL,
} from '@/composables/useCustomFieldPin'
import { isPinnableCustomField } from '@data/form'
import FieldRowLabel from '@/components/detail-field-row/field-row-label.vue'
import FieldPinButton from '@/components/detail-field-row/field-pin-button.vue'
import Section from './section.vue'
import Text from './text.vue'
import Dropdown from './dropdown.vue'
import MultiSelectDropdown from './multi-select-dropdown.vue'
import Dependent from './dependent.vue'
import Radio from './radio.vue'
import Checkbox from './checkbox.vue'
import Attachment from './attachment.vue'
import Label from './label.vue'
import System from './system.vue'
import Datetime from './datetime.vue'
import Number from './number.vue'
import Spacer from './spacer.vue'
import Api from './api.vue'
import Dynamic from './dynamic.vue'
import Rating from './rating.vue'
import Slider from './slider.vue'
import BooleanField from './boolean.vue'
import RichTextArea from './rich-text-area.vue'
import Url from './url.vue'
import Currency from './currency.vue'
import { useFieldRule } from '../../composables/useFieldRule'

defineOptions({
  name: 'Field',
  inheritAttrs: false,
})

const props = defineProps({
  field: { type: Object, required: true },
  sectionId: { type: String, required: false, default: undefined },
  applyFormRules: { type: Boolean, default: false },
  fieldRulesState: { type: Object, default: () => ({}) },
  // Display-only search filter: stays mounted so its value, rules and validation still run.
  searchHidden: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:modelValue', // Vue 3 v-model event
  'update-value', // Backward compatibility
  'status-change', // Status change event
  'field-change', // Field change event
  'status-blur', // Status blur event
  'name-blur', // Name field blur event
  'time-unit-update', // Forwarded from system.vue for estimated-time/notify-before unit changes
  // Declared so form-consumer's per-render inline handlers don't force every field to re-render.
  'field-blur',
  'set-default-value',
])

// Inject form script context
const formScriptContext = inject('formScriptContext', {
  form: null,
})

// Use field rule composable exactly like Vue 2 mixin (no extra logic)
const { isHide } = useFieldRule(
  computed(() => props.field),
  computed(() => props.applyFormRules),
  computed(() => props.fieldRulesState)
)

// Computed properties
const classes = computed(() => {
  return [(props.field.attributes || {}).widthClass]
})

const size = computed(() => {
  const widthClass = (props.field.attributes || {}).widthClass

  if (!widthClass) {
    return 12 // Default to full width
  }

  // Handle different width classes
  switch (widthClass) {
    case 'w-1/2':
      return 6 // Half width (6/12)
    case 'w-1/3':
      return 4 // One third width (4/12)
    case 'w-2/3':
      return 8 // Two thirds width (8/12)
    case 'w-1/4':
      return 3 // Quarter width (3/12)
    case 'w-3/4':
      return 9 // Three quarters width (9/12)
    case 'w-1/5':
      return 2 // One fifth width (2.4/12, rounded to 2)
    case 'w-2/5':
      return 5 // Two fifths width (4.8/12, rounded to 5)
    case 'w-3/5':
      return 7 // Three fifths width (7.2/12, rounded to 7)
    case 'w-4/5':
      return 10 // Four fifths width (9.6/12, rounded to 10)
    case 'w-full':
    default:
      return 12 // Full width (12/12)
  }
})

const formField = computed(() => {
  if (props.field.type === 'section') {
    return Section
  }
  if (props.field.type === 'spacer') {
    return Spacer
  }
  if (props.field.type === 'dropdown') {
    return Dropdown
  }
  if (props.field.type === 'multiSelectDropdown') {
    return MultiSelectDropdown
  }
  if (props.field.type === 'dependent') {
    return Dependent
  }
  if (props.field.type === 'radio') {
    return Radio
  }
  if (props.field.type === 'checkbox') {
    return Checkbox
  }
  if (props.field.type === 'upload') {
    return Attachment
  }
  if (props.field.type === 'label') {
    return Label
  }
  if (props.field.type === 'datetime') {
    return Datetime
  }
  if (props.field.type === 'number') {
    return Number
  }
  if (props.field.type === 'api') {
    return Api
  }
  if (props.field.type === 'dynamic') {
    return Dynamic
  }
  if (props.field.type === 'rating') {
    return Rating
  }
  if (props.field.type === 'slider') {
    return Slider
  }
  if (props.field.type === 'boolean') {
    return BooleanField
  }
  if (props.field.type === 'richtextarea') {
    return RichTextArea
  }
  if (props.field.type === 'url') {
    return Url
  }
  if (props.field.type === 'currency') {
    return Currency
  }
  if (props.field.isSystemField) {
    return System
  }
  return Text
})

const customFieldPin = useCustomFieldPin()
const isPinnable = !!customFieldPin && isPinnableCustomField(props.field)
// Pinnable rows draw their label like a sidebar FieldRow (label, *, pin);
// FlotoFormItem passes its label and rule-derived required state in.
const PinnableFieldLabel = (labelProps) => {
  const key = customFieldPinKey(props.field)
  return h(FieldRowLabel, labelProps, {
    'label-extra': () =>
      h(FieldPinButton, {
        pinned: customFieldPin.isPinned(key),
        onToggle: () => customFieldPin.togglePin(key),
      }),
  })
}
PinnableFieldLabel.props = ['label', 'required']
provide(FORM_ITEM_LABEL, isPinnable ? PinnableFieldLabel : null)

const sectionFields = computed(() => {
  if (props.field.fields) {
    return props.field.fields
  }
  return []
})

const attrs = computed(() => {
  const fieldAttributes = props.field.attributes || {}
  const { placeholder, rows, multiple, disabled } = fieldAttributes
  const attrs = {
    ...useAttrs(),
    ...(disabled ? { disabled } : {}),
    multiple,
    placeholder: placeholder || (props.field.isSystemField ? props.field.title : ''),
    rows,
  }
  return attrs
})

// Methods
const handleUpdateModelValue = (...args) => {
  emit('update:modelValue', ...args)
  // if (props.field.scriptEvent === 'change' && props.field.scriptId) {
  //   scriptEvaluator(props.script.content, {
  //     MS: formScriptContext.form,
  //   })
  // }
}

const handleUpdateValue = (...args) => {
  emit('update-value', ...args)
  // if (props.field.scriptEvent === 'change' && props.field.scriptId) {
  //   scriptEvaluator(props.script.content, {
  //     MS: formScriptContext.form,
  //   })
  // }
}
</script>

<style lang="less" scoped>
.single-control {
  flex: unset;
  transition: width 0.4s ease;

  &.rich-editor {
    user-select: unset;
  }
}

// The global body.rtl affix-wrapper margin (layout.less) overflows a full-width picker
// and shifts it off its label; TFS-50450.
body.rtl .single-control :deep(.ant-input-affix-wrapper) {
  margin-left: 0;
  margin-right: 0;
}
</style>

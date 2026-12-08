<template>
  <VField
    ref="field"
    :name="fieldId"
    :label="validationDisplayLabel"
    :rules="effectiveRules"
    :model-value="modelValue"
    :validateOnMount="immediate"
    :validateOnModelUpdate="mode === 'aggressive'"
    @update:model-value="handleUpdate"
    v-slot="{ errors, meta: { valid, validated, pending }, ...slotData }"
  >
    <MFormItem
      :error="!valid && hideMessage === false ? errors[0] : undefined"
      :validate-status="validated && !pending ? (valid ? 'success' : 'error') : ''"
      :label="labelComponent ? undefined : label"
      :label-col="labelCol"
      :wrapper-col="wrapperCol"
      :required="labelComponent ? false : isRequired"
      v-bind="wrapperAttrs"
    >
      <!-- Injected by field.vue for detail-sidebar rows. The label prop is withheld
           above: Ant reads `props.label ?? slots.label()` and would drop this. -->
      <template v-if="labelComponent" #label>
        <component :is="labelComponent" :label="label" :required="isRequired" />
      </template>
      <slot name="label" />
      <slot v-bind="slotData">
        <slot name="before-input" />
        <MInput
          ref="input"
          :model-value="modelValue"
          :class="bordered === false ? '!border-none' : ''"
          v-bind="inputAttrs"
          :type="inputType || type"
          :rows="type === 'textarea' ? Number(attrs.rows || 5) : undefined"
          @update:model-value="handleUpdate"
          @blur="handleBlur"
        >
          <template v-for="(_, name) in inputSlots" :key="name" #[name]="slotProps">
            <slot :name="name" v-bind="slotProps || {}" />
          </template>
          <slot name="input-children" />
        </MInput>
        <slot name="after-input" />
      </slot>
    </MFormItem>
  </VField>
</template>

<script setup>
import {
  computed,
  ref,
  useAttrs,
  useSlots,
  inject,
  provide,
  defineProps,
  defineEmits,
  defineExpose,
} from 'vue'
import { Field as VField, ErrorMessage as VErrorMessage } from 'vee-validate'
import { generateId } from '@/utils/id'
import { FORM_ITEM_LABEL } from '@/composables/useCustomFieldPin'

defineOptions({
  name: 'FlotoFormItem',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: [Array, Object, String, Number, Boolean], default: undefined },
  rules: { type: [Object, String], default: '' },
  label: { type: String, required: false, default: '' },
  validationLabel: { type: String, default: undefined },
  vid: { type: String, default: undefined }, // Kept for backward compatibility
  mode: { type: String, default: 'aggressive' }, // Changed from flotoValidationMode to aggressive
  immediate: { type: Boolean, default: false },
  inputType: { type: String, default: undefined },
  type: { type: String, default: undefined },
  hideMessage: { type: Boolean, default: false },
  wrapperCol: {
    type: Object,
    default() {
      return { xxl: 10, xl: 9, lg: 8 }
    },
  },
  labelCol: {
    type: Object,
    default() {
      return { xxl: 2, xl: 3, lg: 4 }
    },
  },
  bordered: {
    type: Boolean,
    //eslint-disable-next-line
    default: () => true,
  },
})

const emit = defineEmits(['update:modelValue', 'update', 'blur'])
const attrs = useAttrs()
const slots = useSlots()
const input = ref(null)
const field = ref(null)
const labelComponent = inject(FORM_ITEM_LABEL, null)

const fieldId = computed(() => {
  return props.vid || `${fieldName?.value}_${generateId()}`
})

// Get the validation display label (preserves ALL characters including Unicode)
const validationDisplayLabel = computed(() => {
  const raw = props.validationLabel || props.label || attrs.name
  return typeof raw === 'string' ? raw.trim() : 'field'
})

const fieldName = computed(() => {
  // If vid is provided (e.g., field.id), use it for uniqueness
  // If not, check if 'id' attribute is provided (which comes from Field.vue for custom fields)
  // Otherwise fall back to the label (preserving all characters)
  return props.vid || attrs.id || validationDisplayLabel.value
})

// Determine required status from validation rules
const isRequired = computed(() => {
  if (typeof props.rules === 'object' && props.rules !== null) {
    return props.rules.required === true || props.rules.required === 'required'
  }
  if (typeof props.rules === 'string') {
    return props.rules.includes('required')
  }
  return false
})

// Filter out specific events that we handle explicitly
const inputAttrs = computed(() => {
  // eslint-disable-next-line no-unused-vars
  const {
    'onUpdate:modelValue': onUpdateModelValue,
    onUpdate,
    onBlur,
    // prevent wrapper-level attrs from leaking to input
    class: _class,
    id: _id,
    style: _style,
    ...rest
  } = attrs
  return rest
})

// Attributes that should apply to the wrapper `MFormItem` (Vue 2 parity)
const wrapperAttrs = computed(() => {
  const { class: className, id, style } = attrs
  return {
    class: className,
    id,
    style,
  }
})

// Get input-specific slots (exclude form-level slots)
const inputSlots = computed(() => {
  //eslint-disable-next-line no-unused-vars
  const {
    label,
    'before-input': beforeInput,
    'after-input': afterInput,
    'input-children': inputChildren,
    ...rest
  } = slots
  return rest
})

// A child control (e.g. FlotoDatePicker) can flag text it could not parse. The model stays
// unchanged, so a function rule carries the message and keeps the field invalid until it clears.
const externalError = ref('')
const effectiveRules = computed(() => {
  if (!externalError.value) return props.rules
  const message = externalError.value
  return () => message
})
provide('formItemHelper', {
  setExternalError: (message) => {
    externalError.value = message
    field.value?.setErrors?.([message])
  },
  clearExternalError: () => {
    if (!externalError.value) return
    externalError.value = ''
    // The message went in through setErrors, so a lazy field would keep it after a valid pick.
    field.value?.setErrors?.([])
  },
})

// Event handlers
const handleUpdate = (value) => {
  emit('update:modelValue', value)
  emit('update', value)
}

const handleBlur = (event) => {
  emit('blur', event)
}

// Methods exposed to parent components
const setValue = (value) => {
  emit('update:modelValue', value)
}

const addError = (error) => {
  if (field.value) {
    field.value.setErrors(Array.isArray(error) ? error : [error])
  }
}

const focus = () => {
  if (input.value) {
    input.value.focus()
  }
}

const validate = async () => {
  if (field.value) {
    return field.value.validate()
  }
  return { valid: true }
}

defineExpose({
  setValue,
  addError,
  focus,
  validate,
})
</script>

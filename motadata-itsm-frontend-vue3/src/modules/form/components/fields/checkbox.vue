<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="disabled"
      v-model="currentValue"
      :label="field.title"
      :rules="validationsRules"
      v-bind="attrs"
      v-on="listeners"
    >
      {{ currentValue && currentValue.length > 0 ? currentValue.join(', ') : '---' }}
    </FlotoFormItem>
    <FlotoFormItem v-else v-model="currentValue" :label="field.title" :rules="validationsRules">
      <MCheckboxGroup
        v-model="currentValue"
        v-bind="attrs"
        :name="field.name"
        :disabled="disabled || mode === 'builder' || isDisable"
        :read-only="readOnly"
        :class="{
          '!flex': field.attributes?.displayOptionVertically,
          'flex-col': field.attributes?.displayOptionVertically,
          'min-w-0 flex w-full': true,
          'flex-wrap': !field.attributes?.displayOptionVertically,
        }"
        @change="handleChange"
        v-on="listeners"
      >
        <MCheckbox
          v-for="option in checkboxOptions"
          :key="option"
          :value="option"
          :class="{
            'vertical-checkbox': Boolean(field.attributes?.displayOptionVertically),
            'text-ellipsis flex items-center max-w-full': true,
          }"
          class="!ms-4"
        >
          <span :title="option" class="text-ellipsis block max-w-full">
            {{ option }}
          </span>
        </MCheckbox>
      </MCheckboxGroup>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, nextTick } from 'vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'

defineOptions({
  name: 'Checkbox',
})

// Define props and emits
const props = defineProps({
  ...useFormFieldProps,
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur'])

// Use form field composable with props and emit
const {
  field,
  sectionId,
  containerAttrs,
  containerListeners,
  isDisable,
  isMandatory,
  isPortalLogin,
  readOnly,
  listeners,
  attrs,
  hiddenOptionsKeys,
  visibleOptionsKeys,
  FieldContainer,
} = useFormField(props, emit)

// Computed properties
const currentValue = computed({
  get() {
    return props.modelValue || props.value
  },
  set(newValue) {
    // remove archived option value from checkbox custom field
    const changes = newValue.filter((v) => field.value.options.indexOf(v) >= 0)
    if (props.mode === 'builder') {
      return false
    }
    emit('update:modelValue', changes)
  },
})

const isRequired = computed(() => {
  return (
    (!isPortalLogin.value && field.value.required) ||
    (isPortalLogin.value && field.value.requesterRequired) ||
    isMandatory.value
  )
})

const validationsRules = computed(() => {
  const rules = {
    required: isRequired.value || false,
  }
  return rules
})

const checkboxOptions = computed(() => {
  let options = field.value.options
  if ((hiddenOptionsKeys.value || []).length) {
    options = field.value.options.filter((o) => hiddenOptionsKeys.value.indexOf(o) === -1)
  }
  if ((visibleOptionsKeys.value || []).length) {
    options = field.value.options.filter((o) => visibleOptionsKeys.value.indexOf(o) >= 0)
  }
  return options
})

// Methods
const handleChange = () => {
  nextTick(() => {
    emit('field-blur')
  })
}

// Vue 2 `created()` equivalent — runs synchronously during setup, before first render.
// Strip archived/removed options from the initial value so stale data never reaches the DOM.
// Only emit if something actually changed to avoid unnecessary form-rule executions.
const initialValue = props.modelValue || props.value
if (initialValue && initialValue.length) {
  const cleanedInitialValue = initialValue.filter((v) => field.value.options.indexOf(v) >= 0)
  if (cleanedInitialValue.length !== initialValue.length) {
    emit('update:modelValue', cleanedInitialValue)
  }
}
</script>

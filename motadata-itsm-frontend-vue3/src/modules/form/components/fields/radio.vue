<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem v-if="disabled" v-model="currentValue" :label="label" :rules="validationsRules">
      {{ currentValue || '---' }}
    </FlotoFormItem>
    <FlotoFormItem v-else :label="label" v-model="currentValue" :rules="validationsRules">
      <MRadioGroup
        v-model="currentValue"
        :name="field.name"
        v-bind="attrs"
        :disabled="mode === 'builder' || field.attributes?.systemManagedField || isDisable"
        :read-only="readOnly"
        :class="{
          flex: field.attributes?.displayOptionVertically,
          'flex-col': field.attributes?.displayOptionVertically,
          'min-w-0 flex flex-wrap w-full text-ellipsis': true,
        }"
        v-on="listeners"
        @change="handleChange"
      >
        <MRadio
          v-for="option in radioOptions"
          :key="option"
          :value="option"
          class="text-ellipsis max-w-full custom-radio-label"
        >
          <span :title="option" class="truncate block max-w-full">
            {{ option }}
          </span>
        </MRadio>
      </MRadioGroup>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, nextTick } from 'vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import constants from '@constants'

defineOptions({
  name: 'Radio',
})

// Define props and emits
const props = defineProps({
  ...useFormFieldProps,
  moduleName: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur', 'requesterIdSelected', 'customAsSystemRequesterIdSelected', 'technicianSelected', 'remove-executed-script', 'custom-sript-set-value-executed'])

// Use form field composable with props and emit
const {
  field,
  sectionId,
  currentValue,
  isDisable,
  isMandatory,
  isPortalLogin,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  hiddenOptionsKeys,
  visibleOptionsKeys,
  FieldContainer,
} = useFormField(props, emit)

// Computed properties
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

const label = computed(() => {
  return props.moduleName === constants.USER_SURVEY ||
    props.moduleName === constants.USER_SURVEY_SCHEDULE
    ? field.value.question
    : field.value.title
})

const radioOptions = computed(() => {
  if ((hiddenOptionsKeys.value || []).length) {
    return field.value.options.filter((o) => hiddenOptionsKeys.value.indexOf(o) === -1)
  }
  if ((visibleOptionsKeys.value || []).length) {
    return field.value.options.filter((o) => visibleOptionsKeys.value.indexOf(o) >= 0)
  }
  return field.value.options
})

// Vue 2 `created()` equivalent — runs synchronously during setup, before first render.
// If the incoming value points to an option that no longer exists, clear it so stale
// data never reaches the DOM.
const initialValue = props.modelValue || props.value
if (initialValue && field.value.options.indexOf(initialValue) === -1) {
  emit('update-value', '')
}

const handleChange = () => {
  nextTick(() => {
    emit('field-blur')
  })
}
</script>

<style scoped>
:deep(.custom-radio-label .ant-radio + span) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}
</style>

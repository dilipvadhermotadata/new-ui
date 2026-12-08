<template>
  <MRow :gutter="0">
    <MCol :size="6">
      <div>
        <FlotoFormItem
          v-model="modelValue.userField"
          :validation-label="t('user_field')"
          rules="required"
        >
          <FlotoDropdownPicker
            :model-value="modelValue.userField"
            @update:model-value="(val) => handleChange({ userField: val })"
            as-input
            searchable
            :placeholder="t('select_user_field')"
            :options="userFieldOptions"
          />
        </FlotoFormItem>
      </div>
    </MCol>
    <MCol :size="6" class="flex items-center">
      <FlotoFormItem
        v-model="modelValue.requestField"
        :validation-label="t('request_field')"
        class="flex-1 ml-2"
        rules="required|nonzero"
      >
        <FlotoDropdownPicker
          ref="requestFieldDropdownRef"
          :model-value="modelValue.requestField"
          @update:model-value="(val) => handleChange({ requestField: val })"
          as-input
          searchable
          :placeholder="t('select_request_field')"
          :options="filteredRequestFieldOptions"
        />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import { getActionFields } from '../helpers/action-field-utils'

defineOptions({ name: 'ActionfilterDataInput' })

const props = defineProps({
  modelValue: {
    type: [String, Number, Array, Object],
    default() {
      return {}
    },
  },
  formFields: { type: Array, required: true },
  fieldId: { type: String, required: true },
  moduleName: { type: String, required: true },
  defaultData: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const formComputed = useFormComputed()

const userCustomFields = computed(() => {
  return formComputed.userFields({ exclude: ['system', 'dependent'] }) || []
})

const userCustomFieldsOptions = computed(() => {
  return userCustomFields.value.map((f) => ({
    text: f.title,
    key: `${f.id}`,
    inputType: f.inputType,
  }))
})

const filteredRequestFieldOptions = computed(() => {
  if ((props.modelValue || {}).userField) {
    const selectedUserFieldItem = userFieldOptions.value.find(
      (u) => u.key === (props.modelValue || {}).userField
    )
    if (selectedUserFieldItem) {
      return requestFieldOptions.value.filter(
        (o) => selectedUserFieldItem.inputType === o.inputType
      )
    }
  }
  return requestFieldOptions.value
})

const requestCustomFieldsOptions = computed(() => {
  const avialableFiled = props.formFields.filter(
    (f) => ['system', 'section', 'label', 'upload', 'dependent'].indexOf(f.inputType) === -1
  )
  const fields = getActionFields(props.moduleName, avialableFiled)
  return fields.map((f) => ({
    text: f.name,
    key: f.paramName,
    inputType: f.inputType,
  }))
})

const userFieldOptions = computed(() => {
  return [
    {
      text: tc('location'),
      key: 'locationId',
      inputType: 'location',
    },
    {
      text: tc('department'),
      key: 'departmentId',
      inputType: 'department',
    },
  ].concat(userCustomFieldsOptions.value)
})

const requestFieldOptions = computed(() => {
  return [
    // {
    //   text: tc('location'),
    //   key: 'locationId',
    //   inputType: 'location',
    // },
    // {
    //   text: tc('department'),
    //   key: 'departmentId',
    //   inputType: 'department',
    // },
  ].concat(requestCustomFieldsOptions.value)
})

const handleChange = (change) => {
  emit('update:modelValue', { ...(props.modelValue || {}), ...change })
}
</script>

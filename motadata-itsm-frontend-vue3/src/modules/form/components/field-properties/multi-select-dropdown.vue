<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    show-system-managed-field
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow>
      <MCol v-if="isSystemFieldSupported" :size="12">
        <FlotoFormItem
          v-model="modelValue.fieldResolutionType"
          :label="`${t('type')}`"
          rules="required"
        >
          <MRadioGroup
            v-model="modelValue.fieldResolutionType"
            as-button
            :options="fieldResolutionTypeOptionsData"
            :disabled="Boolean(modelValue.id)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="isSystemFieldSupported && modelValue.fieldResolutionType === 'system_field'"
        :size="6"
      >
        <FlotoFormItem
          v-model="modelValue.fieldReferenceType"
          :label="t('system_field')"
          rules="required|nonzero"
        >
          <CustomSystemFieldMappingPicker
            v-model="modelValue.fieldReferenceType"
            :module-name="moduleName"
            :disabled="Boolean(modelValue.id)"
            field-type="DropDownField"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="
          moduleName !== Constants.USER_SURVEY &&
          (!modelValue.attributes.systemManagedField ||
            modelValue.attributes.systemManagedField === 'false') &&
          (!isSystemFieldSupported || modelValue.fieldResolutionType === 'user_defined')
        "
        :size="6"
      >
        <FlotoFormItem :label="t('default_value')" :placeholder="t('default_value')">
          <FlotoDropdownPicker
            v-model="modelValue.defaultValue"
            as-input
            multiple
            :options="modelValue.options.map((o) => ({ text: o, value: o }))"
            mode="multiple"
            :placeholder="t('select')"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MDivider v-if="!isSystemFieldSupported || modelValue.fieldResolutionType === 'user_defined'" />
    <MRow v-if="!isSystemFieldSupported || modelValue.fieldResolutionType === 'user_defined'">
      <MCol :size="12">
        <FlotoFormItem
          v-model="modelValue.options"
          rules="required"
          :validation-label="t('option', 2)"
        >
          <OptionPicker
            v-model="modelValue.options"
            :export-file-name="modelValue.title"
            @change="handleOptionsChange"
          >
            <template v-slot:header>
              <div class="flex flex-1 justify-between items-center">
                <div class="text-neutral-light md-text-base">
                  {{ t('option', 3) }}
                  <small> ({{ t('drag_to_change_order', { field: t('option') }) }}) </small>
                </div>
                <ImportCsvContainer
                  :module-name="Constants.SINGLE_COLUMN"
                  field-type="raw_string"
                  :submit-button-text="t('save')"
                  :additional-params="additionalParams"
                  @imported="handleImported"
                >
                  <template v-slot:title>
                    {{ t('import') }}
                  </template>
                  <template v-slot:trigger="{ open }">
                    <a
                      class="text-neutral-light md-text-base !flex items-center hover:!text-primary"
                      @click="open"
                    >
                      <MIcon name="plus-circle" class="mx-1" />
                      <span> {{ t('import') }} </span>
                    </a>
                  </template>
                </ImportCsvContainer>
              </div>
            </template>
          </OptionPicker>
        </FlotoFormItem>
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'
import OptionPicker from '@components/data-picker/option-picker/option-picker.vue'
import ImportCsvContainer from '@components/import-csv/import-csv-container.vue'
import { fieldResolutionTypeOptions } from '@data/form'
import CustomSystemFieldMappingPicker from './custom-system-field-mapping-picker.vue'

defineOptions({
  name: 'MultiSelectDropdownProperties',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

// Composables
const { t } = useI18n()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

// Reactive data
const fieldResolutionTypeOptionsData = fieldResolutionTypeOptions()

// Computed properties
const additionalParams = computed(() => {
  return { fieldType: 'multiselect_dropdown_field' }
})

const isSystemFieldSupported = computed(() => {
  if (
    [Constants.USER_SURVEY, Constants.FEEDBACK, Constants.SOFTWARE_LICENSE].indexOf(
      props.moduleName
    ) === -1
  ) {
    return true
  }
  return false
})

// Methods
const handleOptionsChange = (v) => {
  let newDefaultValue = props.modelValue.defaultValue
  if (Array.isArray(props.modelValue.defaultValue)) {
    newDefaultValue = (props.modelValue.defaultValue || []).filter(
      (option) => v.indexOf(option) >= 0
    )
  } else if (!v.includes(props.modelValue.defaultValue)) {
    newDefaultValue = undefined
  }
  emit('update:modelValue', { ...props.modelValue, defaultValue: newDefaultValue })
}

const handleImported = (data) => {
  const options = [...new Set([...props.modelValue.options, ...data.options])]
  emit('update:modelValue', { ...props.modelValue, options })
}
</script>

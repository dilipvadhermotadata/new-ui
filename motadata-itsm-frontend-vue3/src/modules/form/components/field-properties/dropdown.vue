<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    :show-system-managed-field="modelValue.type === 'dropdown' || modelValue.type === 'radio'"
    :hide-hint-text="modelValue.type !== 'dropdown'"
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
          :label="t('system_field')"
          v-model="modelValue.fieldReferenceType"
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
        <FlotoFormItem
          v-model="modelValue.defaultValue"
          :label="t('default_value')"
          :placeholder="t('default_value')"
        >
          <FlotoDropdownPicker
            v-model="modelValue.defaultValue"
            as-input
            :multiple="modelValue.type === 'checkbox'"
            :options="modelValue.options.map((o) => ({ text: o, value: o }))"
            :mode="modelValue.type === 'checkbox' ? 'multiple' : 'default'"
            :placeholder="t(modelValue.type === 'checkbox' ? 'select' : 'select_one')"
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
            @update:modelValue="handleOptionsChange"
          >
            <template v-slot:header>
              <div class="!flex flex-1 justify-between items-center">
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
    <template
      v-if="
        (modelValue.type === 'radio' && moduleName === Constants.USER_SURVEY) ||
        modelValue.type === 'checkbox'
      "
      v-slot:additional-content
    >
      <MDivider v-if="useOnPortal.indexOf(moduleName) >= 0" />
      <MRow>
        <MCol :size="12">
          <MCheckbox v-model:checked="modelValue.attributes.displayOptionVertically">
            {{ t('display_option_vertically') }}
          </MCheckbox>
        </MCol>
      </MRow>
    </template>
  </GenericForm>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'
import OptionPicker from '@components/data-picker/option-picker/option-picker.vue'
import ImportCsvContainer from '@components/import-csv/import-csv-container.vue'
import { fieldResolutionTypeOptions, useOnPortalEnabledModules } from '@data/form'
import CustomSystemFieldMappingPicker from './custom-system-field-mapping-picker.vue'

defineOptions({
  name: 'DropdownProperties',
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
const useOnPortal = useOnPortalEnabledModules

// Computed properties
const additionalParams = computed(() => {
  if (props.modelValue.type === 'radio') {
    return { fieldType: 'radio_field' }
  } else if (props.modelValue.type === 'checkbox') {
    return { fieldType: 'checkbox_field' }
  }
  return { fieldType: 'dropdown_field' }
})

const isSystemFieldSupported = computed(() => {
  if (
    props.modelValue.type === 'dropdown' &&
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

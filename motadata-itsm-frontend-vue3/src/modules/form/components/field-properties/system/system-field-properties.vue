<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    :hide-hint-text="hideHintText"
    v-bind="$attrs"
    :hide-required="modelValue.paramName === 'templateId'"
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template v-slot:additional-fields>
      <!-- <MCol v-if="modelValue.inputType === 'description'" :size="6">
        <FlotoFormItem
          v-model="modelValue.attributes.rows"
          rules="required|min_value:1"
          :label="t('rows')"
          type="number"
          :precision="0"
        />
      </MCol> -->
      <MCol v-if="modelValue.inputType === 'rating'" :sm="6" :size="12">
        <FlotoFormItem
          v-model="modelValue.defaultValue"
          type="number"
          :precision="modelValue.attributes.allowHalf ? 1 : 0"
          :max="5"
          :min="modelValue.attributes.allowHalf ? 0.5 : 1"
          :label="t('default_value')"
          :placeholder="t('default_value')"
        />
      </MCol>
      <!-- <MCol v-if="modelValue.inputType === 'rating'" :size="12">
        <MCheckbox v-model="modelValue.attributes.allowHalf">
          {{ t('allow_half_star') }}
        </MCheckbox>
      </MCol> -->
      <MCol v-if="modelValue.inputType === 'attachment'" :sm="6" :size="12">
        <FlotoFormItem
          v-model="modelValue.attributes.buttonText"
          disabled
          :label="t('button_text')"
          :placeholder="t('button_text')"
          rules="required"
        />
      </MCol>
      <MCol
        v-if="modelValue.inputType === 'description' && moduleName === Constants.SERVICE_CATALOG"
        :size="12"
      >
        <FlotoFormItem :label="t('default_value')">
          <FlotoRichEditor v-model="modelValue.defaultValue" :affix-toolbar="false" />
        </FlotoFormItem>
      </MCol>
    </template>
  </GenericForm>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'

defineOptions({
  name: 'SystemFieldProperties',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

// Composables
const { t } = useI18n()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

// Computed properties
const hideHintText = computed(() => {
  const fieldsWithoutHint = [
    'rating',
    'status',
    'priority',
    'impact',
    'source',
    'urgency',
    'ccemail',
    'attachment',
    'tags',
    'task_type',
    'notify_before',
    'estimated_time',
    'task_completion',
    'vip',
    'restrict_data_access_to_own_company',
    'allow_to_login',
    'verified',
    'do_not_disturb',
    'allow_delegate_approval',
    'allow_delegate_work',
    'allow_delegate_team_approval',
    'allow_delegate_team_work',
    'mfa_enrolled',
    'access_scopes',
  ]
  return fieldsWithoutHint.indexOf(props.modelValue.inputType) >= 0
})
</script>

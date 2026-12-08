<template>
  <div class="ticket-work-action-input">
    <FlotoFormItem
      id="work-type"
      rules="required"
      :label="showLabels ? t('workType') : ''"
      :validation-label="t('workType')"
      :model-value="formData.workType"
    >
      <FlotoDropdownPicker
        v-model="formData.workType"
        as-input
        :placeholder="tc('select')"
        :options="workTypeOptions"
        @update:model-value="handleWorkTypeChange"
      />
    </FlotoFormItem>

    <template v-if="formData.workType">
      <FlotoFormItem
        id="work-description"
        rules="required"
        :label="showLabels ? t('description') : ''"
        :validation-label="t('description')"
        :model-value="formData.description"
      >
        <FlotoRichEditor
          v-model="formData.description"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        v-if="showTimeTracking"
        id="time-spent"
        rules="required"
        :label="showLabels ? t('timeSpent') : ''"
        :validation-label="t('timeSpent')"
        :model-value="formData.timeSpent"
      >
        <FlotoTimeInput
          v-model="formData.timeSpent"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        v-if="showTimeTracking"
        id="billable"
        :label="showLabels ? t('billable') : ''"
        :validation-label="t('billable')"
        :model-value="formData.billable"
      >
        <FlotoSwitch
          v-model="formData.billable"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="attachments"
        :label="showLabels ? t('attachments') : ''"
        :validation-label="t('attachments')"
        :model-value="formData.attachments"
      >
        <FlotoFileUploader
          v-model="formData.attachments"
          multiple
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="visibility"
        :label="showLabels ? t('visibility') : ''"
        :validation-label="t('visibility')"
        :model-value="formData.visibility"
      >
        <FlotoDropdownPicker
          v-model="formData.visibility"
          as-input
          :placeholder="tc('select')"
          :options="visibilityOptions"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="notify-users"
        :label="showLabels ? t('notifyUsers') : ''"
        :validation-label="t('notifyUsers')"
        :model-value="formData.notifyUserIds"
      >
        <FlotoUserPicker
          v-model="formData.notifyUserIds"
          multiple
          :placeholder="t('selectUsers')"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        v-if="customFields.length"
        id="custom-fields"
        :label="showLabels ? t('customFields') : ''"
        :validation-label="t('customFields')"
      >
        <template v-for="field in customFields" :key="field.id">
          <FlotoFormItem
            :id="`custom-field-${field.id}`"
            :rules="field.required ? 'required' : ''"
            :label="showLabels ? field.label : ''"
            :validation-label="field.label"
            :model-value="formData.customFields[field.id]"
          >
            <FlotoValueInput
              v-model="formData.customFields[field.id]"
              :input-type="field.type"
              use-new-tags-input
              :available-keywords="availableKeywords"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              :keyword-placement="keywordPlacement"
            />
          </FlotoFormItem>
        </template>
      </FlotoFormItem>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TicketWorkActionInput' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
  availableKeywords: { type: Array, default: () => [] },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottom' },
  fieldActionTypeMap: { type: Object, default: () => ({}) },
  fieldDetailsMap: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const formData = ref({
  workType: null,
  description: '',
  timeSpent: null,
  billable: false,
  attachments: [],
  visibility: 'internal',
  notifyUserIds: [],
  customFields: {},
  ...(props.modelValue || {}),
})

const customFields = ref([])

const workTypeOptions = computed(() => [
  { value: 'note', label: t('note') },
  { value: 'worklog', label: t('worklog') },
  { value: 'resolution', label: t('resolution') },
])

const visibilityOptions = computed(() => [
  { value: 'internal', label: t('internal') },
  { value: 'public', label: t('public') },
])

const showTimeTracking = computed(() => formData.value.workType === 'worklog')

watch(
  formData,
  () => {
    emit('update:modelValue', formData.value)
  },
  { deep: true }
)

watch(
  () => props.modelValue,
  (newValue) => {
    formData.value = {
      ...formData.value,
      ...(newValue || {}),
    }
  },
  { deep: true }
)

async function loadCustomFields() {
  // TODO: Load custom fields based on work type from API
  customFields.value = []
}

function handleWorkTypeChange() {
  formData.value.timeSpent = null
  formData.value.billable = false
  formData.value.customFields = {}
  loadCustomFields()
}
</script>

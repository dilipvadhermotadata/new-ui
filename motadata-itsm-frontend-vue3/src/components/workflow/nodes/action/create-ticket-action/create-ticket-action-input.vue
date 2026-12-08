<template>
  <div class="create-ticket-action-input">
    <FlotoFormItem
      id="ticket-type"
      rules="required"
      :label="showLabels ? t('ticketType') : ''"
      :validation-label="t('ticketType')"
      :model-value="formData.ticketType"
    >
      <FlotoDropdownPicker
        v-model="formData.ticketType"
        as-input
        :placeholder="tc('select')"
        :options="ticketTypeOptions"
        @update:model-value="handleTicketTypeChange"
      />
    </FlotoFormItem>

    <template v-if="formData.ticketType">
      <FlotoFormItem
        id="ticket-title"
        rules="required"
        :label="showLabels ? t('title') : ''"
        :validation-label="t('title')"
        :model-value="formData.title"
      >
        <FlotoValueInput
          v-model="formData.title"
          input-type="text"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="ticket-description"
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
        id="ticket-category"
        :label="showLabels ? t('category') : ''"
        :validation-label="t('category')"
        :model-value="formData.categoryId"
      >
        <FlotoDropdownPicker
          v-model="formData.categoryId"
          as-input
          searchable
          :placeholder="tc('select')"
          :options="categoryOptions"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="ticket-priority"
        :label="showLabels ? t('priority') : ''"
        :validation-label="t('priority')"
        :model-value="formData.priority"
      >
        <FlotoDropdownPicker
          v-model="formData.priority"
          as-input
          :placeholder="tc('select')"
          :options="priorityOptions"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="ticket-assignee"
        :label="showLabels ? t('assignee') : ''"
        :validation-label="t('assignee')"
        :model-value="formData.assigneeId"
      >
        <FlotoUserPicker
          v-model="formData.assigneeId"
          :placeholder="t('selectUser')"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="ticket-due-date"
        :label="showLabels ? t('dueDate') : ''"
        :validation-label="t('dueDate')"
        :model-value="formData.dueDate"
      >
        <FlotoDateTimePicker
          v-model="formData.dueDate"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="ticket-tags"
        :label="showLabels ? t('tags') : ''"
        :validation-label="t('tags')"
        :model-value="formData.tags"
      >
        <FlotoTagInput
          v-model="formData.tags"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="ticket-watchers"
        :label="showLabels ? t('watchers') : ''"
        :validation-label="t('watchers')"
        :model-value="formData.watcherIds"
      >
        <FlotoUserPicker
          v-model="formData.watcherIds"
          multiple
          :placeholder="t('selectUsers')"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <template v-if="customFields.length">
        <FlotoFormItem
          v-for="field in customFields"
          :id="`custom-field-${field.id}`"
          :key="field.id"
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
    </template>
  </div>
</template>

<script setup>
import { reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'CreateTicketActionInput' })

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

const formData = reactive({
  ticketType: null,
  title: '',
  description: '',
  categoryId: null,
  priority: 'medium',
  assigneeId: null,
  dueDate: null,
  tags: [],
  watcherIds: [],
  customFields: {},
  ...props.modelValue,
})

const categoryOptions = []
const customFields = []

const ticketTypeOptions = computed(() => [
  { value: 'incident', label: t('incident') },
  { value: 'problem', label: t('problem') },
  { value: 'change', label: t('change') },
  { value: 'service', label: t('service') },
])

const priorityOptions = computed(() => [
  { value: 'low', label: t('low') },
  { value: 'medium', label: t('medium') },
  { value: 'high', label: t('high') },
  { value: 'urgent', label: t('urgent') },
])

watch(
  formData,
  (newVal) => {
    emit('update:modelValue', { ...newVal })
  },
  { deep: true }
)

watch(
  () => props.modelValue,
  (newValue) => {
    Object.assign(formData, newValue)
  },
  { deep: true }
)

function handleTicketTypeChange() {
  formData.categoryId = null
  formData.customFields = {}
}
</script>

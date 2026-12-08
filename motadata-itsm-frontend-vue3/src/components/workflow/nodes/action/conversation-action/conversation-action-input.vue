<template>
  <div class="conversation-action-input">
    <FlotoFormItem
      id="conversation-type"
      rules="required"
      :label="showLabels ? t('conversationType') : ''"
      :validation-label="t('conversationType')"
      :model-value="formData.conversationType"
    >
      <FlotoDropdownPicker
        v-model="formData.conversationType"
        as-input
        :placeholder="tc('select')"
        :options="conversationTypeOptions"
        @update:model-value="handleConversationTypeChange"
      />
    </FlotoFormItem>

    <template v-if="formData.conversationType">
      <FlotoFormItem
        id="participants"
        rules="required"
        :label="showLabels ? t('participants') : ''"
        :validation-label="t('participants')"
        :model-value="formData.participantIds"
      >
        <FlotoUserPicker
          v-model="formData.participantIds"
          multiple
          :placeholder="t('selectUsers')"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :keyword-placement="keywordPlacement"
        />
      </FlotoFormItem>

      <FlotoFormItem
        id="message"
        rules="required"
        :label="showLabels ? t('message') : ''"
        :validation-label="t('message')"
        :model-value="formData.message"
      >
        <FlotoRichEditor
          v-model="formData.message"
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
        id="notification-options"
        :label="showLabels ? t('notificationOptions') : ''"
        :validation-label="t('notificationOptions')"
        :model-value="formData.notificationOptions"
      >
        <FlotoCheckboxGroup
          v-model="formData.notificationOptions"
          :options="notificationOptionsList"
        />
      </FlotoFormItem>

      <template v-if="formData.conversationType === 'scheduled'">
        <FlotoFormItem
          id="schedule-time"
          rules="required"
          :label="showLabels ? t('scheduleTime') : ''"
          :validation-label="t('scheduleTime')"
          :model-value="formData.scheduleTime"
        >
          <FlotoDateTimePicker
            v-model="formData.scheduleTime"
            :available-keywords="availableKeywords"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :keyword-placement="keywordPlacement"
          />
        </FlotoFormItem>

        <FlotoFormItem
          id="repeat-options"
          :label="showLabels ? t('repeatOptions') : ''"
          :validation-label="t('repeatOptions')"
          :model-value="formData.repeatOption"
        >
          <FlotoDropdownPicker
            v-model="formData.repeatOption"
            as-input
            :placeholder="tc('select')"
            :options="repeatOptionsList"
          />
        </FlotoFormItem>
      </template>
    </template>
  </div>
</template>

<script setup>
import { reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ConversationActionInput' })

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
  conversationType: null,
  participantIds: [],
  message: '',
  attachments: [],
  notificationOptions: ['email'],
  scheduleTime: null,
  repeatOption: null,
  ...props.modelValue,
})

const conversationTypeOptions = computed(() => [
  { value: 'immediate', label: t('immediate') },
  { value: 'scheduled', label: t('scheduled') },
])

const notificationOptionsList = computed(() => [
  { value: 'email', label: t('email') },
  { value: 'inApp', label: t('inApp') },
  { value: 'sms', label: t('sms') },
])

const repeatOptionsList = computed(() => [
  { value: 'daily', label: t('daily') },
  { value: 'weekly', label: t('weekly') },
  { value: 'monthly', label: t('monthly') },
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

function handleConversationTypeChange() {
  if (formData.conversationType !== 'scheduled') {
    formData.scheduleTime = null
    formData.repeatOption = null
  }
}
</script>

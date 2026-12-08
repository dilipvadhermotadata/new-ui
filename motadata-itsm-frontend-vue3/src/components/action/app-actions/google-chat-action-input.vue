<template>
  <div class="flex flex-col">
    <EmailNotificationPicker
      v-if="useEmailNotificationTemplate && useEmailContent"
      class="absolute top-0 right-2.5"
      :module-name="moduleName"
      :service-catalog-id="parentId"
      @selected="handleSelectedEmailNotification"
    >
      <template v-slot:trigger="{ toggle }">
        <FlotoAnchorLink
          :aria-label="tc('insert_from_template')"
          class="absolute top-0 right-2.5"
          @click="toggle"
        >
          {{ tc('insert_from_template') }}
        </FlotoAnchorLink>
      </template>
    </EmailNotificationPicker>
    <FlotoFormItem
      v-if="useEmail"
      :model-value="notifyEmails"
      :label="tc('email_plural', 2)"
      :vid="`${guid}-notify-emails`"
      :rules="emailsValidation"
      style="position: relative"
    >
      <FlotoTagsPicker v-model="notifyEmails" type="email" />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="useTechnicianGroup"
      id="technician-group-picker"
      :model-value="groupIds"
      :label="tc('technician_group')"
      :vid="`${guid}-groupIds`"
      :rules="technicianGroupValidation"
    >
      <FlotoTechnicianGroupPicker
        v-model="groupIds"
        :style="{ flex: '1 1 70%' }"
        as-input
        multiple
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="useEmailContent"
      id="googlechatcontentinput"
      :key="googleChatContentRenderCount"
      v-model="googleChatContent"
      :label="t('content')"
      :vid="`${guid}-google-chat-content`"
      :rows="4"
      rules="required"
      :placeholder="t('google_chat_content')"
      :style="emailContentStyle"
      type="textarea"
    >
      <template v-slot:before-input>
        <KeywordSelector
          ref="googleChatContentKeywordPopup"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :placement="keywordPlacement"
          @selected="insertKeywordForGoogleChatContent"
          @hide="googleChatContentKeywordSelectorHide"
        />
      </template>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import EmailNotificationPicker from '@/components/data-picker/email-notification-picker.vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import { generateId } from '@/utils/id'

defineOptions({ name: 'GoogleChatActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomRight' },
  emailContentStyle: { type: Object, default: undefined },
  availableKeywords: { type: Object, default: undefined },
  parentId: { type: Number, default: undefined },
  useEmailNotificationTemplate: { type: Boolean, default: true },
  useEmail: { type: Boolean, default: false },
  useTechnicianGroup: { type: Boolean, default: false },
  showLabels: { type: Boolean, default: true },
  useEmailContent: { type: Boolean, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()
const googleChatContentRenderCount = ref(1)

const instance = getCurrentInstance()

const emailsValidation = computed(() => {
  const rules = { required: false, email: true }
  if ((groupIds.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const technicianGroupValidation = computed(() => {
  const rules = { required: false }
  if ((notifyEmails.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const notifyEmails = computed({
  get() {
    return (props.modelValue || {}).notifyEmails
  },
  set(notifyEmails) {
    emit('update:modelValue', { ...(props.modelValue || {}), notifyEmails })
  },
})

const groupIds = computed({
  get() {
    return (props.modelValue || {}).groupIds
  },
  set(groupIds) {
    emit('update:modelValue', { ...(props.modelValue || {}), groupIds })
  },
})

const googleChatContent = computed({
  get() {
    return (props.modelValue || {}).googleChatContent
  },
  set(googleChatContent) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      googleChatContent,
    })
  },
})

function insertKeywordForGoogleChatContent(keyword) {
  let input = document.getElementById('googlechatcontentinput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  const content = `${(input.value || '').substring(
    0,
    currentSelection
  )} ${keyword.keyword} ${(input.value || '').substring(currentSelection)}`
  googleChatContent.value = content
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function googleChatContentKeywordSelectorHide() {
  let input = document.getElementById('googlechatcontentinput')?.querySelector('textarea')
  if (input) input.focus()
}

function handleSelectedEmailNotification(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    googleChatContent: item.googleChatContent,
  })
  googleChatContentRenderCount.value++
}
</script>

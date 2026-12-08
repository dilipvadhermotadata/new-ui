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
      :model-value="notifyNumbers"
      :label="tc('contact_no')"
      :vid="`${guid}-contact-no`"
      :rules="contactNumberValidation"
      style="position: relative"
    >
      <FlotoTagsPicker v-model="notifyNumbers" type="contact_number" />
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
      id="whatsappcontentinput"
      :key="whatsAppContentRenderCount"
      v-model="whatsAppContent"
      :label="t('content')"
      :vid="`${guid}-whats-app-content`"
      :rows="4"
      rules="required"
      :placeholder="t('content')"
      :style="emailContentStyle"
      type="textarea"
    >
      <template v-slot:before-input>
        <KeywordSelector
          ref="whatsAppContentKeywordPopup"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :placement="keywordPlacement"
          @selected="insertKeywordForWhatsAppContent"
          @hide="whatsAppContentKeywordSelectorHide"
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

defineOptions({ name: 'WhatsAppActionInput' })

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
const whatsAppContentRenderCount = ref(1)

const instance = getCurrentInstance()

const contactNumberValidation = computed(() => {
  const rules = { required: false, contact_number: true }
  if ((groupIds.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const technicianGroupValidation = computed(() => {
  const rules = { required: false }
  if ((notifyNumbers.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const notifyNumbers = computed({
  get() {
    return (props.modelValue || {}).notifyNumbers
  },
  set(notifyNumbers) {
    emit('update:modelValue', { ...(props.modelValue || {}), notifyNumbers })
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

const whatsAppContent = computed({
  get() {
    return (props.modelValue || {}).whatsAppContent
  },
  set(whatsAppContent) {
    emit('update:modelValue', { ...(props.modelValue || {}), whatsAppContent })
  },
})

function insertKeywordForWhatsAppContent(keyword) {
  let input = document.getElementById('whatsappcontentinput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  const content = `${(input.value || '').substring(
    0,
    currentSelection
  )} ${keyword.keyword} ${(input.value || '').substring(currentSelection)}`
  whatsAppContent.value = content

  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function whatsAppContentKeywordSelectorHide() {
  let input = document.getElementById('whatsappcontentinput')?.querySelector('textarea')
  if (input) input.focus()
}

function handleSelectedEmailNotification(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    whatsAppContent: item.whatsAppContent,
  })
  whatsAppContentRenderCount.value++
}
</script>

<template>
  <div ref="rootRef" class="flex flex-col">
    <FlotoFormItem
      v-if="takeSms"
      v-model="contactNumber"
      :label="tc('contact_no')"
      :vid="`${guid}-contactNumber`"
      :rules="smsValidation"
      style="position: relative"
    >
      <FlotoTagsPicker v-model="contactNumber" type="sms">
        <template #external-add-btn>
          <KeywordSelector
            v-if="moduleName"
            ref="contactNoKeywordPopup"
            only-contact-no-placeholder
            :available-keywords="availableKeywords"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :placement="keywordPlacement"
            @selected="insertKeywordForContactNo"
            @is-open="contactNoKeywordPopupIsOpen"
          >
            <MTag
              ref="keyboardSelectorRef"
              tabindex="0"
              role="button"
              variant="default"
              :closable="false"
              :aria-label="t('add_contact_no_placeholder')"
              class="mb-2"
              @keydown="(event) => handleKeyDown(event, keyboardSelectorRef)"
            >
              <MIcon name="plus" size="sm" />
              {{ tc('add_contact_no_placeholder') }}
            </MTag>
          </KeywordSelector>
        </template>
      </FlotoTagsPicker>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="takeTechnicianGroup"
      id="technician-group-picker"
      :label="tc('technician_group')"
      :vid="`${guid}-technicianGroups`"
    >
      <FlotoTechnicianGroupPicker v-model="technicianGroups" as-input multiple />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="useSmsContent"
      id="smsContent"
      v-model="content"
      rules="required"
      :label="tc('content')"
      :vid="`${guid}-content`"
      :rows="8"
      :placeholder="tc('content')"
      type="textarea"
      :style="smsContentStyle"
      style="position: relative"
    >
      <template #before-input>
        <KeywordSelector
          v-if="moduleName"
          ref="contentKeywordPopup"
          :class="isNotification ? 'keyword-style' : ''"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :placement="keywordPlacement"
          @selected="insertKeywordForContent"
          @hide="contentKeywordSelectorHide"
          @is-open="contentKeywordPopupIsOpen"
        >
          <a
            ref="anchorLinkRef"
            tabindex="0"
            role="button"
            :aria-label="t('insert_placeholder')"
            class="keyword-trigger keyword-trigger-new"
            @keydown="(event) => handleKeyDown(event, anchorLinkRef)"
          >
            <small>{{ t('insert_placeholder') }}</small>
          </a>
        </KeywordSelector>
      </template>
    </FlotoFormItem>
    <div>
      <FlotoFormItem v-if="showCount" :label="t('character_count')">
        <MBadge
          :overflow-count="999"
          :color="'#108ee9'"
          show-zero
          :count="content.length ? content.length : 0"
          class="mr-1"
        >
          &nbsp; &nbsp;
        </MBadge>
      </FlotoFormItem>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import { generateId } from '@/utils/id'
import { keyEvents } from '@/utils/keyevents'

defineOptions({ name: 'SmsActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  takeSms: { type: Boolean, default: false },
  takeTechnicianGroup: { type: Boolean, default: false },
  showCount: { type: Boolean, default: false },
  isNotification: { type: Boolean, default: false },
  useSmsContent: { type: Boolean, required: true },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomLeft' },
  smsContentStyle: { type: Object, default: undefined },
  availableKeywords: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()
const rootRef = ref(null)
const contactNoKeywordPopup = ref(null)
const contentKeywordPopup = ref(null)
const keyboardSelectorRef = ref(null)
const anchorLinkRef = ref(null)

const smsValidation = computed(() => {
  const rules = { required: false, max: 15 }
  if (!props.takeTechnicianGroup) {
    rules.required = true
  }
  if ((technicianGroups.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const contactNumber = computed({
  get() {
    return (props.modelValue || {}).contactNumber
  },
  set(contactNumber) {
    emit('update:modelValue', { ...(props.modelValue || {}), contactNumber })
  },
})

const technicianGroups = computed({
  get() {
    return (props.modelValue || {}).technicianGroups
  },
  set(technicianGroups) {
    emit('update:modelValue', { ...(props.modelValue || {}), technicianGroups })
  },
})

const content = computed({
  get() {
    return (props.modelValue || {}).content || ''
  },
  set(content) {
    emit('update:modelValue', { ...(props.modelValue || {}), content })
  },
})

function handleKeyDown($event, buttonRefValue) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRefValue) {
        buttonRefValue.$el.click()
      }
    }
  }
}

function insertKeywordForContactNo(keyword) {
  if ((contactNumber.value || []).indexOf(keyword.keyword) === -1) {
    contactNumber.value = [...(contactNumber.value || []), keyword.keyword]
    contactNoKeywordPopup.value.hide()
  }
}

function insertKeywordForContent(keyword) {
  let input =
    document.getElementById('smsContent')?.querySelector('textarea') ||
    document.querySelector('textarea#smsContent')
  if (!input) return
  const currentSelection = input.selectionStart
  const contentVal = `${(input.value || '').substring(0, currentSelection)} ${
    keyword.keyword
  } ${(input.value || '').substring(currentSelection)}`
  content.value = contentVal

  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function contentKeywordSelectorHide() {
  let input =
    document.getElementById('smsContent')?.querySelector('textarea') ||
    document.querySelector('textarea#smsContent')
  input?.focus()
}

function contentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    contactNoKeywordPopup.value?.handleClose()
  }
}

function contactNoKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    contentKeywordPopup.value?.handleClose()
  }
}
</script>

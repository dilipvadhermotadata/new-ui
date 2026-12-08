<template>
  <div class="flex flex-col">
    <EmailNotificationPicker
      v-if="
        useEmailNotificationTemplate &&
        moduleName &&
        useEmailContent &&
        [constants.ADMIN, constants.AUTO_TICKET_CREATE].indexOf(moduleName) === -1
      "
      :style="{
        position: 'absolute',
        top: showLabels ? '-58px' : '-44px',
        right: '10px',
      }"
      :module-name="moduleName"
      :service-catalog-id="parentId"
      @selected="handleSelectedEmailNotification"
    >
      <template v-slot:trigger="{ toggle }">
        <FlotoAnchorLink
          :aria-label="tc('insert_from_template')"
          :style="{
            position: 'absolute',
            top: showLabels ? '-58px' : '-44px',
            right: '10px',
          }"
          @click="toggle"
        >
          {{ tc('insert_from_template') }}</FlotoAnchorLink
        >
      </template>
    </EmailNotificationPicker>
    <FlotoFormItem
      v-if="takeEmails"
      v-model="emails"
      :label="tc('email_plural', 2)"
      :vid="`${guid}-emails`"
      :rules="emailsValidation"
      style="position: relative"
    >
      <div class="flex flex-1">
        <FlotoDropdownPicker
          v-model="emailSetActionType"
          :style="{ flex: '1 1 30%', maxWidth: '30%' }"
          as-input
          :allow-clear="false"
          :placeholder="tc('select')"
          :options="fieldActionTypeMap.emails"
        />
        <FlotoFormItem
          v-if="emailSetActionType === 'from'"
          v-model="emails"
          :rules="emailsValidation"
          :validation-label="tc('email_plural', 2)"
          :style="{ width: '70%' }"
        >
          <FlotoDropdownPicker
            v-model="emails"
            as-input
            searchable
            :options="fieldDetailsMap.emails"
          />
        </FlotoFormItem>
        <FlotoFormItem
          v-else
          v-model="emails"
          :rules="emailsValidation"
          :validation-label="tc('email_plural', 2)"
        >
          <FlotoTagsPicker v-model="emails" type="email">
            <template v-slot:external-add-btn>
              <KeywordSelector
                v-if="moduleName && allowedKeyword"
                ref="emailKeywordPopup"
                only-email-placeholder
                :available-keywords="availableKeywords"
                :module-name="moduleName"
                :sub-module-name="subModuleName"
                :placement="keywordPlacement"
                @selected="insertKeywordForEmail"
                @is-open="emailKeywordPopupIsOpen"
              >
                <MTag
                  ref="keyboardSelectorRef"
                  tabindex="0"
                  role="button"
                  variant="default"
                  :closable="false"
                  :aria-label="t('add_email_placeholder')"
                  @keydown="handleKeyDown"
                >
                  <MIcon name="plus" size="sm" />
                  {{ tc('add_email_placeholder') }}
                </MTag>
              </KeywordSelector>
            </template>
          </FlotoTagsPicker>
        </FlotoFormItem>
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="useCcEmail && modelValue.action === 'send_an_email'"
      id="emails-picker"
      v-model="ccEmails"
      class="w-full"
      :label="tc('cc_email', 2)"
      :vid="`${guid}-cc-emails`"
      :rules="ccEmailValidation"
    >
      <div class="flex flex-1">
        <FlotoDropdownPicker
          v-model="ccEmailSetActionType"
          :style="{ flex: '1 1 30%', maxWidth: '30%' }"
          as-input
          :allow-clear="false"
          :placeholder="tc('select')"
          :options="fieldActionTypeMap.ccEmails"
        />
        <FlotoFormItem
          v-if="ccEmailSetActionType === 'from'"
          v-model="ccEmails"
          :rules="ccEmailValidation"
          :validation-label="tc('cc_email', 2)"
          :style="{ width: '70%' }"
        >
          <FlotoDropdownPicker
            v-model="ccEmails"
            :style="{ flex: '1 1 70%' }"
            as-input
            searchable
            :options="fieldDetailsMap.ccEmails"
          />
        </FlotoFormItem>
        <FlotoFormItem
          v-else
          v-model="ccEmails"
          :rules="ccEmailValidation"
          :validation-label="tc('cc_email', 2)"
        >
          <FlotoTagsPicker v-model="ccEmails" type="email" />
        </FlotoFormItem>
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="takeTechnicianGroup"
      id="technician-group-picker"
      v-model="technicianGroups"
      :label="tc('technician_group')"
      :vid="`${guid}-technicianGroups`"
      :rules="technicianGroupsValidation"
    >
      <div class="flex flex-1">
        <FlotoDropdownPicker
          v-model="groupSetActionType"
          :style="{ flex: '1 1 30%' }"
          as-input
          :allow-clear="false"
          :placeholder="tc('select')"
          :options="fieldActionTypeMap.groupIds"
        />
        <FlotoFormItem
          v-if="groupSetActionType === 'from'"
          v-model="technicianGroups"
          :rules="technicianGroupsValidation"
          :validation-label="tc('technician_group')"
          :style="{ width: '70%' }"
        >
          <FlotoDropdownPicker
            v-model="technicianGroups"
            :style="{ flex: '1 1 70%' }"
            as-input
            searchable
            :options="fieldDetailsMap.groupIds"
          />
        </FlotoFormItem>
        <FlotoTechnicianGroupPicker
          v-else
          v-model="technicianGroups"
          :style="{ flex: '1 1 70%' }"
          as-input
          multiple
        />
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="useEmailContent"
      :id="`subject-${guid}`"
      v-model="subject"
      :placeholder="t('subject')"
      :label="t('subject')"
      :vid="`${guid}-subject`"
      rules="required"
      style="position: relative"
    >
      <template v-if="moduleName && allowedKeyword" v-slot:before-input>
        <KeywordSelector
          ref="subjectKeywordPopup"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :available-keywords="availableKeywords"
          :placement="keywordPlacement"
          @selected="insertKeywordForSubject"
          @hide="subjectKeywordSelectorHide"
          @is-open="subjectKeywordPopupIsOpen"
        />
      </template>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="useEmailContent"
      id="content-input"
      v-model="content"
      :key="contentRenderCount"
      :label="t('content')"
      :vid="`${guid}-content`"
      rules="required"
      :style="emailContentStyle"
      style="position: relative"
    >
      <KeywordSelector
        v-if="moduleName && allowedKeyword"
        ref="contentKeywordPopup"
        :available-keywords="availableKeywords"
        :module-name="moduleName"
        :sub-module-name="subModuleName"
        :placement="keywordPlacement"
        @selected="insertKeywordForContent"
        @hide="contentKeywordSelectorHide"
        @is-open="contentKeywordPopupIsOpen"
      />
      <div class="inline-block w-full">
        <FlotoRichEditor
          ref="emailContent"
          v-model="content"
          use-public-api
          :min-rows="5"
          :max-height="200"
          :affix-toolbar="false"
          :placeholder="t('content')"
          :disallowed-extensions="['video']"
        />
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="moduleName === constants.ASSET_MOVEMENT"
      id="placeholder-configure"
      :label="tc('placeholder_configuration')"
    >
      <PlaceholderConfigureInput v-model="configurableKeywordForEmail" />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import EmailNotificationPicker from '@/components/data-picker/email-notification-picker.vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import PlaceholderConfigureInput from '@/components/placeholder-configure/placeholder-configure-input.vue'
import { generateId } from '@/utils/id'
import { keyEvents } from '@/utils/keyevents'

defineOptions({ name: 'EmailActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  takeEmails: { type: Boolean, default: false },
  takeTechnicianGroup: { type: Boolean, default: false },
  useEmailContent: { type: Boolean, required: true },
  useEmailNotificationTemplate: { type: Boolean, default: true },
  allowedKeyword: { type: Boolean, default: true },
  isNotification: { type: Boolean, default: false },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomRight' },
  emailContentStyle: { type: Object, default: undefined },
  availableKeywords: { type: Object, default: undefined },
  parentId: { type: Number, default: undefined },
  showLabels: { type: Boolean, default: true },
  fieldActionTypeMap: {
    type: Object,
    default() {
      return {}
    },
  },
  fieldDetailsMap: {
    type: Object,
    default() {
      return {}
    },
  },
  useCcEmail: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()
const emailNoficationId = ref(0)
const contentRenderCount = ref(1)

const emailKeywordPopup = ref(null)
const subjectKeywordPopup = ref(null)
const contentKeywordPopup = ref(null)
const emailContent = ref(null)
const keyboardSelectorRef = ref(null)

const instance = getCurrentInstance()

const emailsValidation = computed(() => {
  const rules = { required: false }
  if (!props.takeTechnicianGroup && !props.useCcEmail) {
    rules.required = true
  }
  if ((technicianGroups.value || []).length === 0 && (ccEmails.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const technicianGroupsValidation = computed(() => {
  const rules = { required: false }
  if (!props.takeEmails && !props.useCcEmail) {
    rules.required = true
  }
  if ((emails.value || []).length === 0 && (ccEmails.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const ccEmailValidation = computed(() => {
  const rules = { required: false }
  if (!props.takeEmails && !technicianGroups.value) {
    rules.required = true
  }
  if ((emails.value || []).length === 0 && (technicianGroups.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const emails = computed({
  get() {
    return (props.modelValue || {}).emails
  },
  set(emails) {
    emit('update:modelValue', { ...(props.modelValue || {}), emails })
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

const subject = computed({
  get() {
    return (props.modelValue || {}).subject
  },
  set(subject) {
    emit('update:modelValue', { ...(props.modelValue || {}), subject })
  },
})

const content = computed({
  get() {
    return (props.modelValue || {}).content
  },
  set(content) {
    emit('update:modelValue', { ...(props.modelValue || {}), content })
  },
})

const groupSetActionType = computed({
  get() {
    return (props.modelValue || {}).groupSetActionType
  },
  set(groupSetActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      groupSetActionType,
    })
  },
})

const emailSetActionType = computed({
  get() {
    return (props.modelValue || {}).emailSetActionType || 'to'
  },
  set(emailSetActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      emailSetActionType,
    })
  },
})

const ccEmailSetActionType = computed({
  get() {
    return (props.modelValue || {}).ccEmailSetActionType || 'to'
  },
  set(ccEmailSetActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      ccEmailSetActionType,
    })
  },
})

const ccEmails = computed({
  get() {
    return (props.modelValue || {}).ccEmails
  },
  set(ccEmails) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      ccEmails,
    })
  },
})

const configurableKeywordForEmail = computed({
  get() {
    return (props.modelValue || {}).configurableKeywordForEmail
  },
  set(configurableKeywordForEmail) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      configurableKeywordForEmail,
    })
  },
})

watch(groupSetActionType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    technicianGroups.value = undefined
  }
})

watch(emailSetActionType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    emails.value = undefined
  }
})

watch(ccEmailSetActionType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    ccEmails.value = undefined
  }
})

function handleKeyDown($event) {
  const buttonRef = keyboardSelectorRef.value
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef) {
        buttonRef.$el.click()
      }
    }
  }
}

function reRenderRichEditor() {
  contentRenderCount.value++
}

function insertKeywordForContent(keyword) {
  emailContent.value.addContentAtCurrentPosition(keyword.keyword)
}

function insertKeywordForEmail(keyword) {
  if ((emails.value || []).indexOf(keyword.keyword) === -1) {
    emails.value = [...(emails.value || []), keyword.keyword]
    emailKeywordPopup.value.hide()
  }
}

function insertKeywordForSubject(keyword) {
  let input = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (!input) return
  const currentSelection = input.selectionStart
  subject.value = `${input.value.substring(0, currentSelection)} ${
    keyword.keyword
  } ${input.value.substring(currentSelection)}`
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function subjectKeywordSelectorHide() {
  let input = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (input) input.focus()
}

function contentKeywordSelectorHide() {
  emailContent.value.focus()
}

function subjectKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    contentKeywordPopup.value.handleClose()
    if (props.takeEmails) {
      emailKeywordPopup.value.handleClose()
    }
  }
}

function contentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopup.value.handleClose()
    if (props.takeEmails) {
      emailKeywordPopup.value.handleClose()
    }
  }
}

function emailKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopup.value.handleClose()
    contentKeywordPopup.value.handleClose()
  }
}

function handleSelectedEmailNotification(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    content: item.content,
    subject: item.subject,
    configurableKeywordForEmail: item.configurableKeywordListEmail,
  })
  contentRenderCount.value++
}

defineExpose({
  reRenderRichEditor,
})
</script>

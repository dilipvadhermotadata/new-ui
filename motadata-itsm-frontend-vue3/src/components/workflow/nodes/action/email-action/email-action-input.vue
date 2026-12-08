<template>
  <div class="flex flex-col email-action-input">
    <!-- "Insert from template" — a right-aligned inline action above the fields.
         (Was `position: fixed`, which overlapped the Subject input.) -->
    <div
      v-if="
        useEmailNotificationTemplate &&
        moduleName &&
        useEmailContent &&
        [constants.ADMIN, constants.AUTO_TICKET_CREATE].indexOf(moduleName) === -1
      "
      class="flex justify-end mb-1"
    >
      <EmailNotificationPicker
        :module-name="moduleName"
        :service-catalog-id="parentId"
        @selected="handleSelectedEmailNotification"
      >
        <template v-slot:trigger="{ toggle }">
          <MButton
            variant="transparent"
            class="wf-email-template-btn text-sm !text-[var(--page-text-color)]"
            :aria-label="t('insert_from_template')"
            @click="toggle"
          >
            {{ t('insert_from_template') }}
          </MButton>
        </template>
      </EmailNotificationPicker>
    </div>
    <!-- Body: everything below "Insert from template" wraps in a 12px-padded card. -->
    <div class="flex flex-col px-3 pt-2 pb-0 !bg-[var(--dashboard-background)] rounded">
      <FlotoFormItem
        v-if="takeEmails"
        :label="tc('email_plural', 2)"
        :vid="`${guid}-emails`"
        :rules="emailsValidation"
        class="relative"
        :model-value="emails"
      >
        <MultipleSelectorComboInput
          v-model="emails"
          :label="tc('email_plural', 2)"
          input-type="email"
          is-array
          value-type="string"
        >
          <template v-slot:direct="{ item, update }">
            <FlotoTagsPicker
              :model-value="Array.isArray(item.value) ? item.value : []"
              class="tag-input-container"
              :get-popup-container="getPopupContainer"
              type="email"
              @update:model-value="(value) => update({ value: value || [] })"
            >
              <template v-slot:external-add-btn>
                <KeywordSelector
                  v-if="moduleName && allowedKeyword"
                  :ref="(el) => (emailKeywordPopupRefs[item.guid] = el)"
                  only-email-placeholder
                  :available-keywords="availableKeywords"
                  :module-name="moduleName"
                  :sub-module-name="subModuleName"
                  :placement="keywordPlacement"
                  @selected="(keyword) => insertKeywordForEmail(keyword, item, update)"
                  @is-open="(isOpen) => emailKeywordPopupIsOpen(isOpen, item.guid)"
                >
                  <MTag
                    tabindex="0"
                    role="button"
                    variant="default"
                    :closable="false"
                    class="wf-email-placeholder-tag"
                    :aria-label="t('add_email_placeholder')"
                    @keydown="handleKeyDown"
                  >
                    <MIcon name="plus" size="sm" class="mr-1" />
                    {{ t('add_email_placeholder') }}
                  </MTag>
                </KeywordSelector>
              </template>
            </FlotoTagsPicker>
          </template>
          <template v-slot:reference="{ item, update }">
            <ReferenceFieldSelector
              :model-value="item.value"
              is-array
              value-type="string"
              @update:model-value="(value) => update({ value })"
            />
          </template>
        </MultipleSelectorComboInput>
      </FlotoFormItem>
      <FlotoFormItem
        v-if="useCcEmail && modelValue?.action === 'send_an_email'"
        id="emails-picker"
        class="w-full"
        :label="tc('cc_email', 2)"
        :vid="`${guid}-cc-emails`"
        :rules="ccEmailValidation"
        :model-value="ccEmails"
      >
        <MultipleSelectorComboInput
          v-model="ccEmails"
          :label="tc('cc_email', 2)"
          input-type="email"
          is-array
          value-type="string"
        >
          <template v-slot:direct="{ item, update }">
            <FlotoTagsPicker
              :model-value="Array.isArray(item.value) ? item.value : []"
              class="tag-input-container"
              :get-popup-container="getPopupContainer"
              type="email"
              @update:model-value="(value) => update({ value: value || [] })"
            />
          </template>
          <template v-slot:reference="{ item, update }">
            <ReferenceFieldSelector
              :model-value="item.value"
              is-array
              value-type="string"
              @update:model-value="(value) => update({ value })"
            />
          </template>
        </MultipleSelectorComboInput>
      </FlotoFormItem>
      <FlotoFormItem
        v-if="takeTechnicianGroup"
        id="technician-group-picker"
        :label="tc('technician_group')"
        :vid="`${guid}-technicianGroups`"
        :rules="technicianGroupsValidation"
        :model-value="technicianGroups"
      >
        <div class="flex flex-1">
          <SelectorCombo
            v-model="technicianGroups"
            :value-origin-type="technicianGroupsValueOriginType"
            :hidden-types="['expression']"
            class="w-full"
            @update:valueOriginType="setTechnicianGroupsValueOriginType"
          >
            <template v-slot:direct>
              <FlotoTechnicianGroupPicker
                v-model="technicianGroups"
                class="group-picker w-full"
                :style="{ flex: '1 1 auto', width: '100%' }"
                as-input
                multiple
              />
            </template>
            <template v-slot:reference>
              <ReferenceFieldSelector
                v-model="technicianGroups"
                :placeholder="tc('select')"
                is-array
                skip-array-type-check
                value-type="long"
                input-type="technician_group"
                :drawer-title="t('select_technician_group')"
              />
            </template>
          </SelectorCombo>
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
        class="relative"
      >
        <template v-if="moduleName && allowedKeyword" v-slot:before-input>
          <KeywordSelector
            ref="subjectKeywordPopupRef"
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
        :key="contentRenderCount"
        :label="t('content')"
        :vid="`${guid}-content`"
        rules="required"
        :style="emailContentStyle"
        class="relative"
        :model-value="content"
      >
        <KeywordSelector
          v-if="moduleName && allowedKeyword"
          ref="contentKeywordPopupRef"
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
            ref="emailContentRef"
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
        v-if="showPlaceholderConfigure"
        id="placeholder-configure"
        class="!mb-1"
        :label="t('placeholder_configuration')"
        :model-value="configurableKeywordForEmail"
      >
        <PlaceholderConfigureInput
          v-model="configurableKeywordForEmail"
          :module-name="moduleName"
          defined-property-type="email_template_type"
        />
      </FlotoFormItem>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, inject, onMounted } from 'vue'
import constants from '@/constants'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import SelectorCombo from '../../selector-combo.vue'
import MultipleSelectorComboInput from '../multiple-selector-combo-input.vue'
import EmailNotificationPicker from '@components/data-picker/email-notification-picker.vue'
import PlaceholderConfigureInput from '@src/components/placeholder-configure/placeholder-configure-input.vue'
import { generateId } from '@utils/id'
import { keyEvents } from '@utils/keyevents'
import { useI18n } from '@/composables/useI18n'
import { inferReferenceOrigin } from '../../../helpers/value-origin'

defineOptions({ name: 'EmailActionInput' })

const canvasContext = inject('canvasContext')

// On-demand: load picker data needed by this form
onMounted(() => {
  if (canvasContext?.ensurePickerData) {
    canvasContext.ensurePickerData(['technicianGroup'])
  }
})

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  takeEmails: { type: Boolean, default: false },
  takeTechnicianGroup: { type: Boolean, default: false },
  useEmailContent: { type: Boolean, required: true },
  // eslint-disable-next-line
  useEmailNotificationTemplate: { type: Boolean, default: true },
  // eslint-disable-next-line
  allowedKeyword: { type: Boolean, default: true },
  isNotification: { type: Boolean, default: false },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomRight' },
  emailContentStyle: { type: Object, default: undefined },
  availableKeywords: { type: Object, default: undefined },
  parentId: { type: Number, default: undefined },
  // eslint-disable-next-line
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

// keyed by email row guid — one keyword popup per direct row
const emailKeywordPopupRefs = {}
const subjectKeywordPopupRef = ref(null)
const contentKeywordPopupRef = ref(null)
const emailContentRef = ref(null)

const contentRenderCount = ref(1)

let pendingModel = null
watch(
  () => props.modelValue,
  () => {
    pendingModel = null
  }
)

function updateModel(patch) {
  pendingModel = { ...(pendingModel || props.modelValue || {}), ...patch }
  emit('update:modelValue', pendingModel)
}

const getPopupContainer = () => {
  const panel = document.querySelector('.__panel')
  return panel || document.body
}

// technicianGroupsValueOriginType computed
const technicianGroupsValueOriginType = computed(() => {
  const valueData = props.modelValue || {}
  return inferReferenceOrigin(valueData.technicianGroups, valueData.technicianGroupsValueOriginType)
})

function setTechnicianGroupsValueOriginType(technicianGroupsValueOriginType) {
  updateModel({ technicianGroupsValueOriginType })
}

// email / cc-email rows: [{ guid, value, valueOriginType }]. Direct rows hold an
// array of emails; reference rows hold a $.Reference string. Legacy flat shapes
// (string array + separate reference key) are wrapped into rows on read.
function makeEmailRowsModel(key, referenceKey) {
  return computed({
    get() {
      const value = (props.modelValue || {})[key]
      if (Array.isArray(value) && value.length > 0 && value[0]?.guid) {
        return value
      }
      const rows = []
      if (Array.isArray(value) && value.length > 0) {
        rows.push({ guid: generateId(), value, valueOriginType: 'direct' })
      }
      const reference = (props.modelValue || {})[referenceKey]
      if (reference) {
        rows.push({ guid: generateId(), value: reference, valueOriginType: 'reference' })
      }
      return rows.length > 0 ? rows : [{ guid: generateId(), value: [], valueOriginType: 'direct' }]
    },
    set(rows) {
      updateModel({ [key]: rows || [] })
    },
  })
}

const emails = makeEmailRowsModel('emails', 'emailReference')
const ccEmails = makeEmailRowsModel('ccEmails', 'ccEmailReference')

function rowsHaveValue(rows) {
  return (rows || []).some((row) =>
    Array.isArray(row.value)
      ? row.value.length > 0
      : Boolean(typeof row.value === 'string' && row.value.trim())
  )
}

const hasEmails = computed(() => rowsHaveValue(emails.value))
const hasCcEmails = computed(() => rowsHaveValue(ccEmails.value))
const hasTechnicianGroups = computed(() => {
  const value = technicianGroups.value
  return Array.isArray(value)
    ? value.length > 0
    : Boolean(typeof value === 'string' && value.trim())
})

const emailsValidation = computed(() => {
  const required =
    (!props.takeTechnicianGroup && !props.useCcEmail) ||
    (!hasTechnicianGroups.value && !hasCcEmails.value)
  return { required, required_collection: required }
})

const technicianGroupsValidation = computed(() => {
  const required =
    (!props.takeEmails && !props.useCcEmail) || (!hasEmails.value && !hasCcEmails.value)
  return { required }
})

const ccEmailValidation = computed(() => {
  const required =
    (!props.takeEmails && !hasTechnicianGroups.value) ||
    (!hasEmails.value && !hasTechnicianGroups.value)
  return { required, required_collection: required }
})

const technicianGroups = computed({
  get() {
    return (props.modelValue || {}).technicianGroups
  },
  set(technicianGroups) {
    updateModel({ technicianGroups })
  },
})

const subject = computed({
  get() {
    return (props.modelValue || {}).subject
  },
  set(subject) {
    updateModel({ subject })
  },
})

const content = computed({
  get() {
    return (props.modelValue || {}).content
  },
  set(content) {
    updateModel({ content })
  },
})

const groupSetActionType = computed({
  get() {
    return (props.modelValue || {}).groupSetActionType
  },
  set(groupSetActionType) {
    updateModel({ groupSetActionType })
  },
})

const emailSetActionType = computed({
  get() {
    return (props.modelValue || {}).emailSetActionType || 'to'
  },
  set(emailSetActionType) {
    updateModel({ emailSetActionType })
  },
})

const ccEmailSetActionType = computed({
  get() {
    return (props.modelValue || {}).ccEmailSetActionType || 'to'
  },
  set(ccEmailSetActionType) {
    updateModel({ ccEmailSetActionType })
  },
})

const configurableKeywordForEmail = computed({
  get() {
    return (props.modelValue || {}).configurableKeywordForEmail
  },
  set(configurableKeywordForEmail) {
    updateModel({ configurableKeywordForEmail })
  },
})

// PlaceholderConfigureInput is hidden for these workflow modules — none of
// them have table-style placeholders worth configuring. Everything else
// (request, change, asset_movement, release, problem, etc.) gets the UI.
const showPlaceholderConfigure = computed(() => {
  const excluded = [constants.USER, constants.USER_LEAVE, constants.TASK, constants.ADMIN]
  return Boolean(props.moduleName) && excluded.indexOf(props.moduleName) === -1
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
  if ($event instanceof KeyboardEvent && $event.key === keyEvents.SPACE) {
    $event.preventDefault()
    $event.currentTarget?.click()
  }
}

function reRenderRichEditor() {
  contentRenderCount.value++
}

defineExpose({ reRenderRichEditor })

function insertKeywordForContent(keyword) {
  emailContentRef.value.addContentAtCurrentPosition(keyword.keyword)
}

function insertKeywordForEmail(keyword, item, update) {
  const current = Array.isArray(item.value) ? item.value : []
  if (current.indexOf(keyword.keyword) === -1) {
    update({ value: [...current, keyword.keyword] })
  }
  emailKeywordPopupRefs[item.guid]?.hide()
}

function closeEmailKeywordPopups(exceptGuid) {
  Object.keys(emailKeywordPopupRefs).forEach((guid) => {
    if (guid !== exceptGuid) {
      emailKeywordPopupRefs[guid]?.handleClose()
    }
  })
}

function insertKeywordForSubject(keyword) {
  // Access the underlying input element
  const inputEl = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (!inputEl) return
  const currentSelection = inputEl.selectionStart
  const before = inputEl.value.substring(0, currentSelection)
  const after = inputEl.value.substring(currentSelection)
  const lastChar = before.slice(-1)
  const insertText = `${lastChar && !/\s/.test(lastChar) ? ' ' : ''}${keyword.keyword}`
  subject.value = `${before}${insertText}${after}`
  nextTick(() => {
    inputEl.focus()
    inputEl.selectionStart = currentSelection + insertText.length
  })
}

function subjectKeywordSelectorHide() {
  const inputEl = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (inputEl) inputEl.focus()
}

function contentKeywordSelectorHide() {
  emailContentRef.value.focus()
}

function subjectKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    contentKeywordPopupRef.value?.handleClose()
    if (props.takeEmails) {
      closeEmailKeywordPopups()
    }
  }
}

function contentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopupRef.value?.handleClose()
    if (props.takeEmails) {
      closeEmailKeywordPopups()
    }
  }
}

function emailKeywordPopupIsOpen(isOpen, guid) {
  if (isOpen) {
    subjectKeywordPopupRef.value?.handleClose()
    contentKeywordPopupRef.value?.handleClose()
    closeEmailKeywordPopups(guid)
  }
}

function handleSelectedEmailNotification(item) {
  updateModel({
    content: item.content,
    subject: item.subject,
    configurableKeywordForEmail: item.configurableKeywordListEmail,
  })
  contentRenderCount.value++
}
</script>

<style lang="less" src="./email-action-input.less"></style>

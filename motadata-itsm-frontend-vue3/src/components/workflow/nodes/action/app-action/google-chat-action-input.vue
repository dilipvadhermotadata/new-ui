<template>
  <div class="flex flex-col email-action-input">
    <div v-if="useEmailNotificationTemplate && useEmailContent" class="flex justify-end mb-1">
      <EmailNotificationPicker
        :module-name="moduleName"
        :service-catalog-id="parentId"
        @selected="handleSelectedEmailNotification"
      >
        <template v-slot:trigger="{ toggle }">
          <MButton variant="transparent" :aria-label="t('insert_from_template')" @click="toggle">
            {{ t('insert_from_template') }}
          </MButton>
        </template>
      </EmailNotificationPicker>
    </div>
    <!-- Body: everything below "Insert from template" wraps in a 12px-padded card. -->
    <div class="flex flex-col p-3 !bg-[var(--dashboard-background)]">
      <FlotoFormItem
        v-if="useEmail"
        :label="tc('email_plural', 2)"
        :vid="`${guid}-notify-emails`"
        :rules="emailsValidation"
        class="relative"
        :model-value="notifyEmails"
      >
        <SelectorCombo
          v-model="notifyEmails"
          :value-origin-type="notifyEmailsValueOriginType"
          :hidden-types="['expression']"
          class="w-full"
          @update:value-origin-type="notifyEmailsValueOriginType = $event"
        >
          <template v-slot:direct>
            <FlotoTagsPicker v-model="notifyEmails" class="tag-input-container" type="email" />
          </template>
          <template v-slot:reference>
            <ReferenceFieldSelector
              v-model="notifyEmails"
              is-array
              skip-array-type-check
              value-type="string"
              :drawer-title="tc('select_email', 2)"
            />
          </template>
        </SelectorCombo>
      </FlotoFormItem>
      <FlotoFormItem
        v-if="useTechnicianGroup"
        id="technician-group-picker"
        :label="tc('technician_group')"
        :vid="`${guid}-groupIds`"
        :rules="technicianGroupValidation"
        :model-value="groupIds"
      >
        <div class="flex flex-1">
          <SelectorCombo
            v-model="groupIds"
            :value-origin-type="groupIdsValueOriginType"
            :hidden-types="['expression']"
            class="w-full"
            @update:value-origin-type="groupIdsValueOriginType = $event"
          >
            <template v-slot:direct>
              <FlotoTechnicianGroupPicker
                v-model="groupIds"
                class="group-picker"
                :style="{ flex: '1 1 70%' }"
                as-input
                multiple
              />
            </template>
            <template v-slot:reference>
              <ReferenceFieldSelector
                v-model="groupIds"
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
            ref="googleChatContentKeywordPopupRef"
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
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useModelFields } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import EmailNotificationPicker from '@components/data-picker/email-notification-picker.vue'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import { inferReferenceOrigin } from '../../../helpers/value-origin'
import SelectorCombo from '../../selector-combo.vue'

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
const googleChatContentKeywordPopupRef = ref(null)

const notifyEmailsValueOriginType = computed({
  get() {
    const valueData = props.modelValue || {}
    return inferReferenceOrigin(valueData.notifyEmails, valueData.notifyEmailsValueOriginType)
  },
  set(type) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      notifyEmailsValueOriginType: type,
    })
  },
})

const groupIdsValueOriginType = computed({
  get() {
    const valueData = props.modelValue || {}
    return inferReferenceOrigin(valueData.groupIds, valueData.groupIdsValueOriginType)
  },
  set(type) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      groupIdsValueOriginType: type,
    })
  },
})

// No `email` rule here: this binds the whole list, and the rule would test the
// array — coercing it to "a@b.com,c@d.com" and failing from the 2nd entry on.
// FlotoTagsPicker (type="email") already validates each address as it is entered.
const emailsValidation = computed(() => {
  const rules = { required: false }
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

const { notifyEmails, groupIds, googleChatContent } = useModelFields(props, emit, [
  'notifyEmails',
  'groupIds',
  'googleChatContent',
])

function insertKeywordForGoogleChatContent(keyword) {
  let input = document.getElementById('googlechatcontentinput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  googleChatContent.value = `${(input.value || '').substring(
    0,
    currentSelection
  )} ${keyword.keyword} ${(input.value || '').substring(currentSelection)}`
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function googleChatContentKeywordSelectorHide() {
  let input = document.getElementById('googlechatcontentinput')?.querySelector('textarea')
  if (!input) return
  input.focus()
}

function handleSelectedEmailNotification(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    googleChatContent: item.googleChatContent,
  })
  googleChatContentRenderCount.value++
}
</script>

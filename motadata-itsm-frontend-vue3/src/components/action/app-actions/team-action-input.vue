<template>
  <div class="flex flex-col">
    <EmailNotificationPicker
      v-if="useEmailNotificationTemplate && useEmailContent"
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
      id="teams-content-input"
      :key="teamContentRenderCount"
      :label="t('content')"
      :model-value="teamsContent"
      :vid="`${guid}-teams-content`"
      rules="required"
      :style="emailContentStyle"
      style="position: relative"
    >
      <KeywordSelector
        ref="contentKeywordPopup"
        :available-keywords="availableKeywords"
        :module-name="moduleName"
        :sub-module-name="subModuleName"
        :placement="keywordPlacement"
        @selected="insertKeywordForContent"
        @hide="contentKeywordSelectorHide"
      />
      <div class="inline-block w-full">
        <FlotoRichEditor
          ref="teamsEmailContent"
          v-model="teamsContent"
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
      <PlaceholderConfigureInput v-model="configurableKeywordForTeams" />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import EmailNotificationPicker from '@/components/data-picker/email-notification-picker.vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import PlaceholderConfigureInput from '@/components/placeholder-configure/placeholder-configure-input.vue'
import { generateId } from '@/utils/id'

defineOptions({ name: 'TeamActionInput' })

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
const teamContentRenderCount = ref(1)

const teamsEmailContent = ref(null)
const contentKeywordPopup = ref(null)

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

const teamsContent = computed({
  get() {
    return (props.modelValue || {}).teamsContent
  },
  set(teamsContent) {
    emit('update:modelValue', { ...(props.modelValue || {}), teamsContent })
  },
})

const configurableKeywordForTeams = computed({
  get() {
    return (props.modelValue || {}).configurableKeywordForTeams
  },
  set(configurableKeywordForTeams) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      configurableKeywordForTeams,
    })
  },
})

function insertKeywordForContent(keyword) {
  teamsEmailContent.value?.addContentAtCurrentPosition(keyword.keyword)
}

function contentKeywordSelectorHide() {
  teamsEmailContent.value?.focus()
}

function handleSelectedEmailNotification(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    teamsContent: item.teamsContent,
    configurableKeywordForTeams: item.configurableKeywordListTeams,
  })
  teamContentRenderCount.value++
}
</script>

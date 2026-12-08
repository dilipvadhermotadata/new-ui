<template>
  <div ref="rootRef" class="flex flex-col">
    <FlotoFormItem
      :id="`subject-${guid}`"
      v-model="subject"
      :placeholder="t('subject')"
      :label="t('subject')"
      :vid="`${guid}-subject`"
      rules="required"
      style="position: relative"
    >
      <template v-if="moduleName && allowedKeyword" #before-input>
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
    <MCollapse
      :default-active-key="[
        'email-content',
        'teams-content',
        'whatsapp-content',
        'google-chat-content',
      ]"
      class="flex-1"
      :accordion="false"
    >
      <MCollapsePanel key="email-content">
        <template #header>
          <h6 class="mb-0 text-primary flex">
            {{ tc('email') }}
            <small class="ml-auto mr-2">
              <span @click.stop="handleSwitchClick">
                <MSwitch
                  key="emailEnable"
                  :checked="emailEnable"
                  size="small"
                  @change="(val) => (emailEnable = val)"
                />
              </span>
            </small>
          </h6>
        </template>
        <FlotoFormItem
          id="content-input"
          :key="emailContentRenderCount"
          v-model="content"
          :label="t('content')"
          :vid="`${guid}-content`"
          rules="required"
          :style="emailContentStyle"
          style="position: relative"
        >
          <KeywordSelector
            v-if="moduleName && allowedKeyword"
            ref="teamsContentKeywordPopup"
            :available-keywords="availableKeywords"
            :additional-url-params="{
              definedPropertyType: 'email_template_type',
            }"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :placement="keywordPlacement"
            @selected="insertKeywordForContent"
            @hide="contentKeywordSelectorHide"
            @is-open="teamsContentKeywordPopupIsOpen"
          />
          <div class="inline-block w-full">
            <FlotoRichEditor
              ref="emailContent"
              v-model="content"
              use-public-api
              :min-rows="5"
              :affix-toolbar="false"
              :placeholder="t('content')"
              :disallowed-extensions="['video']"
            />
          </div>
        </FlotoFormItem>
        <FlotoFormItem
          v-if="showPlaceholderConfigure"
          id="placeholder-configure-email"
          :label="t('placeholder_configuration')"
        >
          <PlaceholderConfigureInput
            v-model="configurableKeywordListEmail"
            :keyword-options="placeholderDropdownOptions"
            is-keyword-options-available
          />
        </FlotoFormItem>
      </MCollapsePanel>
      <MCollapsePanel v-if="hasChatModule" key="teams-content">
        <template #header>
          <h6 class="mb-0 text-primary flex">
            {{ tc('teams') }}
            <small class="ml-auto mr-2">
              <span @click.stop="handleSwitchClick">
                <MSwitch
                  key="teamsEnable"
                  :checked="teamsEnable"
                  size="small"
                  @change="(val) => (teamsEnable = val)"
                />
              </span>
            </small>
          </h6>
        </template>
        <FlotoFormItem
          id="teams-content-input"
          :key="teamContentRenderCount"
          v-model="teamsContent"
          :label="t('content')"
          :vid="`${guid}-teams-content`"
          rules="required"
          :style="emailContentStyle"
          style="position: relative"
        >
          <KeywordSelector
            v-if="moduleName && allowedKeyword"
            ref="contentKeywordPopup"
            :available-keywords="teamsSupportedData"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :placement="keywordPlacement"
            @selected="insertKeywordForTeamsContent"
            @hide="teamsContentKeywordSelectorHide"
            @is-open="contentKeywordPopupIsOpen"
          />
          <div class="inline-block w-full">
            <FlotoRichEditor
              ref="teamsContentRef"
              v-model="teamsContent"
              use-public-api
              :min-rows="5"
              :affix-toolbar="false"
              :placeholder="t('content')"
              :disallowed-extensions="['video']"
            />
          </div>
        </FlotoFormItem>
        <FlotoFormItem
          v-if="showPlaceholderConfigure"
          id="placeholder-configure-teams"
          :label="t('placeholder_configuration')"
        >
          <PlaceholderConfigureInput
            v-model="configurableKeywordListTeams"
            :keyword-options="placeholderDropdownOptions"
            is-keyword-options-available
          />
        </FlotoFormItem>
      </MCollapsePanel>
      <MCollapsePanel v-if="hasChatModule" key="whatsapp-content">
        <template #header>
          <h6 class="mb-0 text-primary flex">
            {{ tc('whatsapp') }}
            <small class="ml-auto mr-2">
              <span @click.stop="handleSwitchClick">
                <MSwitch
                  key="whatsAppEnable"
                  :checked="whatsAppEnable"
                  size="small"
                  @change="(val) => (whatsAppEnable = val)"
                />
              </span>
            </small>
          </h6>
        </template>
        <FlotoFormItem
          v-model="whatsAppTemplateName"
          id="whatsapp-template-name"
          :label="t('template_name')"
        />
        <FlotoFormItem
          id="whatsappcontentinput"
          :key="whatsAppContentRenderCount"
          v-model="whatsAppContent"
          :label="t('content')"
          :vid="`${guid}-whats-app-content`"
          :rows="8"
          rules="required"
          :placeholder="t('whats_app_content')"
          :style="emailContentStyle"
          type="textarea"
        >
          <template v-if="moduleName && allowedKeyword" #before-input>
            <KeywordSelector
              ref="whatsAppContentKeywordPopup"
              :available-keywords="whatsAppSupportedData"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              :placement="keywordPlacement"
              @selected="insertKeywordForWhatsAppContent"
              @hide="whatsAppContentKeywordSelectorHide"
              @is-open="whatsAppContentKeywordPopupIsOpen"
            />
          </template>
        </FlotoFormItem>
      </MCollapsePanel>
      <MCollapsePanel v-if="hasChatModule" key="google-chat-content">
        <template #header>
          <h6 class="mb-0 text-primary flex">
            {{ tc('google_chat') }}
            <small class="ml-auto mr-2">
              <span @click.stop="handleSwitchClick">
                <MSwitch
                  key="googleChatEnable"
                  :checked="googleChatEnable"
                  size="small"
                  @change="(val) => (googleChatEnable = val)"
                />
              </span>
            </small>
          </h6>
        </template>
        <FlotoFormItem
          id="googlechatcontentinput"
          :key="googleChatContentRenderCount"
          v-model="googleChatContent"
          :label="t('content')"
          :vid="`${guid}-google-chat-content`"
          :rows="8"
          rules="required"
          :placeholder="t('google_chat_content')"
          :style="emailContentStyle"
          type="textarea"
        >
          <template v-if="moduleName && allowedKeyword" #before-input>
            <KeywordSelector
              ref="googleChatContentKeywordPopup"
              :available-keywords="googleChatSupportedData"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              :placement="keywordPlacement"
              @selected="insertKeywordForGoogleChatContent"
              @hide="googleChatContentKeywordSelectorHide"
              @is-open="googleChatContentKeywordPopupIsOpen"
            />
          </template>
        </FlotoFormItem>
        <FlotoFormItem
          v-if="showGoogleChatEmailIdInput"
          id="google-chat-email-id"
          :label="t('email_id')"
        >
          <MInput v-model="googleChatEmailId" :placeholder="t('email_id')" />
        </FlotoFormItem>
      </MCollapsePanel>
    </MCollapse>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { getKeywordsApi } from '@/state/keyword/api'
import { getConfigurableKeywordsApi } from '@/components/placeholder-configure/placeholder-configure-api'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import PlaceholderConfigureInput from '@/components/placeholder-configure/placeholder-configure-input.vue'
import { generateId } from '@/utils/id'

defineOptions({ name: 'EmailNotificationActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  // eslint-disable-next-line
  allowedKeyword: { type: Boolean, default: true },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomRight' },
  emailContentStyle: { type: Object, default: undefined },
  availableKeywords: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'click'])

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()

const guid = generateId()
const rootRef = ref(null)

const emailContentRenderCount = ref(1)
const teamContentRenderCount = ref(1)
const whatsAppContentRenderCount = ref(1)
const googleChatContentRenderCount = ref(1)
const teamsSupportedData = ref({})
const whatsAppSupportedData = ref({})
const googleChatSupportedData = ref({})
const placeholderOptions = ref([])

// Template refs
const subjectKeywordPopup = ref(null)
const contentKeywordPopup = ref(null)
const teamsContentKeywordPopup = ref(null)
const whatsAppContentKeywordPopup = ref(null)
const googleChatContentKeywordPopup = ref(null)
const emailContent = ref(null)
const teamsContentRef = ref(null)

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

const teamsContent = computed({
  get() {
    return (props.modelValue || {}).teamsContent
  },
  set(teamsContent) {
    emit('update:modelValue', { ...(props.modelValue || {}), teamsContent })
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

const whatsAppTemplateName = computed({
  get() {
    return (props.modelValue || {}).whatsAppTemplateName
  },
  set(whatsAppTemplateName) {
    emit('update:modelValue', { ...(props.modelValue || {}), whatsAppTemplateName })
  },
})

const emailEnable = computed({
  get() {
    return (props.modelValue || {}).emailEnable
  },
  set(emailEnable) {
    emit('update:modelValue', { ...(props.modelValue || {}), emailEnable })
  },
})

const teamsEnable = computed({
  get() {
    return (props.modelValue || {}).teamsEnable
  },
  set(teamsEnable) {
    emit('update:modelValue', { ...(props.modelValue || {}), teamsEnable })
  },
})

const whatsAppEnable = computed({
  get() {
    return (props.modelValue || {}).whatsAppEnable
  },
  set(whatsAppEnable) {
    emit('update:modelValue', { ...(props.modelValue || {}), whatsAppEnable })
  },
})

const configurableKeywordListEmail = computed({
  get() {
    return (props.modelValue || {}).configurableKeywordListEmail
  },
  set(configurableKeywordListEmail) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      configurableKeywordListEmail,
    })
  },
})

const configurableKeywordListTeams = computed({
  get() {
    return (props.modelValue || {}).configurableKeywordListTeams
  },
  set(configurableKeywordListTeams) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      configurableKeywordListTeams,
    })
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

const googleChatEnable = computed({
  get() {
    return (props.modelValue || {}).googleChatEnable
  },
  set(googleChatEnable) {
    emit('update:modelValue', { ...(props.modelValue || {}), googleChatEnable })
  },
})

const googleChatEmailId = computed({
  get() {
    return (props.modelValue || {}).googleChatEmailId
  },
  set(googleChatEmailId) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      googleChatEmailId,
    })
  },
})

const hasChatModule = computed(() => {
  return (
    availableModules.value.indexOf(Constants.REQUEST) >= 0 &&
    availableModules.value.indexOf(Constants.CHAT) >= 0 &&
    availableModules.value.indexOf(Constants.CHATBOT) >= 0
  )
})

const showGoogleChatEmailIdInput = computed(() => {
  return googleChatEnable.value && props.moduleName === 'workflow_notification'
})

// Use {key, text} so PlaceholderConfigureInput's per-item filter (which
// matches on opt.key) can hide keywords already chosen by other items.
const placeholderDropdownOptions = computed(() => {
  return placeholderOptions.value.map((option) => ({
    key: option.keyword,
    text: option.displayName,
  }))
})

// PlaceholderConfigureInput is shown ONLY for these modules — they support
// table-style placeholders. Every other module hides the configuration UI.
const showPlaceholderConfigure = computed(() => {
  const included = [
    Constants.REQUEST,
    Constants.SERVICE_CATALOG,
    Constants.PROBLEM,
    Constants.CHANGE,
    Constants.RELEASE,
    Constants.ASSET_HARDWARE,
    Constants.ASSET_SOFTWARE,
    Constants.ASSET_NON_IT,
    Constants.ASSET_MOVEMENT,
    Constants.CMDB,
    Constants.CONTRACT,
    Constants.PURCHASE,
    Constants.KNOWLEDGE,
    Constants.ASSET_FIELD_TRANSITION_HISTORY,
    Constants.CI_FIELD_TRANSITION_HISTORY,
  ]
  return Boolean(props.moduleName) && included.indexOf(props.moduleName) !== -1
})

const configurableKeywordListGoogleChat = computed({
  get() {
    return (props.modelValue || {}).configurableKeywordListGoogleChat
  },
  set(configurableKeywordListGoogleChat) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      configurableKeywordListGoogleChat,
    })
  },
})

// created() equivalent
getKeywords()

function reRenderRichEditor() {
  emailContentRenderCount.value++
  teamContentRenderCount.value++
  whatsAppContentRenderCount.value++
  googleChatContentRenderCount.value++
}

function insertKeywordForContent(keyword) {
  emailContent.value.addContentAtCurrentPosition(keyword.keyword)
}

function insertKeywordForTeamsContent(keyword) {
  teamsContentRef.value.addContentAtCurrentPosition(keyword.keyword)
}

function insertKeywordForWhatsAppContent(keyword) {
  let input = document.getElementById('whatsappcontentinput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  const whatsAppContentVal = `${(input.value || '').substring(
    0,
    currentSelection
  )} ${keyword.keyword} ${(input.value || '').substring(currentSelection)}`
  whatsAppContent.value = whatsAppContentVal

  nextTick(() => {
    input.focus({ preventScroll: true })
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function insertKeywordForSubject(keyword) {
  let input = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (!input) return
  const currentSelection = input.selectionStart
  subject.value = `${input.value.substring(0, currentSelection)} ${
    keyword.keyword
  } ${input.value.substring(currentSelection)}`
  nextTick(() => {
    input.focus({ preventScroll: true })
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function subjectKeywordSelectorHide() {
  let input = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (!input) return
  input.focus({ preventScroll: true })
}

function contentKeywordSelectorHide() {
  emailContent.value.focus({ preventScroll: true })
}

function teamsContentKeywordSelectorHide() {
  teamsContentRef.value.focus({ preventScroll: true })
}

function whatsAppContentKeywordSelectorHide() {
  let input = document.getElementById('whatsappcontentinput')?.querySelector('textarea')
  if (!input) return
  input.focus({ preventScroll: true })
}

function subjectKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    contentKeywordPopup.value?.handleClose()
    teamsContentKeywordPopup.value?.handleClose()
    whatsAppContentKeywordPopup.value?.handleClose()
    googleChatContentKeywordPopup.value?.handleClose()
  }
}

function contentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopup.value?.handleClose()
    teamsContentKeywordPopup.value?.handleClose()
    whatsAppContentKeywordPopup.value?.handleClose()
    googleChatContentKeywordPopup.value?.handleClose()
  }
}

function teamsContentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopup.value?.handleClose()
    contentKeywordPopup.value?.handleClose()
    whatsAppContentKeywordPopup.value?.handleClose()
    googleChatContentKeywordPopup.value?.handleClose()
  }
}

function whatsAppContentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopup.value?.handleClose()
    contentKeywordPopup.value?.handleClose()
    teamsContentKeywordPopup.value?.handleClose()
    googleChatContentKeywordPopup.value?.handleClose()
  }
}

function getKeywords() {
  getKeywordsApi(props.moduleName, undefined, {
    definedPropertyType: 'teams',
  }).then((data) => {
    teamsSupportedData.value = data
    whatsAppSupportedData.value = data
    googleChatSupportedData.value = data
  })
  if (showPlaceholderConfigure.value) {
    getConfigurableKeywordsApi(props.moduleName, {
      definedPropertyType: 'email_template_type',
    }).then((data) => {
      placeholderOptions.value = data
    })
  }
}

function handleSwitchClick() {
  emit('click')
}

function insertKeywordForGoogleChatContent(keyword) {
  let input = document.getElementById('googlechatcontentinput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  const googleChatContentVal = `${(input.value || '').substring(
    0,
    currentSelection
  )} ${keyword.keyword} ${(input.value || '').substring(currentSelection)}`
  googleChatContent.value = googleChatContentVal
  nextTick(() => {
    input.focus({ preventScroll: true })
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function googleChatContentKeywordSelectorHide() {
  let input = document.getElementById('googlechatcontentinput')?.querySelector('textarea')
  if (!input) return
  input.focus({ preventScroll: true })
}

function googleChatContentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopup.value?.handleClose()
    contentKeywordPopup.value?.handleClose()
    teamsContentKeywordPopup.value?.handleClose()
    whatsAppContentKeywordPopup.value?.handleClose()
  }
}

defineExpose({ reRenderRichEditor })
</script>

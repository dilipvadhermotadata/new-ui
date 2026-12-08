<template>
  <div ref="rootRef">
    <MDivider v-if="useOnPortal.includes(moduleName)" />
    <MRow>
      <MCol v-if="!isActionInput" :size="6">
        <FlotoFormItem
          id="type-radio"
          :model-value="modelValue.apiFieldType"
          :label="tc('type')"
          rules="required"
          :vid="`${guid}-apiFieldType`"
        >
          <MRadioGroup
            v-model="modelValue.apiFieldType"
            as-button
            :disabled="disabled"
            :options="apiFieldTypeOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <template v-if="modelValue.apiFieldType === 'simple' || isActionInput">
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="request-type-radio"
            :label="tc('request_type')"
            :model-value="modelValue.requestType"
            rules="required"
            :vid="`${guid}-requestType`"
          >
            <MRadioGroup
              v-model="modelValue.requestType"
              as-button
              :disabled="disabled"
              :options="requestTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12" class="!flex items-center">
          <FlotoFormItem
            id="urlinput"
            v-model="url"
            class="flex-1"
            :placeholder="tc('url')"
            :label="tc('url')"
            :vid="`${guid}-url`"
            rules="required"
            style="position: relative"
          >
            <template v-if="moduleName && allowedKeyword" v-slot:before-input>
              <KeywordSelector
                ref="subjectKeywordPopup"
                :module-name="moduleName"
                :sub-module-name="subModuleName"
                placement="bottomRight"
                :available-keywords="supportedData.keywords"
                @selected="insertKeywordForURL"
                @hide="subjectKeywordSelectorHide"
              />
            </template>
          </FlotoFormItem>
          <MButton
            id="test-connection-btn"
            class="mx-1 mt-2"
            :disabled="!url"
            variant="default"
            @click="handleTestConnection"
          >
            {{ tc('test_connection') }}
          </MButton>
        </MCol>
      </MRow>
      <MRow v-if="['post', 'put', 'patch'].includes(modelValue.requestType)">
        <MCol :size="12">
          <FlotoFormItem
            id="requestjsoninput"
            v-model="requestJson"
            rules="required|description"
            :label="t('request_json')"
            :vid="`${guid}-requestJson`"
            :rows="8"
            :placeholder="t('request_json')"
            type="textarea"
            style="position: relative"
          >
            <template v-if="moduleName && allowedKeyword" v-slot:before-input>
              <KeywordSelector
                ref="requestJsonKeywordPopup"
                :module-name="moduleName"
                :sub-module-name="subModuleName"
                placement="bottomRight"
                :available-keywords="supportedData.keywords"
                @selected="insertKeywordForRequestJson"
                @hide="requestJsonKeywordSelectorHide"
              >
                <a
                  ref="anchorLinkRef"
                  tabindex="0"
                  role="button"
                  :aria-label="t('insert_placeholder')"
                  class="keyword-trigger"
                  @keydown="handleKeyDown"
                >
                  <small> {{ t('insert_placeholder') }} </small>
                </a>
              </KeywordSelector>
            </template>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <ApiHeaders v-model="modelValue.headers" :module-name="moduleName" />
      <MRow>
        <MCol>
          <FlotoFormItem
            id="request-type-radio"
            :label="t('credential_type')"
            rules="required"
            :model-value="modelValue.apiActionCredentialType"
            :vid="`${guid}-apiActionCredentialType`"
          >
            <MRadioGroup
              v-model="modelValue.apiActionCredentialType"
              as-button
              :disabled="disabled"
              :options="apiActionCredentialTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="modelValue.apiActionCredentialType === 'basic_auth'">
        <MCol :size="6">
          <FlotoFormItem
            id="username-input"
            v-model="modelValue.userName"
            rules="required"
            :label="tc('username')"
            :vid="`${guid}-userName`"
            :placeholder="tc('username')"
          />
        </MCol>
        <MCol :size="6">
          <PasswordInput
            id="password-input"
            v-model="modelValue.password"
            :label="tc('password')"
            :vid="`${guid}-password`"
            rules="required"
            :wrapper-col="{ xs: 5 }"
            :placeholder="tc('password')"
          />
        </MCol>
      </MRow>
      <MRow v-if="modelValue.apiActionCredentialType === 'by_credential'">
        <MCol :size="6">
          <FlotoFormItem
            id="credential-input"
            rules="required|nonzero"
            :model-value="modelValue.credentialId"
            :label="tc('credential')"
            :vid="`${guid}-credential`"
          >
            <ApiCredentialsPicker v-model="modelValue.credentialId" as-input searchable />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <ApiOutputMapping
        v-if="![Constants.TASK, Constants.ADMIN].includes(moduleName)"
        v-model="modelValue.outputMapping"
        :module-name="moduleName"
        :output-mapping-key-options="supportedData.options"
      />
    </template>
    <template v-if="modelValue.apiFieldType === 'plugin'">
      <PluginActionInput
        v-model="pluginValue"
        :action-options="[]"
        :output-mapping-key-options="supportedData.options"
        :module-name="moduleName"
        :available-keywords="supportedData.keywords"
      />
    </template>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
          <ProxyServerPicker
            v-model="modelValue.proxyConfigId"
            as-input
            searchable
            :placeholder="t('proxy_server')"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import Constants from '@constants'
import { generateId } from '@utils/id'
import PasswordInput from '@components/password-input.vue'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import PluginActionInput from '@components/action/plugin-action-input.vue'
import { apiFieldTestConnectionApi } from '@modules/form/form-api'
import ApiCredentialsPicker from '@components/data-picker/api-credential-picker.vue'
import { getApiFieldKeywordsApi, getWebhookKeywordsApi } from '@state/keyword'
import ApiOutputMapping from './api-output-mapping.vue'
import ApiHeaders from './api-headers.vue'
import { useOnPortalEnabledModules } from '@data/form'
import { keyEvents } from '@utils/keyevents'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'

defineOptions({
  name: 'APIFieldDetails',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
  actionOptions: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: { type: Boolean, default: false },
  isActionInput: { type: Boolean, default: false },
  allowedKeyword: { type: Boolean, required: false },
  parentId: { type: Number, default: undefined },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t, tc } = useI18n()
const { successNotification, errorNotification } = useNotifications()
// Template refs
const rootRef = ref(null)
const subjectKeywordPopup = ref(null)
const requestJsonKeywordPopup = ref(null)
const anchorLinkRef = ref(null)

// Reactive data
const guid = ref(generateId())
const supportedData = ref({})
const useOnPortal = ref(useOnPortalEnabledModules)
const testConnectionProcessing = ref(false)

const apiFieldTypeOptions = ref([
  {
    text: tc('simple'),
    key: 'simple',
    value: 'simple',
  },
  {
    text: tc('plugin'),
    key: 'plugin',
    value: 'plugin',
  },
])

const requestTypeOptions = ref([
  {
    text: tc('upper_case_key.get'),
    key: 'get',
    value: 'get',
  },
  {
    text: tc('upper_case_key.post'),
    key: 'post',
    value: 'post',
  },
  {
    text: tc('upper_case_key.patch'),
    key: 'patch',
    value: 'patch',
  },
  {
    text: tc('upper_case_key.put'),
    key: 'put',
    value: 'put',
  },
  {
    text: tc('upper_case_key.delete'),
    key: 'delete',
    value: 'delete',
  },
])

const apiActionCredentialTypeOptions = ref([
  {
    text: tc('no_auth'),
    key: 'no_auth',
    value: 'no_auth',
  },
  {
    text: tc('basic_auth'),
    key: 'basic_auth',
    value: 'basic_auth',
  },
  {
    text: tc('by_credential'),
    key: 'by_credential',
    value: 'by_credential',
  },
])

// Computed properties
const url = computed({
  get() {
    return (props.modelValue || {}).url
  },
  set(url) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      url,
    })
  },
})

const requestJson = computed({
  get() {
    return (props.modelValue || {}).requestJson
  },
  set(requestJson) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      requestJson,
    })
  },
})

const pluginValue = computed({
  get() {
    return props.modelValue || {}
  },
  set(value) {
    emit('update:modelValue', { ...value })
  },
})

// Methods
const handleKeyDown = ($event) => {
  const buttonRef = anchorLinkRef.value
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef) {
        buttonRef.click()
      }
    }
  }
}

const getSupportedData = () => {
  let moduleName = props.moduleName
  const additionaUrlParms = {}
  if (props.moduleName === Constants.SERVICE_CATALOG) {
    additionaUrlParms.serviceCatalogId = props.parentId
    moduleName = Constants.SERVICE_CATALOG
  }
  if (props.moduleName === Constants.ASSET) {
    moduleName = props.subModuleName
  }
  if (props.isActionInput) {
    return getWebhookKeywordsApi(moduleName, additionaUrlParms).then((data) => {
      supportedData.value = {
        ...data,
        options: (props.actionOptions || [])
          .filter((o) => o.type === 'setValue' && o.isCustomField)
          .map((i) => ({
            text: i.label,
            key: i.value,
          })),
      }
    })
  }
  return getApiFieldKeywordsApi(moduleName, additionaUrlParms).then((data) => {
    supportedData.value = data
  })
}

const handleTestConnection = () => {
  const duration = 5
  testConnectionProcessing.value = true
  return apiFieldTestConnectionApi(url.value)
    .then((data) => {
      testConnectionProcessing.value = false
      if (data) {
        return successNotification({
          duration,
          message: t('connection_success'),
          description: t('connection_succeeded'),
        })
      }
      return errorNotification({
        duration,
        message: t('connection_failure'),
        description: t('connection_failed'),
      })
    })
    .catch(() => {
      testConnectionProcessing.value = false
      errorNotification({
        duration,
        message: t('connection_failure'),
        description: t('connection_failed'),
      })
    })
}

const insertKeywordForURL = (keyword) => {
  let input = document.getElementById('urlinput')?.querySelector('input')
  if (!input) return
  const currentSelection = input.selectionStart
  const urlValue = `${(input.value || '').substring(0, currentSelection)} ${
    keyword.keyword
  } ${(input.value || '').substring(currentSelection)}`
  url.value = urlValue

  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

const subjectKeywordSelectorHide = () => {
  let input = document.getElementById('urlinput')?.querySelector('input')
  input?.focus()
}

const insertKeywordForRequestJson = (keyword) => {
  let input = document.getElementById('requestjsoninput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  const requestJsonValue = `${(input.value || '').substring(0, currentSelection)} ${
    keyword.keyword
  } ${(input.value || '').substring(currentSelection)}`
  requestJson.value = requestJsonValue

  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

const requestJsonKeywordSelectorHide = () => {
  let input = document.getElementById('requestjsoninput')?.querySelector('textarea')
  input?.focus()
}

// Lifecycle - Vue 2 used created(), so call at top level
getSupportedData()
</script>

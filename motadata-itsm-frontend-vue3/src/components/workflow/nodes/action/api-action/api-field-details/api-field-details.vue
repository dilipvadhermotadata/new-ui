<template>
  <div class="api-field-details">
    <MRow>
      <MCol v-if="!isActionInput" :size="6">
        <FlotoFormItem
          id="type-radio"
          :label="tc('type')"
          rules="required"
          :vid="`${guid}-apiFieldType`"
          :model-value="apiFieldType"
        >
          <MRadioGroup
            v-model="apiFieldType"
            as-button
            :disabled="disabled"
            :options="apiFieldTypeOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <template v-if="apiFieldType === 'simple' || isActionInput">
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="request-type-radio"
            :label="tc('request_type')"
            rules="required"
            class="!-mt-1"
            :vid="`${guid}-requestType`"
            :model-value="requestType"
          >
            <MRadioGroup
              v-model="requestType"
              as-button
              :disabled="disabled"
              :options="requestTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12" class="!flex items-start">
          <FlotoFormItem
            class="flex-1 min-w-0 relative"
            :label="tc('url')"
            :validation-label="tc('url')"
            :vid="`${guid}-url`"
            :model-value="url"
            rules="required"
          >
            <!-- Outside the combo: its overflow-hidden would clip the absolutely placed trigger. -->
            <KeywordSelector
              v-if="moduleName && allowedKeyword && urlOrigin === 'direct'"
              ref="subjectKeywordPopupRef"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              placement="bottomRight"
              :available-keywords="supportedData.keywords"
              @selected="insertKeywordForURL"
              @hide="subjectKeywordSelectorHide"
            />
            <SelectorCombo
              v-model="url"
              :value-origin-type="urlOrigin"
              :hidden-types="['reference']"
              class="w-full"
              @update:valueOriginType="(v) => (urlOrigin = v)"
            >
              <template v-slot:direct>
                <div id="urlinput" class="w-full">
                  <MInput v-model="url" :disabled="disabled" :placeholder="tc('url')" />
                </div>
              </template>
              <template v-slot:expression>
                <ExpressionBuilder v-model="url" />
              </template>
            </SelectorCombo>
          </FlotoFormItem>
          <MButton
            id="test-connection-btn"
            class="ml-2 mt-6.5"
            :disabled="!url || urlOrigin === 'expression'"
            variant="default"
            @click="handleTestConnection"
          >
            {{ tc('test_connection') }}
          </MButton>
        </MCol>
      </MRow>
      <MRow v-if="['post', 'put', 'patch'].includes(requestType)">
        <MCol :size="12">
          <FlotoFormItem
            id="requestjsoninput"
            rules="required|description"
            :label="t('request_upper_case_keyjson')"
            :validation-label="t('request_upper_case_keyjson')"
            :vid="`${guid}-requestJson`"
            :model-value="requestJson"
            class="relative"
          >
            <KeywordSelector
              v-if="moduleName && allowedKeyword && requestJsonOrigin === 'direct'"
              ref="requestJsonKeywordPopupRef"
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
            <SelectorCombo
              v-model="requestJson"
              :value-origin-type="requestJsonOrigin"
              :hidden-types="['reference']"
              class="w-full request-json-selector"
              @update:valueOriginType="(v) => (requestJsonOrigin = v)"
            >
              <template v-slot:direct>
                <MInput
                  v-model="requestJson"
                  type="textarea"
                  :rows="8"
                  :disabled="disabled"
                  :placeholder="t('request_upper_case_keyjson')"
                  class="request-json-input"
                />
              </template>
              <template v-slot:expression>
                <ExpressionBuilder v-model="requestJson" multiline />
              </template>
            </SelectorCombo>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <ApiHeaders v-model="headers" :module-name="moduleName" />
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="request-type-radio"
            :label="t('credential_type')"
            rules="required"
            :vid="`${guid}-apiActionCredentialType`"
            :model-value="apiActionCredentialType"
          >
            <MRadioGroup
              v-model="apiActionCredentialType"
              as-button
              class="wf-segment"
              :disabled="disabled"
              :options="apiActionCredentialTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="apiActionCredentialType === 'basic_auth'">
        <MCol :size="6">
          <FlotoFormItem
            id="username-input"
            v-model="userName"
            rules="required"
            :label="tc('username')"
            :vid="`${guid}-userName`"
            :placeholder="tc('username')"
          />
        </MCol>
        <MCol :size="6">
          <PasswordInput
            id="password-input"
            v-model="password"
            :label="tc('password')"
            :vid="`${guid}-password`"
            rules="required|short_text"
            :wrapper-col="{ xs: 5 }"
            :placeholder="tc('password')"
          />
        </MCol>
      </MRow>
      <MRow v-if="apiActionCredentialType === 'by_credential'">
        <MCol :size="12">
          <FlotoFormItem
            id="credential-input"
            rules="required|nonzero"
            :label="tc('credential')"
            :vid="`${guid}-credential`"
            :model-value="credentialId"
          >
            <ApiCredentialsPicker v-model="credentialId" as-input searchable />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </template>
    <template v-if="apiFieldType === 'plugin'">
      <PluginActionInput
        v-model="pluginValue"
        :action-options="[]"
        :output-mapping-key-options="supportedData.options"
        :module-name="moduleName"
        :available-keywords="supportedData.keywords"
      />
    </template>
    <MRow>
      <MCol :size="12">
        <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
          <ProxyServerPicker
            v-model="proxyConfigId"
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
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useNotifications } from '@/composables/useNotifications'
import { generateId } from '@utils/id'
import { keyEvents } from '@utils/keyevents'
import { useOnPortalEnabledModules } from '@data/form'
import { apiFieldTestConnectionApi } from '@modules/form/form-api'
import { getApiFieldKeywordsApi, getWebhookKeywordsApi } from '@state/keyword/api'
import PasswordInput from '@components/password-input.vue'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import PluginActionInput from '@components/action/plugin-action-input.vue'
import ApiCredentialsPicker from '@components/data-picker/api-credential-picker.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import SelectorCombo from '@components/workflow/nodes/selector-combo.vue'
import ExpressionBuilder from '@components/workflow/nodes/expression-builder/expressionBuilder.vue'
import { originOfValue } from '@components/workflow/nodes/helpers/origin-of-value'
import ApiHeaders from './api-headers.vue'

defineOptions({ name: 'APIFieldDetails' })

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
  allowedKeyword: { type: Boolean, default: undefined },
  parentId: { type: Number, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const { successNotification, errorNotification } = useNotifications()

const guid = generateId()
const useOnPortal = useOnPortalEnabledModules

// Reference is hidden for URL/payload, so a direct value that happens to contain `$.` stays direct.
const startOrigin = (val) => (originOfValue(val) === 'expression' ? 'expression' : 'direct')
const urlOrigin = ref(startOrigin(props.modelValue?.url))
const requestJsonOrigin = ref(startOrigin(props.modelValue?.requestJson))

const subjectKeywordPopupRef = ref(null)
const requestJsonKeywordPopupRef = ref(null)
const anchorLinkRef = ref(null)

const apiFieldTypeOptions = [
  { text: tc('simple'), key: 'simple', value: 'simple' },
  { text: tc('plugin'), key: 'plugin', value: 'plugin' },
]

const requestTypeOptions = [
  { text: tc('upper_case_key.get'), key: 'get', value: 'get' },
  { text: tc('upper_case_key.post'), key: 'post', value: 'post' },
  { text: tc('upper_case_key.patch'), key: 'patch', value: 'patch' },
  { text: tc('upper_case_key.put'), key: 'put', value: 'put' },
  { text: tc('upper_case_key.delete'), key: 'delete', value: 'delete' },
]

const apiActionCredentialTypeOptions = [
  { text: tc('no_auth'), key: 'no_auth', value: 'no_auth' },
  { text: tc('basic_auth'), key: 'basic_auth', value: 'basic_auth' },
  { text: tc('by_credential'), key: 'by_credential', value: 'by_credential' },
]

const supportedData = ref({})

const formData = ref({
  apiFieldType: 'simple',
  requestType: 'get',
  url: '',
  requestJson: '',
  headers: [],
  apiActionCredentialType: 'no_auth',
  userName: '',
  password: '',
  credentialId: null,
  proxyConfigId: null,
  outputMapping: undefined,
  ...(props.modelValue || {}),
})

const url = computed({
  get() {
    return formData.value.url
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, url: val })
  },
})

const requestJson = computed({
  get() {
    return formData.value.requestJson
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, requestJson: val })
  },
})

const pluginValue = computed({
  get() {
    return formData.value
  },
  set(value) {
    emit('update:modelValue', { ...formData.value, ...value })
  },
})

const headers = computed({
  get() {
    return formData.value.headers
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, headers: val })
  },
})

const apiFieldType = computed({
  get() {
    return formData.value.apiFieldType
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, apiFieldType: val })
  },
})

const requestType = computed({
  get() {
    return formData.value.requestType
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, requestType: val })
  },
})

const apiActionCredentialType = computed({
  get() {
    return formData.value.apiActionCredentialType
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, apiActionCredentialType: val })
  },
})

const userName = computed({
  get() {
    return formData.value.userName
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, userName: val })
  },
})

const password = computed({
  get() {
    return formData.value.password
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, password: val })
  },
})

const credentialId = computed({
  get() {
    return formData.value.credentialId
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, credentialId: val })
  },
})

const proxyConfigId = computed({
  get() {
    return formData.value.proxyConfigId
  },
  set(val) {
    emit('update:modelValue', { ...formData.value, proxyConfigId: val })
  },
})

watch(
  () => props.modelValue,
  (newValue) => {
    formData.value = {
      apiFieldType: 'simple',
      requestType: 'get',
      url: '',
      requestJson: '',
      headers: [],
      apiActionCredentialType: 'no_auth',
      userName: '',
      password: '',
      credentialId: null,
      proxyConfigId: null,
      outputMapping: undefined,
      ...(newValue || {}),
    }
  },
  { deep: true }
)

function handleKeyDown($event) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (anchorLinkRef.value) {
        anchorLinkRef.value.click()
      }
    }
  }
}

function getSupportedData() {
  let moduleName = props.moduleName
  const additionaUrlParms = {}
  if (props.moduleName === constants.SERVICE_CATALOG) {
    additionaUrlParms.serviceCatalogId = props.parentId
    moduleName = constants.SERVICE_CATALOG
  }
  if (props.moduleName === constants.ASSET) {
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

function handleTestConnection() {
  const duration = 5
  return apiFieldTestConnectionApi(url.value)
    .then((data) => {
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
      errorNotification({
        duration,
        message: t('connection_failure'),
        description: t('connection_failed'),
      })
    })
}

function insertKeywordForURL(keyword) {
  let input = document.getElementById('urlinput')?.querySelector('input')
  if (!input) return
  const currentSelection = input.selectionStart
  const before = (input.value || '').substring(0, currentSelection)
  const after = (input.value || '').substring(currentSelection)
  const lastChar = before.slice(-1)
  const insertText = `${lastChar && !/\s/.test(lastChar) ? ' ' : ''}${keyword.keyword}`
  url.value = `${before}${insertText}${after}`
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + insertText.length
    input = null
  })
}

function subjectKeywordSelectorHide() {
  let input = document.getElementById('urlinput')?.querySelector('input')
  if (!input) return
  input.focus()
}

function insertKeywordForRequestJson(keyword) {
  let input = document.getElementById('requestjsoninput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  const before = (input.value || '').substring(0, currentSelection)
  const after = (input.value || '').substring(currentSelection)
  const lastChar = before.slice(-1)
  const insertText = `${lastChar && !/\s/.test(lastChar) ? ' ' : ''}${keyword.keyword}`
  requestJson.value = `${before}${insertText}${after}`
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + insertText.length
    input = null
  })
}

function requestJsonKeywordSelectorHide() {
  let input = document.getElementById('requestjsoninput')?.querySelector('textarea')
  if (!input) return
  input.focus()
}

// created
getSupportedData()
</script>

<style lang="less" scoped>
.api-field-details {
  overflow-x: clip;
}

// The combo's ƒx control normally sits beside the value and is vertically centered.
// For this multiline field, overlay it at the input's top-right corner instead.
:deep(.request-json-selector) {
  position: relative;

  .sc-fx-btn {
    position: absolute;
    z-index: 1;
    top: 3px;
    right: 3px;
    margin: 0;
  }

  .sc-clear-btn {
    position: absolute;
    z-index: 1;
    top: 9px;
    right: 31px;
    margin: 0;
  }

  .request-json-input textarea {
    padding-right: 40px;
  }

  // Expression mode also shows the clear (⊗) button left of ƒx.
  .expression-builder textarea {
    padding-right: 52px;
  }
}
</style>

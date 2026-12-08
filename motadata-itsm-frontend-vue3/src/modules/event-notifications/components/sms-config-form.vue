<template>
  <MRow :gutter="0">
    <MCol>
      <MRow>
        <MCol>
          <FlotoFormItem id="enable" :label="tc('enable_sms')">
            <MSwitch
              :checked="modelValue.enable"
              size="small"
              @change="modelValue.enable = $event"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-if="modelValue.enable">
        <MRow>
          <MCol>
            <FlotoFormItem
              id="api-url-input"
              v-model="modelValue.apiUrl"
              :label="t('api_url')"
              :placeholder="t('api_url')"
              rules="required"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="request-type-radio"
              v-model="modelValue.httpMethod"
              :label="tc('request_type')"
              rules="required"
            >
              <MRadioGroup
                v-model="modelValue.httpMethod"
                as-button
                :options="requestTypeOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="modelValue.httpMethod === 'post'">
          <MCol>
            <FlotoFormItem id="content-type" :label="t('content_type')">
              <FlotoDropdownPicker
                v-model="modelValue.contentType"
                as-input
                :options="modelValue.contentTypeData"
                align="left"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="modelValue.httpMethod === 'post'">
          <MCol class="my-2">
            <FlotoFormItem
              id="requestBodyContent"
              v-model="requestBody"
              rules="description"
              :label="t('request_body')"
              :rows="8"
              :placeholder="t('request_body')"
              type="textarea"
              style="position: relative"
            >
              <template #before-input>
                <KeywordSelector
                  ref="requestBodyKeywordPopup"
                  :module-name="moduleName"
                  placement="bottomRight"
                  :available-keywords="modelValue.supportedData"
                  @selected="insertKeywordForRequestBody"
                  @hide="requestBodyKeywordSelectorHide"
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
        <MRow>
          <MCol class="my-1">
            <MCheckbox
              id="secure-api"
              :checked="modelValue.secureApi"
              @change="modelValue.secureApi = $event"
            >
              {{ t('secure_api') }}
            </MCheckbox>
          </MCol>
        </MRow>
        <MRow v-if="modelValue.secureApi">
          <MCol :size="6">
            <FlotoFormItem
              id="username-input"
              v-model="modelValue.userName"
              rules="required"
              :label="tc('username')"
              :placeholder="tc('username')"
            />
          </MCol>
          <MCol :size="6">
            <PasswordInput
              id="password-input"
              v-model="modelValue.password"
              :label="tc('password')"
              vid="password"
              rules="required"
              :wrapper-col="{ xs: 5 }"
              :placeholder="tc('password')"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol class="my-1">
            <AdditionalParameters
              v-model="modelValue.httpParameters"
              :supported-data="modelValue.supportedData"
              :module-name="moduleName"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <AdditionalParameters v-model="modelValue.httpHeaders" :module-name="moduleName" />
          </MCol>
        </MRow>

        <MRow>
          <MCol class="my-2">
            <MCheckbox
              :checked="modelValue.unicodeMessageSupported"
              @change="modelValue.unicodeMessageSupported = $event"
            >
              {{ tc('send_message_unicode') }}
            </MCheckbox>
          </MCol>
        </MRow>
      </template>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import PasswordInput from '@/components/password-input.vue'
import AdditionalParameters from './additional-parameters.vue'
import { keyEvents } from '@/utils/keyevents'

defineOptions({ name: 'SmsConfigForm' })

const props = defineProps({
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const rootRef = ref(null)
const anchorLinkRef = ref(null)

const requestTypeOptions = [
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
]

const requestBody = computed({
  get() {
    return (props.modelValue || {}).requestBody
  },
  set(requestBody) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      requestBody,
    })
  },
})

function handleKeyDown($event) {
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

function insertKeywordForRequestBody(keyword) {
  let input = document.querySelector('#requestBodyContent textarea')
  const currentSelection = input.selectionStart
  const body = `${(input.value || '').substr(0, currentSelection)}${
    keyword.keyword
  }${(input.value || '').substr(currentSelection)}`
  requestBody.value = body

  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function requestBodyKeywordSelectorHide() {
  let input = document.querySelector('#requestBodyContent textarea')
  input.focus()
}
</script>

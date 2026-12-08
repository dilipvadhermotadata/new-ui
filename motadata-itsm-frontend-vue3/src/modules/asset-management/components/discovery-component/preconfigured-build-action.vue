<template>
  <div>
    <MPopover
      ref="popoverRef"
      placement="bottomRight"
      :overlay-style="{ zIndex: 9990, minWidth: '300px' }"
      overlay-class-name="form-overlay"
      @show="handleOpen"
    >
      <template v-slot:trigger>
        <slot name="trigger">
          <div>
            <span class="ml-1 action-menu-text">
              {{ t('pre_configured_build') }}
            </span>
          </div>
        </slot>
      </template>
      <MRow :gutter="0">
        <MCol>
          <MRow>
            <MCol>
              <!-- Radio group for method selection -->
              <MRadioGroup
                v-if="!isOptedAgentServerSecureCommunication"
                v-model="selectedMethod"
                as-button
                :options="methodOptions"
                class="mb-2"
              />
            </MCol>
          </MRow>
          <FlotoForm layout="vertical" @submit="handleSubmit">
            <FlotoFormItem
              v-if="isOptedAgentServerSecureCommunication || selectedMethod === 'credentialProfile'"
              id="credential-profile-picker"
              v-model="data.credentialProfileId"
              :label="t('select_agent_credential_profile')"
              rules="required"
            >
              <!-- Credential picker only if method is credentialProfile or not optional -->
              <CredentialProfilePicker
                v-model="data.credentialProfileId"
                :module-name="moduleName"
                mandatory
                as-input
                allow-only-enabled-option
                :allow-clear="false"
                :overlay-style="{ zIndex: 9999 }"
              />
            </FlotoFormItem>

            <template v-slot:submit="{ submit }">
              <div class="flex justify-end mt-2">
                <MButton
                  variant="primary"
                  :loading="processing"
                  rounded
                  class="mr-2"
                  @click="submit"
                >
                  {{ t('download') }}
                </MButton>
                <MButton variant="default" rounded @click="hide">
                  {{ t('cancel') }}
                </MButton>
              </div>
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </MPopover>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import CredentialProfilePicker from '@/components/data-picker/credential-profile-picker.vue'
import { attachmentDownloadApi } from '@/data/attachment'

defineOptions({
  name: 'PreconfiguredBuildAction',
})

const { t } = useI18n()

const props = defineProps({
  formData: { type: Object, default: undefined },
  fieldParamName: { type: String, default: undefined },
  accesskey: { type: String, default: undefined },
  moduleName: { type: String, default: undefined },
  isOptedAgentServerSecureCommunication: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger'])

const popoverRef = ref(null)
const data = ref({})
const processing = ref(false)
const selectedMethod = ref('activationCode')

const methodOptions = computed(() => [
  { text: t('with_activation_code'), value: 'activationCode' },
  {
    text: t('with_credential_profile'),
    value: 'credentialProfile',
  },
])

const printUrlForRequest = computed(() => {
  const url = `/download/preconfigure/agentbuild/${props.formData.platform}/${props.formData.arch}/${props.fieldParamName}`
  if (!props.isOptedAgentServerSecureCommunication && selectedMethod.value === 'activationCode') {
    return url
  }
  return data.value.credentialProfileId
    ? `${url}?credentialProfileId=${data.value.credentialProfileId}`
    : url
})

const handleOpen = () => {
  data.value = {
    credentialProfileId: null,
  }
  selectedMethod.value = props.isOptedAgentServerSecureCommunication
    ? 'credentialProfile'
    : 'activationCode'
}

const handleSubmit = () => {
  processing.value = true
  if (printUrlForRequest.value) {
    attachmentDownloadApi(
      printUrlForRequest.value,
      `unix_discovery_pre_configure_agent_build_${Moment().format('D-M-YYYY_H-m-s_a')}.zip`
    )
      .then(() => {
        hide()
        emit('trigger')
      })
      .catch(() => {
        processing.value = false
      })
  }
}

const hide = () => {
  popoverRef.value && popoverRef.value.hide()
  data.value = {}
  processing.value = false
  emit('trigger')
}
</script>

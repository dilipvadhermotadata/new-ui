<template>
  <MRow class="px-4" :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem id="platform-input" :placeholder="t('platform')" :label="t('platform')">
            <FlotoDropdownPicker
              v-model="formData.platform"
              text-only
              disabled
              as-input
              :options="agentOsPlatformOptionsList"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="architecture-input"
            :placeholder="t('architecture')"
            :label="t('architecture')"
          >
            <FlotoDropdownPicker
              v-model="formData.arch"
              text-only
              disabled
              as-input
              :options="architectureOptionsList"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0" :size="12" class="-mt-3">
        <MCol>
          <MCollapse
            v-if="agentBuildType.length"
            :accordion="false"
            class="my-4 collapse-menu"
            :default-active-key="(agentBuildType[0] || {}).label"
          >
            <MCollapsePanel
              v-for="field in agentBuildType"
              :key="field.label"
              :header="`${field.label}`"
            >
              <MCol class="flex items-start justify-between">
                <FlotoFormItem
                  id="build-input"
                  :key="renderCountKey[field.paramName]"
                  :validation-label="`${field.label}`"
                >
                  <FlotoAttachment
                    :show-upload-list="true"
                    :model-value="formData[field.paramName][0].build"
                    ignore-preference-validation
                    upload-api="/api/upload/bigdeliverable"
                    :only-file-without-extension="['mac', 'unix'].indexOf(formData.platform) >= 0"
                    :allowed-extensions="
                      formData.platform === 'windows'
                        ? ['msi']
                        : ['mac', 'unix'].indexOf(formData.platform) >= 0
                          ? []
                          : undefined
                    "
                    :max-files="1"
                    @change="
                      (files) =>
                        handleAttachmentChange({
                          files,
                          platform: formData.platform,
                          arch: formData.arch,
                          agentType: field.paramName,
                        })
                    "
                    @upload-error="
                      ($event) =>
                        uploadDoneError($event, {
                          platform: formData.platform,
                          arch: formData.arch,
                          agentType: field.paramName,
                        })
                    "
                  />
                </FlotoFormItem>
                <MDropdown
                  v-if="(formData[field.paramName][0].build || []).length > 0"
                  ref="dropdownMenu"
                  class="mx-3"
                >
                  <template v-slot:trigger>
                    <MButton
                      id="action-btn"
                      variant="neutral-lighter"
                      :shadow="false"
                      shape="circle"
                    >
                      <MIcon name="download" />
                    </MButton>
                  </template>
                  <template v-slot:menu>
                    <MMenu class="action-menu p-1-5" :selectable="false">
                      <MMenuItem>
                        <FlotoDownloadLink
                          :file-name="formData[field.paramName][0].build[0].realName"
                          :url="`/download/file/${
                            formData[field.paramName][0].build[0].refFileName
                          }`"
                          :title="tc('normal_build')"
                        />
                      </MMenuItem>
                      <MMenuItem>
                        <PreconfiguredBuildAction
                          :form-data="formData"
                          :field-param-name="field.paramName"
                          :accesskey="accessToken"
                          :is-opted-agent-server-secure-communication="
                            isOptedAgentServerSecureCommunication
                          "
                        />
                      </MMenuItem>
                    </MMenu>
                  </template>
                </MDropdown>
              </MCol>
            </MCollapsePanel>
          </MCollapse>
        </MCol>
      </MRow>
    </MCol>
    <FlotoConfirmModal
      :open="showUploadConfirmModal"
      no-icon-shadow
      @cancel="cancelPendingUpload"
      @confirm="confirmPendingUpload"
    >
      <template v-slot:icon>
        <MIcon
          name="exclamation-circle"
          class="w-full text-secondary-orange justify-center flex"
          size="3x"
        />
      </template>
      <template v-slot:message>{{ confirmModalMessage }}</template>
    </FlotoConfirmModal>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import emitter from '@/utils/emitter'
import { errorToast } from '@ui'
import { getChangedProperties } from '@/utils/object-difference'
import { agentOsPlatformOptions, agentBuildOptions } from '../../helpers/option-map'
import { architectureOptions } from '@/modules/computer/helpers/options-map'
import { updateAgentBuildApi } from '../../api/agent-build-api'
import PreconfiguredBuildAction from './preconfigured-build-action.vue'

defineOptions({ name: 'AgentBuildForm' })

const { t, tc } = useI18n()
const { accessToken } = useAuthComputed()

const props = defineProps({
  formData: { type: Object, required: true },
  untouchedData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  collapsibleColumnSelection: { type: Boolean, default: true },
  currentAgent: { type: String, required: true },
  isOptedAgentServerSecureCommunication: { type: Boolean, default: false },
})

const agentOsPlatformOptionsList = agentOsPlatformOptions()
const architectureOptionsList = architectureOptions()
const agentBuildOptionsList = agentBuildOptions()

const renderCount = ref(1)
const renderCountKey = ref({})
const uploading = ref(false)
const showUploadConfirmModal = ref(false)
const pendingUploadPayload = ref(null)
const confirmModalMessage = ref(t('are_you_sure_want_to_change_this_build'))

const agentBuildType = computed(() => {
  if (props.collapsibleColumnSelection) {
    return (agentBuildOptionsList || {}).fields.filter((item) =>
      item.supportedAgents.includes(props.currentAgent)
    )
  }
  return []
})

const handleAttachmentChange = (payload) => {
  if (!payload) {
    return
  }
  const files = payload.files || []
  if (!files.length) {
    uploadDoneSuccess(payload)
    return
  }
  const agentType = payload.agentType
  const existingBuild = hasExistingBuild(agentType)
  const isNewUpload = files.some((file) => file.originFileObj || file.status === 'uploading')
  if (isNewUpload && files.length) {
    openUploadConfirmModal({
      payload,
      message: confirmModalMessage.value,
    })
    return
  }
  if (existingBuild) {
    openUploadConfirmModal({
      payload,
      message: confirmModalMessage.value,
    })
    return
  }
  uploadDoneSuccess(payload)
}

const confirmPendingUpload = () => {
  if (!pendingUploadPayload.value) {
    resetPendingUploadState()
    return
  }
  return uploadDoneSuccess({ ...pendingUploadPayload.value }).finally(() => {
    resetPendingUploadState()
  })
}

const cancelPendingUpload = () => {
  if (pendingUploadPayload.value) {
    renderCount.value++
    updateRenderCount(pendingUploadPayload.value.agentType)
  }
  resetPendingUploadState()
}

const resetPendingUploadState = () => {
  pendingUploadPayload.value = null
  showUploadConfirmModal.value = false
}

const uploadDoneSuccess = (data) => {
  const agentType = data.agentType
  return updateAgentBuildApi(data)
    .then((response) => {
      const formData = {
        ...props.formData,
        [data.agentType]: [
          {
            ...((props.formData[data.agentType] || [])[0] || {}),
            build: response.build,
          },
        ],
      }
      props.resetForm(formData)
      const requestData = getChangedProperties(props.untouchedData, formData)
      if (Object.keys(requestData || {}).length) {
        emitter.emit('app:agent.build.updated')
      }
    })
    .catch(() => {
      renderCount.value++
      updateRenderCount(agentType)
    })
}

const uploadDoneError = (data, errorMessage) => {
  errorToast(errorMessage)
  renderCount.value++
  updateRenderCount(data.agentType)
}

const updateRenderCount = (agentType) => {
  renderCountKey.value = {
    ...renderCountKey.value,
    [agentType]: renderCount.value,
  }
}

const hasExistingBuild = (agentType) => {
  if (!agentType) {
    return false
  }
  const agentData = ((props.formData[agentType] || [])[0] || {}).build || []
  return Array.isArray(agentData) ? agentData.length > 0 : Boolean(agentData)
}

const openUploadConfirmModal = ({ payload, message }) => {
  pendingUploadPayload.value = payload
  confirmModalMessage.value = message
  showUploadConfirmModal.value = true
}
</script>

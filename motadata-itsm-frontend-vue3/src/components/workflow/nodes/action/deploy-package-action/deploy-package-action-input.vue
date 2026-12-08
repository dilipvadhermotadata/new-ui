<template>
  <FlotoContentLoader :loading="false">
    <component :is="withSubmit ? 'FlotoForm' : 'div'" ref="formRef" @submit="handleFormSubmitted">
      <MRow :gutter="0">
        <MCol :size="12">
          <MRow :gutter="0" class="flex-1">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    :id="`subject-${guid}`"
                    v-model="formValue.displayName"
                    auto-focus
                    :label="t('name')"
                    :placeholder="t('name')"
                    rules="required|short_text"
                  >
                    <template v-if="moduleName && allowedKeyword" v-slot:before-input>
                      <KeywordSelector
                        ref="subjectKeywordPopupRef"
                        :module-name="workflowModule"
                        :available-keywords="availableKeywords"
                        placement="bottomRight"
                        @selected="insertKeywordForSubject"
                        @hide="subjectKeywordSelectorHide"
                      />
                    </template>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!disableComputerSelection" :size="4">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    id="install-after-time-picker"
                    :label="t('install_after')"
                    :model-value="formValue.installAfterTime"
                  >
                    <FlotoDatePicker
                      v-model="formValue.installAfterTime"
                      :min-date="Moment().valueOf()"
                      show-time
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!disableComputerSelection" :size="4">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    id="expire-time-picker"
                    :label="t('expiry_date')"
                    :model-value="formValue.expireTime"
                  >
                    <FlotoDatePicker
                      v-model="formValue.expireTime"
                      show-time
                      :min-date="Moment().valueOf()"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="moduleName !== constants.REGISTRY_REMOTE_DEPLOYMENT" :size="12">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    id="action-radio"
                    :label="t('configuration_type')"
                    :model-value="formValue.action"
                  >
                    <MRadioGroup
                      v-model="formValue.action"
                      as-button
                      class="wf-segment"
                      :options="configurationTypeOptions()"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <!-- For PATCH -->
            <template v-if="moduleName === constants.PATCH_REMOTE_DEPLOYMENT">
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol>
                    <h5>{{ tc('patch', 2) }}</h5>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="target-container">
                    <FlotoFormItem
                      id="patch-ids-input"
                      :label="tc('patch', 2)"
                      rules="required"
                      :model-value="formValue.patchIds"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{ height: `${patchTableHeight}px` }"
                      >
                        <PatchSelectionComponent
                          :key="renderCount"
                          ref="patchSelectionRef"
                          v-model="formValue.patchIds"
                          scrollable
                          :patch-action-type="
                            formValue.action === 'install' ? 'missing_patches' : 'installed_patches'
                          "
                        />
                      </div>
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
            </template>
            <!-- For PACKAGES -->
            <template v-if="moduleName === constants.PACKAGES_REMOTE_DEPLOYMENT">
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol>
                    <h5>{{ tc('packages', 2) }}</h5>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="target-container">
                    <FlotoFormItem
                      id="packages-ids-input"
                      :label="tc('packages', 2)"
                      rules="required"
                      :model-value="formValue.packagesIds"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{ height: `${packagesTableHeight}px` }"
                      >
                        <PackagesSelectionComponent
                          ref="packageSelectionRef"
                          v-model="formValue.packagesIds"
                          scrollable
                        />
                      </div>
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
            </template>
            <!-- For REGISTRY -->
            <template v-if="moduleName === constants.REGISTRY_REMOTE_DEPLOYMENT">
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol>
                    <h5>{{ tc('registry_template', 2) }}</h5>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="target-container">
                    <FlotoFormItem
                      id="registry-ids-input"
                      :label="tc('registry_template', 2)"
                      rules="required"
                      :model-value="formValue.registryIds"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{ height: `${registryTableHeight}px` }"
                      >
                        <RegistrySelectionComponent
                          ref="registrySelectionRef"
                          v-model="formValue.registryIds"
                          scrollable
                        />
                      </div>
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
            </template>
            <template v-if="isSelectedConfigItems && !disableComputerSelection">
              <MCol :size="12" class="mt-3">
                <MRow :gutter="0">
                  <MCol>
                    <h5>
                      <div class="flex flex-1 justify-between">
                        {{ tc('target_endpoint', 2) }}
                        <TargetPreviewDrawer
                          v-if="
                            (formValue.agentIds || []).length ||
                            (formValue.computerScopeRests || []).length
                          "
                          :target="{
                            agentIds: formValue.agentIds,
                            computerScopeRests: formValue.computerScopeRests,
                          }"
                          :module-name="
                            formValue.configType === 'packages'
                              ? constants.PACKAGES_COMPUTERS
                              : constants.PATCH_COMPUTERS
                          "
                        />
                      </div>
                    </h5>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="target-container">
                    <MRow>
                      <MCol v-if="isSelectedConfigItems && !disableComputerSelection" :size="12">
                        <MRow :gutter="0">
                          <MCol :style="{ overflowX: 'auto' }">
                            <FlotoFormItem
                              id="computer-scope-rests-input"
                              :label="tc('remote_office', 2)"
                              :model-value="formValue.computerScopeRests"
                            >
                              <div
                                class="flex flex-1 flex-col min-h-0"
                                :style="{
                                  height: `${remoteOfficeTableHeight}px`,
                                }"
                              >
                                <DeploymentTargetComponent
                                  ref="remoteOfficeSelectionRef"
                                  v-model="formValue.computerScopeRests"
                                  scrollable
                                />
                              </div>
                            </FlotoFormItem>
                          </MCol>
                        </MRow>
                      </MCol>
                      <MCol v-if="isSelectedConfigItems && !disableComputerSelection" :size="12">
                        <MRow :gutter="0">
                          <MCol></MCol>
                        </MRow>
                        <MRow :gutter="0">
                          <MCol>
                            <FlotoFormItem
                              id="agent-ids-input"
                              :label="tc('computer', 2)"
                              :model-value="formValue.agentIds"
                            >
                              <div
                                class="flex flex-1 flex-col min-h-0"
                                :style="{ height: `${computerTableHeight}px` }"
                              >
                                <ComputerSelectionComponent
                                  ref="computerSelectionRef"
                                  v-model="formValue.agentIds"
                                  :module-name="
                                    formValue.configType === 'packages'
                                      ? constants.PACKAGES_COMPUTERS
                                      : undefined
                                  "
                                  :include-platform-qual="
                                    formValue.configType === 'registry' ||
                                    formValue.configType === 'packages'
                                  "
                                  scrollable
                                  allow-bulk-action
                                  selectable
                                  :fetch-fn="
                                    formValue.configType === 'patch'
                                      ? fetchComputerFn
                                      : formValue.configType === 'packages'
                                        ? fetchPackageComputerFn
                                        : undefined
                                  "
                                />
                              </div>
                            </FlotoFormItem>
                          </MCol>
                        </MRow>
                      </MCol>
                    </MRow>
                  </MCol>
                </MRow>
              </MCol>
            </template>
            <MCol :size="12" class="mt-3">
              <MRow :gutter="0">
                <MCol>
                  <h5>{{ tc('configuration_setting', 2) }}</h5>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="!mt-2">
                  <DeploymentPolicyFormItem
                    id="deployment-policy-id-input"
                    v-model="formValue.deploymentPolicyId"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    id="notified-technicians-picker"
                    :label="tc('notify_to')"
                    :model-value="formValue.notifiedTechnicians"
                  >
                    <SelectorCombo
                      v-model="formValue.notifiedTechnicians"
                      :value-origin-type="notifiedTechniciansValueOriginType"
                      :hidden-types="['expression']"
                      class="w-full"
                      @update:value-origin-type="notifiedTechniciansValueOriginType = $event"
                    >
                      <template v-slot:direct>
                        <FlotoTechnicianPicker
                          v-model="formValue.notifiedTechnicians"
                          multiple
                          mandatory-selection
                          as-input
                        />
                      </template>
                      <template v-slot:reference>
                        <ReferenceFieldSelector
                          v-model="formValue.notifiedTechnicians"
                          :placeholder="tc('select')"
                          is-array
                          value-type="long"
                          skip-array-type-check
                          input-type="technician"
                          :drawer-title="tc('select_technician', 2)"
                        />
                      </template>
                    </SelectorCombo>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="6">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    id="enable-retry-for-fail-switch"
                    :label="t('retry_failed_configuration')"
                    :model-value="formValue.enableRetryForFail"
                  >
                    <MSwitch v-model="formValue.enableRetryForFail" size="small" />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="formValue.enableRetryForFail" :size="6">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    id="retry-count-input"
                    v-model="formValue.retryCount"
                    rules="required|max_value:5|min_value:0"
                    type="number"
                    :precision="0"
                    :label="t('retry_count')"
                  />
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
      <template v-if="withSubmit" v-slot:submit>
        <span />
      </template>
    </component>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { calculateTableHeight } from '@utils/table'
import { originOfValue } from '@components/workflow/nodes/helpers/origin-of-value'
import { configurationTypeOptions } from '@src/modules/remote-deployment/helpers/options-map'
import {
  searchComputerForDeployRequestApi,
  searchComputerForPackageDeployRequestApi,
} from '@modules/computer/computer-api'
import PatchSelectionComponent from '@components/patch-selection-component/patch-selection-component.vue'
import PackagesSelectionComponent from '@components/packages-selection-component/packages-selection-component.vue'
import RegistrySelectionComponent from '@components/registry-selection-component/registry-selection-component.vue'
import ComputerSelectionComponent from '@components/computer-selection-component/computer-selection-component.vue'
import DeploymentTargetComponent from '@components/deployment-target/deployment-target.vue'
import TargetPreviewDrawer from '@components/deployment-target/target-preview-drawer.vue'
import DeploymentPolicyFormItem from '@/modules/remote-deployment/components/form-components/deployment-policy-form-item.vue'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import SelectorCombo from '../../selector-combo.vue'

defineOptions({ name: 'RemoteDeploymentForm' })

const props = defineProps({
  moduleName: {
    type: String,
    required: true,
  },
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  disableComputerSelection: {
    type: Boolean,
    default: false,
  },
  withSubmit: { type: Boolean, default: true },
  availableKeywords: { type: Object, default: undefined },
  allowedKeyword: { type: Boolean, default: false },
  workflowModule: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'submit'])

const { t, tc } = useI18n()

const formRef = ref(null)
const patchSelectionRef = ref(null)
const packageSelectionRef = ref(null)
const registrySelectionRef = ref(null)
const computerSelectionRef = ref(null)
const remoteOfficeSelectionRef = ref(null)
const subjectKeywordPopupRef = ref(null)

const renderCount = ref(1)
const guid = Math.random().toString(36).substring(2, 11)

const remoteDeployment = ref(Object.assign({ ...props.defaultValue }, props.modelValue))

// The origin isn't persisted, so a saved reference must be recognised from the value
// itself — otherwise it reopens in the Direct technician picker, which can't render a
// reference string and leaves the field blank and unusable.
const notifiedTechniciansValueOriginType = ref(
  originOfValue(remoteDeployment.value.notifiedTechnicians)
)

const isSelectedConfigItems = computed(() => {
  return (
    (formValue.value.patchIds || []).length ||
    (formValue.value.packagesIds || []).length ||
    (formValue.value.registryIds || []).length
  )
})

const patchTableHeight = computed(() => {
  const length = (formValue.value.patchIds || []).length
  return calculateTableHeight(length)
})

const packagesTableHeight = computed(() => {
  const length = (formValue.value.packagesIds || []).length
  return calculateTableHeight(length)
})

const registryTableHeight = computed(() => {
  const length = (formValue.value.registryIds || []).length
  return calculateTableHeight(length)
})

const computerTableHeight = computed(() => {
  const length = (formValue.value.agentIds || []).length
  return calculateTableHeight(length)
})

const remoteOfficeTableHeight = computed(() => {
  const length = (formValue.value.computerScopeRests || []).length
  return calculateTableHeight(length)
})

const formValue = computed({
  get() {
    if (props.withSubmit) {
      return remoteDeployment.value
    }
    return props.modelValue
  },
  set(value) {
    if (props.withSubmit) {
      remoteDeployment.value = value
    } else {
      emit('update:modelValue', value)
    }
  },
})

watch(
  () => formValue.value.action,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      formValue.value = {
        ...formValue.value,
        patchIds: [],
        agentIds: [],
        packagesIds: [],
        computerScopeRests: [],
      }
    }
  }
)

watch(
  () => formValue.value.patchIds,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      formValue.value = {
        ...formValue.value,
        agentIds: [],
      }
      if (computerSelectionRef.value) {
        computerSelectionRef.value.refresh()
      }
      renderCount.value++
    }
  }
)

watch(
  () => formValue.value.packagesIds,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      formValue.value = {
        ...formValue.value,
        agentIds: [],
      }
      if (computerSelectionRef.value) {
        computerSelectionRef.value.refresh()
      }
      renderCount.value++
    }
  }
)

function insertKeywordForSubject(keyword) {
  let input = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (!input) return
  const currentSelection = input.selectionStart
  const before = input.value.substring(0, currentSelection)
  const after = input.value.substring(currentSelection)
  const lastChar = before.slice(-1)
  const insertText = `${lastChar && !/\s/.test(lastChar) ? ' ' : ''}${keyword.keyword}`
  formValue.value = {
    ...formValue.value,
    displayName: `${before}${insertText}${after}`,
  }
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + insertText.length
    input = null
  })
}

function subjectKeywordSelectorHide() {
  let input = document.getElementById(`subject-${guid}`)?.querySelector('input')
  if (!input) return
  input.focus()
}

function fetchComputerFn(filters, criterias, limit, offset) {
  return searchComputerForDeployRequestApi(
    filters,
    criterias,
    limit,
    offset,
    formValue.value.action,
    { objectIds: formValue.value.patchIds }
  )
}

function fetchPackageComputerFn(filters, criterias, limit, offset) {
  return searchComputerForPackageDeployRequestApi(filters, criterias, limit, offset, {
    objectIds: formValue.value.packagesIds.map((pkg) => pkg.configId),
  })
}

function handleFormSubmitted() {
  emit('submit', formValue.value)
}

function submit() {
  formRef.value.submit()
}

defineExpose({ submit })
</script>

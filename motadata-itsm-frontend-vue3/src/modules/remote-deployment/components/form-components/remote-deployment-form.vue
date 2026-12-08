<template>
  <FlotoContentLoader :loading="false">
    <FlotoForm ref="formRef" @submit="handleFormSubmitted">
      <MRow :gutter="0">
        <MCol :size="12">
          <MRow :gutter="0" class="flex-1">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    :id="`subject-${guid}`"
                    v-model="formValue.displayName"
                    auto-focus
                    :label="t('name')"
                    :placeholder="t('name')"
                    rules="required|short_text"
                  >
                    <template v-if="moduleName && allowedKeyword" #before-input>
                      <KeywordSelector
                        ref="subjectKeywordPopup"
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
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="install-after-time-picker"
                    :label="`${t('install_after')}`"
                    v-model="formValue.installAfterTime"
                  >
                    <FlotoDatePicker
                      v-model="formValue.installAfterTime"
                      :min-date="Moment().valueOf()"
                      :max-date="formValue.expireTime || undefined"
                      show-time
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!disableComputerSelection" :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="expire-time-picker"
                    :label="t('expiry_date')"
                    :validation-label="t('expiry_date')"
                    v-model="formValue.expireTime"
                  >
                    <FlotoDatePicker
                      v-model="formValue.expireTime"
                      show-time
                      :min-date="formValue.installAfterTime || Moment().valueOf()"
                      @change="onExpireTimeManualChange"
                    />
                    <div
                      v-if="expiryPillDays !== null"
                      class="text-sm leading-3.5 mt-1 text-primary"
                      data-testid="pd-auto-expire-pill"
                    >
                      {{ t('expires_in_days_count', { count: expiryPillDays }) }}
                    </div>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="moduleName !== constants.REGISTRY_REMOTE_DEPLOYMENT" :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="action-radio"
                    :label="`${t('configuration_type')}`"
                    v-model="formValue.action"
                  >
                    <MRadioGroup
                      v-model="formValue.action"
                      as-button
                      :options="configurationTypeOptions()"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <!-- ==================================== For PATCH ====================================================== -->
            <template v-if="moduleName === constants.PATCH_REMOTE_DEPLOYMENT">
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2 mt-2">
                    <h5>{{ tc('patch', 2) }}</h5>
                    <MDivider class="mt-0" />
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2 target-container">
                    <FlotoFormItem
                      id="patch-ids-input"
                      :label="`${tc('patch', 2)}`"
                      rules="required"
                      v-model="formValue.patchIds"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{ height: `${patchTableHeigh}px` }"
                      >
                        <PatchSelectionComponent
                          :key="renderCount"
                          ref="patchSelectionRef"
                          v-model="formValue.patchIds"
                          scrollable
                          import-filter-type="patch"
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
            <!-- ==================================== For PACKAGES ====================================================== -->
            <template v-if="moduleName === constants.PACKAGES_REMOTE_DEPLOYMENT">
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <h5>{{ tc('packages', 2) }}</h5>
                    <MDivider class="mt-0" />
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2 target-container">
                    <FlotoFormItem
                      id="packages-ids-input"
                      :label="`${tc('packages', 2)}`"
                      rules="required"
                      v-model="formValue.packagesIds"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{ height: `${packagesTableHeigh}px` }"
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
            <!-- ==================================== For REGISTRY ====================================================== -->
            <template v-if="moduleName === constants.REGISTRY_REMOTE_DEPLOYMENT">
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <h5>{{ tc('registry_template', 2) }}</h5>
                    <MDivider class="mt-0" />
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2 target-container">
                    <FlotoFormItem
                      id="registry-ids-input"
                      :label="`${tc('registry_template', 2)}`"
                      rules="required"
                      v-model="formValue.registryIds"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{ height: `${registryTableHeigh}px` }"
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
                  <MCol class="mx-2">
                    <h5>
                      <div class="flex flex-1 justify-between">
                        {{ tc('target_endpoint', 2) }}
                        <TargetPreviewDrawer
                          v-if="
                            (formValue.endPointIds || []).length ||
                            (formValue.computerScopeRests || []).length
                          "
                          :target="{
                            endPointIds: formValue.endPointIds,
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
                    <MDivider class="mt-0" />
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2 target-container">
                    <MRow>
                      <MCol v-if="isSelectedConfigItems && !disableComputerSelection" :size="12">
                        <MRow :gutter="0">
                          <MCol class="mx-2" :style="{ overflowX: 'auto' }">
                            <FlotoFormItem
                              id="computer-scope-rests-input"
                              :label="`${tc('remote_office', 2)}`"
                              v-model="formValue.computerScopeRests"
                            >
                              <div
                                class="flex flex-1 flex-col min-h-0"
                                :style="{
                                  height: `${remoteOfficeTableHeigh}px`,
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
                          <MCol class="mx-2"><MDivider /></MCol>
                        </MRow>
                        <MRow :gutter="0">
                          <MCol class="mx-2">
                            <FlotoFormItem
                              id="agent-ids-input"
                              :label="`${tc('endpoint', 2)}`"
                              v-model="formValue.endPointIds"
                            >
                              <div
                                class="flex flex-1 flex-col min-h-0"
                                :style="{ height: `${computerTableHeigh}px` }"
                              >
                                <ComputerSelectionComponent
                                  ref="computerSelectionRef"
                                  v-model="formValue.endPointIds"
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
                                  item-label="endpoint"
                                  import-filter-type="endpoint"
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
                <MCol class="mx-2">
                  <h5>{{ tc('configuration_setting', 2) }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="disableComputerSelection ? 6 : 4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <DeploymentPolicyFormItem
                    id="deployment-policy-id-input"
                    v-model="formValue.deploymentPolicyId"
                  />
                  <!-- <FlotoFormItem
                    :label="$tc('deployment_policy')"
                    rules="required"
                  >
                    <DeploymentPolicyPicker
                      v-model="formValue.deploymentPolicyId"
                      as-input
                    />
                  </FlotoFormItem> -->
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="disableComputerSelection ? 6 : 4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="notified-technicians-picker"
                    :label="tc('notify_to')"
                    v-model="formValue.notifiedTechnicians"
                  >
                    <FlotoTechnicianPicker
                      v-model="formValue.notifiedTechnicians"
                      multiple
                      mandatory-selection
                      as-input
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12"> </MCol>
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="enable-retry-for-fail-switch"
                    :label="`${t('retry_failed_configuration')}`"
                    v-model="formValue.enableRetryForFail"
                  >
                    <MSwitch v-model:checked="formValue.enableRetryForFail" size="small" />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="formValue.enableRetryForFail" :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="retry-count-input"
                    v-model="formValue.retryCount"
                    rules="required|max_value:5|min_value:0"
                    type="number"
                    :precision="0"
                    :label="`${t('retry_count')}`"
                  />
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
      <MDivider class="mt-0" />
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import Moment from 'moment'
import PatchSelectionComponent from '@/components/patch-selection-component/patch-selection-component.vue'
import PackagesSelectionComponent from '@/components/packages-selection-component/packages-selection-component.vue'
import RegistrySelectionComponent from '@/components/registry-selection-component/registry-selection-component.vue'
import ComputerSelectionComponent from '@/components/computer-selection-component/computer-selection-component.vue'
import DeploymentTargetComponent from '@/components/deployment-target/deployment-target.vue'
import TargetPreviewDrawer from '@/components/deployment-target/target-preview-drawer.vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import {
  searchComputerForDeployRequestApi,
  searchComputerForPackageDeployRequestApi,
} from '@/modules/computer/computer-api'
import { calculateTableHeight } from '@/utils/table'
import { configurationTypeOptions } from '../../helpers/options-map'
import DeploymentPolicyFormItem from './deployment-policy-form-item.vue'
import constants from '@/constants'

// Component name
defineOptions({
  name: 'RemoteDeploymentForm',
})

// Props
const props = defineProps({
  moduleName: {
    type: String,
    required: true,
  },
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  defaultValue: {
    type: Object,
    default: () => ({}),
  },
  disableComputerSelection: {
    type: Boolean,
    default: false,
  },
  withSubmit: {
    type: Boolean,
    default: true,
  },
  availableKeywords: {
    type: Object,
    default: undefined,
  },
  allowedKeyword: {
    type: Boolean,
    default: false,
  },
  workflowModule: {
    type: String,
    default: undefined,
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit'])

// Composables
const { t, tc } = useI18n()

// TFS-40289: default expiry window for Patch Deployment (in days)
const PD_EXPIRY_DEFAULT_DAYS = 15

// Template refs
const formRef = ref(null)
const subjectKeywordPopup = ref(null)
const patchSelectionRef = ref(null)
const packageSelectionRef = ref(null)
const registrySelectionRef = ref(null)
const computerSelectionRef = ref(null)
const remoteOfficeSelectionRef = ref(null)

// Reactive data
const remoteDeployment = ref(Object.assign({ ...props.defaultValue }, props.modelValue))
const renderCount = ref(1)

// Generate unique ID for form elements
const guid = ref(Math.random().toString(36).substr(2, 9))

// Computed properties
const isSelectedConfigItems = computed(() => {
  return (
    (formValue.value.patchIds || []).length ||
    (formValue.value.packagesIds || []).length ||
    (formValue.value.registryIds || []).length
  )
})

const patchTableHeigh = computed(() => {
  const length = (formValue.value.patchIds || []).length
  return calculateTableHeight(length)
})

const packagesTableHeigh = computed(() => {
  const length = (formValue.value.packagesIds || []).length
  return calculateTableHeight(length)
})

const registryTableHeigh = computed(() => {
  const length = (formValue.value.registryIds || []).length
  return calculateTableHeight(length)
})

const computerTableHeigh = computed(() => {
  const length = (formValue.value.endPointIds || []).length
  return calculateTableHeight(length)
})

const remoteOfficeTableHeigh = computed(() => {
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

// Methods
const insertKeywordForSubject = (keyword) => {
  const input = document.querySelector(`input#subject-${guid.value}`)
  if (!input) return

  const currentSelection = input.selectionStart
  formValue.value = {
    ...formValue.value,
    displayName: `${input.value.substr(0, currentSelection)} ${
      keyword.keyword
    } ${input.value.substr(currentSelection)}`,
  }
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
  })
}

const changeAction = (newValue, preValue) => {
  if (newValue !== preValue) {
    formValue.value = {
      ...formValue.value,
      patchIds: [],
      endPointIds: [],
      packagesIds: [],
      computerScopeRests: [],
    }
    if (patchSelectionRef.value) {
      patchSelectionRef.value.refresh()
    }
    if (computerSelectionRef.value) {
      computerSelectionRef.value.refresh()
    }
    if (packageSelectionRef.value) {
      packageSelectionRef.value.refresh()
    }
  }
}

const changePatchIds = (newValue, preValue) => {
  if (newValue !== preValue) {
    formValue.value = {
      ...formValue.value,
      endPointIds: [],
    }
    if (computerSelectionRef.value) {
      computerSelectionRef.value.refresh()
    }
    renderCount.value++
  }
}

const fetchComputerFn = (filters, criterias, limit, offset) => {
  return searchComputerForDeployRequestApi(
    filters,
    criterias,
    limit,
    offset,
    formValue.value.action,
    { objectIds: formValue.value.patchIds }
  )
}

const fetchPackageComputerFn = (filters, criterias, limit, offset) => {
  return searchComputerForPackageDeployRequestApi(filters, criterias, limit, offset, {
    objectIds: formValue.value.packagesIds.map((pkg) => pkg.configId),
  })
}

const handleFormSubmitted = () => {
  emit('submit', formValue.value)
}

const subjectKeywordSelectorHide = () => {
  const input = document.querySelector(`input#subject-${guid.value}`)
  if (input) {
    input.focus()
  }
}

const submit = () => {
  formRef.value?.submit()
}

defineExpose({ submit })

// Tracks whether the admin has hand-picked the expiry date. Once set, changes
// to "Install After" must no longer overwrite the chosen expiry.
const expiryManuallyEdited = ref(false)

const onExpireTimeManualChange = () => {
  expiryManuallyEdited.value = true
}

// "Expires in X days" is the calendar-date gap between the deployment start and
// expiry — Install After when chosen, otherwise today. The time portion is
// ignored, so 28/05 04:00 PM → 29/05 10:00 AM reads as 1 day. The gap tracks
// the default 15-day window and updates when the admin overrides either date.
const expiryPillDays = computed(() => {
  if (!formValue.value.expireTime) return null
  const baseMs = formValue.value.installAfterTime || Moment().valueOf()
  const days = Moment(formValue.value.expireTime)
    .startOf('day')
    .diff(Moment(baseMs).startOf('day'), 'days')
  return days < 0 ? 0 : days
})

onMounted(() => {
  // Only pre-fill on the create flow where the field is rendered. Guards:
  //  1. `disableComputerSelection` hides the field — nothing to pre-fill.
  //  2. If `expireTime` is already set (edit / restored draft), treat it as a
  //     deliberate choice and never auto-overwrite it.
  if (props.disableComputerSelection) return
  if (formValue.value.expireTime) {
    expiryManuallyEdited.value = true
    return
  }
  const baseMs = formValue.value.installAfterTime || Moment().valueOf()
  formValue.value = {
    ...formValue.value,
    expireTime: Moment(baseMs).add(PD_EXPIRY_DEFAULT_DAYS, 'days').valueOf(),
  }
})

// When admin changes "Install After" after the form is open, recalculate
// expiry to track it — unless the admin has manually picked an expiry, in which
// case the chosen value is retained. Clearing Install After leaves expiry alone.
watch(
  () => formValue.value.installAfterTime,
  (newVal, oldVal) => {
    if (newVal === oldVal) return
    if (!newVal) return
    if (expiryManuallyEdited.value) return
    formValue.value = {
      ...formValue.value,
      expireTime: Moment(newVal).add(PD_EXPIRY_DEFAULT_DAYS, 'days').valueOf(),
    }
  }
)
// ──────────────────────────────────────────────────────────────────────────────

// Watchers
watch(() => formValue.value.action, changeAction)
watch(() => formValue.value.patchIds, changePatchIds)
watch(() => formValue.value.packagesIds, changePatchIds)
</script>

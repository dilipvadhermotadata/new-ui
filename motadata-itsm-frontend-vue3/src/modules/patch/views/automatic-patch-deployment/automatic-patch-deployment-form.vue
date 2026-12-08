<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="disply-name-input"
          v-model="formData.displayName"
          :placeholder="t('name')"
          rules="required|short_text"
          :label="t('name')"
        />
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="patch-update-categories-picker"
          v-model="formData.patchUpdateCategories"
          :placeholder="__t('select_patch_category')"
          :label="__tc('select_patch_category')"
          :validation-label="`${t('patch_category')}`"
          rules="required"
        >
          <PatchCategoryPicker v-model="formData.patchUpdateCategories" as-input multiple />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="patch-severities-picker"
          v-model="formData.patchSeverities"
          :placeholder="__tc('patch_severity')"
          :label="__tc('patch_severity')"
        >
          <PatchSeverityPicker v-model="formData.patchSeverities" as-input multiple />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="platform-picker"
          v-model="formData.platform"
          :placeholder="__tc('os_platform')"
          :label="__tc('os_platform')"
          rules="required"
        >
          <OsPlatformPicker v-model="formData.platform" as-input :disabled="formData.id" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="app-selection-type-radio"
          :placeholder="__tc('application', 2)"
          :label="__tc('application', 2)"
        >
          <MRadioGroup
            v-model="formData.appSelectionType"
            as-button
            :options="applicationSelectionType"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.appSelectionType !== 'all_application'" :size="12">
        <MRow :gutter="0">
          <MCol :size="12" class="mb-2">
            <MRow :gutter="0">
              <MCol :size="12" class="target-container">
                <FlotoFormItem id="os-application-ids-input" :label="`${tc('application', 2)}`">
                  <div
                    class="flex flex-1 flex-col min-h-0"
                    :style="{ height: `${applicationTableHeight}px` }"
                  >
                    <OsApplicationSelectionComponent
                      ref="osApplicationSelectionRef"
                      v-model="formData.osApplicationIds"
                      :platform-name="formData.platform"
                      scrollable
                      class="custom-line-heigth"
                    />
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
      </MCol>
      <MCol :size="12" class="mt-3">
        <h5>{{ __tc('target_endpoint', 2) }}</h5>
        <MDivider class="mt-0" />
      </MCol>
      <MCol :size="12" class="mb-2">
        <MRow :gutter="0">
          <MCol class="target-container">
            <MRow>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol>
                    <FlotoFormItem
                      id="computer-scope-rests-input"
                      v-model="formData.computerScopeRests"
                      :label="`${tc('remote_office', 2)}`"
                      :rules="validationRulesForRemoteOffice"
                      :style="{ overflowX: 'auto' }"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{
                          height: `${remoteOfficeTableHeigh}px`,
                        }"
                      >
                        <DeploymentTargetComponent
                          ref="remoteOfficeSelectionRef"
                          v-model="formData.computerScopeRests"
                          class="custom-line-heigth mt-3"
                          scrollable
                          :fetch-fn="fetchComputerFn"
                        />
                      </div>
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol><MDivider /></MCol>
                </MRow>
                <MRow :gutter="0">
                  <MCol>
                    <FlotoFormItem
                      id="agent-ids-input"
                      v-model="formData.endPointIds"
                      :label="`${tc('endpoint', 2)}`"
                      :rules="validationRulesForComputers"
                    >
                      <div
                        class="flex flex-1 flex-col min-h-0"
                        :style="{ height: `${computerTableHeigh}px` }"
                      >
                        <ComputerSelectionComponent
                          ref="computerSelectionRef"
                          v-model="formData.endPointIds"
                          :platform="formData.platform"
                          item-label="endpoint"
                          class="custom-line-heigth"
                          scrollable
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
      <MCol :size="12" class="mt-3">
        <h5>{{ __tc('configuration_setting', 2) }}</h5>
        <MDivider class="mt-0" />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="deployment-policy-id-picker"
          v-model="formData.deploymentPolicyId"
          :placeholder="tc('deployment_policy')"
          rules="required"
          :label="tc('deployment_policy')"
        >
          <DeploymentPolicyPicker v-model="formData.deploymentPolicyId" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="notified-technician-picker"
          :placeholder="tc('notify_to')"
          :label="tc('notify_to')"
        >
          <FlotoTechnicianPicker v-model="formData.notifiedTechnician" as-input multiple />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="expire-after-picker"
          v-model="formData.expireAfter"
          :label="tc('expires_after')"
          rules="min_value:0|max_value"
          :validation-label="tc('expires_after')"
        >
          <FlotoEstimatedTimePicker
            v-model="formData.expireAfter"
            :allowed-units="['hours', 'days']"
            v-model:time-unit="formData.expireAfterTimeUnit"
            as-input
          />
          <div
            v-if="expiryPillDays !== null"
            class="text-sm leading-3.5 mt-1 text-primary"
            data-testid="apd-auto-expire-pill"
          >
            {{ t('expires_in_days_count', { count: expiryPillDays }) }}
          </div>
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="after-approval-days-input"
          v-model="formData.afterApprovalDays"
          rules="max_value:100|min_value:0"
          :label="__t('deploy_after_approval')"
        >
          <MInputGroup compact class="input-group-container">
            <div class="flex-1">
              <MInputNumber
                v-model="formData.afterApprovalDays"
                type="number"
                :precision="0"
                :min="0"
                :max="100"
              />
            </div>
            <div
              class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
              style="display: inline-flex"
            >
              {{ tc('days', 2) }}
            </div>
          </MInputGroup>
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="recurring-start-hour-input"
          v-model="formData.frequency"
          :label="__tc('schedule_type')"
          style="width: 100%"
          rules="required"
        >
          <FlotoDropdownPicker
            v-model="formData.frequency"
            as-input
            :options="scheduleFrequencyOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <OnceInput
      v-if="formData.frequency === 'once'"
      :model-value="formData"
      @update:model-value="updateFormData"
    />
    <DailyInput
      v-if="formData.frequency === 'daily'"
      :model-value="formData"
      @update:model-value="updateFormData"
    />
    <WeeklyInput
      v-if="formData.frequency === 'weekly'"
      :model-value="formData"
      @update:model-value="updateFormData"
    />
    <MonthlyInput
      v-if="formData.frequency === 'monthly'"
      :model-value="formData"
      @update:model-value="updateFormData"
    />
    <IntervalInput
      v-if="formData.frequency === 'interval'"
      :model-value="formData"
      @update:model-value="updateFormData"
    />
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="enable-retry-for-fail-switch"
          :label="`${tc('retry_failed_configuration')}`"
          v-model="formData.enableRetryForFail"
        >
          <MSwitch v-model:checked="formData.enableRetryForFail" size="small" />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.enableRetryForFail" :size="6">
        <FlotoFormItem
          id="retry-count-input"
          v-model="formData.retryCount"
          rules="required|max_value:5|min_value:0"
          type="number"
          :precision="0"
          :label="`${tc('retry_count')}`"
        />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PatchCategoryPicker from '@components/data-picker/patch-category-picker.vue'
import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'
import OsPlatformPicker from '@components/data-picker/osplatform-picker.vue'
import DeploymentPolicyPicker from '@components/data-picker/deployment-policy-picker.vue'
import OsApplicationSelectionComponent from '@components/os-application-selection-component/os-application-selection-component.vue'
import ComputerSelectionComponent from '@components/computer-selection-component/computer-selection-component.vue'
import DeploymentTargetComponent from '@components/deployment-target/deployment-target.vue'
import { calculateTableHeight } from '@utils/table'
import OnceInput from '@components/schedule/once-input.vue'
import DailyInput from '@components/schedule/daily-input.vue'
import WeeklyInput from '@components/schedule/weekly-input.vue'
import MonthlyInput from '@components/schedule/monthly-input.vue'
import IntervalInput from '@components/schedule/interval-input.vue'

defineOptions({ name: 'AutoPatchDeploymentForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const emit = defineEmits(['update:formData'])

const { t, __t, tc, __tc } = useI18n()

const osApplicationSelectionRef = ref()
const remoteOfficeSelectionRef = ref()
const computerSelectionRef = ref()

const applicationSelectionType = computed(() => [
  {
    text: `${__tc('all_application', 2)}`,
    value: 'all_application',
  },
  {
    text: `${__tc('include_application', 2)}`,
    value: 'inclusion_app',
  },
  {
    text: `${__tc('exclude_application', 2)}`,
    value: 'exclusion_app',
  },
])

const scheduleFrequencyOptions = computed(() => [
  { text: t('once'), key: 'once' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
  { text: t('interval'), key: 'interval' },
])

const validationRulesForRemoteOffice = computed(() => {
  const rules = {}
  if (!(props.formData.endPointIds && props.formData.endPointIds.length > 0)) {
    rules.required = true
  }
  return rules
})

const validationRulesForComputers = computed(() => {
  const rules = {}
  if (!(props.formData.computerScopeRests && props.formData.computerScopeRests.length > 0)) {
    rules.required = true
  }
  return rules
})

const applicationTableHeight = computed(() => {
  const length = (props.formData.osApplicationIds || []).length
  return calculateTableHeight(length)
})

const computerTableHeigh = computed(() => {
  const length = (props.formData.endPointIds || []).length
  return calculateTableHeight(length)
})

const remoteOfficeTableHeigh = computed(() => {
  const length = (props.formData.computerScopeRests || []).length
  return calculateTableHeight(length)
})

function updateFormData(newData) {
  emit('update:formData', newData)
}

function changeAppSelection(newValue, preValue) {
  if (newValue !== preValue) {
    props.resetForm({
      ...props.formData,
      osApplicationIds: [],
      endPointIds: [],
    })
    if (
      props.formData &&
      props.formData.osApplicationIds &&
      props.formData.osApplicationIds.length
    ) {
      osApplicationSelectionRef.value?.refresh()
    }
    if (computerSelectionRef.value) {
      computerSelectionRef.value.refresh()
    }
  }
}

watch(
  () => props.formData.platform,
  (newValue, preValue) => {
    changeAppSelection(newValue, preValue)
  }
)

watch(
  () => props.formData.appSelectionType,
  (newValue, preValue) => {
    changeAppSelection(newValue, preValue)
  }
)

// ── TFS-40289: Duration pill on "Expires After" ──────────────────────────────
// APD stores expiry as a duration (`expireAfter` + `expireAfterTimeUnit`)
// rather than an absolute timestamp. The pill always reports whole days,
// floored, so an entry like "12 hours" renders 0 days while "10 days" → 10.
// See REQ-PDR-021_001.

const expiryPillDays = computed(() => {
  const value = Number(props.formData.expireAfter)
  if (!Number.isFinite(value) || value <= 0) return null
  const unit = props.formData.expireAfterTimeUnit
  if (unit === 'days') return Math.floor(value)
  if (unit === 'hours') return Math.floor(value / 24)
  // Unknown unit — be conservative and hide the pill.
  return null
})

// ──────────────────────────────────────────────────────────────────────────────
</script>

<style lang="less" scoped>
.custom-line-heigth {
  line-height: 20px !important;
}
</style>

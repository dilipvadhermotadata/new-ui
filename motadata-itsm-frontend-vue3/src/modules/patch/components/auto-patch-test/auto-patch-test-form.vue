<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size class="px-2">
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="display-name-input"
            v-model="patch.displayName"
            :label="tc('name')"
            rules="required|short_text"
            :placeholder="tc('name')"
          />
        </MCol>
      </MRow>

      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="patch-categories-picker"
            v-model="patch.patchCategories"
            rules="required"
            :label="`${t('patch_category')}`"
          >
            <PatchCategoryPicker v-model="patch.patchCategories" multiple />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem id="patch-severities-picker" :label="`${t('patch_severity')}`">
            <PatchSeverityPicker v-model="patch.patchSeverities" multiple />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="platform-picker"
            v-model="patch.platform"
            :placeholder="__tc('os_platform')"
            :label="__tc('os_platform')"
            rules="required"
          >
            <OsPlatformPicker v-model="patch.platform" as-input :disabled="patch.id" />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <MRow>
        <MCol :size="12">
          <FlotoFormItem id="app-selection-type-radio" :label="`${tc('application', 2)}`">
            <MRadioGroup v-model="patch.appSelectionType" as-button :options="appTypeOptions" />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <MRow v-if="patch.appSelectionType !== 'all_application'">
        <MCol :size="12" class="mb-3">
          <MRow :gutter="0">
            <MCol :size="12" class="target-container">
              <FlotoFormItem id="os-application-ids-input" :label="`${tc('application', 2)}`">
                <div
                  class="flex flex-1 flex-col min-h-0"
                  :style="{ height: `${applicationTableHeight}px` }"
                >
                  <OsApplicationSelectionComponent
                    ref="osApplicationSelectionRef"
                    v-model="patch.osApplicationIds"
                    :platform-name="patch.platform"
                    scrollable
                    class="custom-line-heigth"
                  />
                </div>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
      </MRow>

      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="computer-group-ids-picker"
            v-model="patch.computerGroupIds"
            :label="`${t('endpoint_group')}`"
            rules="required"
          >
            <ComputerGroupPicker
              v-model="patch.computerGroupIds"
              :additiona-params="{ admincall: false }"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <MRow>
        <MCol :size="12" class="mt-3">
          <h5>{{ __tc('configuration_setting', 2) }}</h5>
          <MDivider class="mt-0" />
        </MCol>
      </MRow>

      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="deployment-policy-id-picker"
            v-model="patch.deploymentPolicyId"
            :label="`${tc('deployment_policy')}`"
            rules="required"
          >
            <PatchDeploymentPicker v-model="patch.deploymentPolicyId" as-input searchable />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem id="notified-technicians-picker" :label="`${tc('notify_to')}`">
            <FlotoTechnicianPicker v-model="patch.notifiedTechnicians" multiple />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="expire-after-picker"
            v-model="patch.expireAfter"
            :label="tc('expires_after')"
            rules="min_value:0|max_value"
            :validation-label="tc('expires_after')"
          >
            <FlotoEstimatedTimePicker
              v-model="patch.expireAfter"
              :allowed-units="['hours', 'days']"
              v-model:time-unit="patch.expireAfterTimeUnit"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="auto-approve-after-days-input"
            v-model="patch.autoApproveAfterDays"
            :label="tc('auto_approve_after')"
            rules="min_value:0|max_value:100|required"
          >
            <MInputNumber v-model="patch.autoApproveAfterDays" :precision="0">
              <template #suffix>{{ tc('days', 2) }}</template>
            </MInputNumber>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="enable-retry-for-fail-switch"
            :label="`${tc('retry_failed_configuration')}`"
            v-model="patch.enableRetryForFail"
          >
            <MSwitch v-model:checked="patch.enableRetryForFail" size="small" />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="patch.enableRetryForFail" :size="6">
          <FlotoFormItem
            id="retry-count-input"
            v-model="patch.retryCount"
            rules="required|max_value:5|min_value:0"
            type="number"
            :precision="0"
            :label="`${tc('retry_count')}`"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PatchCategoryPicker from '@components/data-picker/patch-category-picker.vue'
import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'
import ComputerGroupPicker from '@components/data-picker/computer-group-picker.vue'
import PatchDeploymentPicker from '@components/data-picker/patch-deployment-picker.vue'
import OsPlatformPicker from '@components/data-picker/osplatform-picker.vue'
import OsApplicationSelectionComponent from '@components/os-application-selection-component/os-application-selection-component.vue'
import { calculateTableHeight } from '@utils/table'

defineOptions({ name: 'AutoPatchTestForm' })

const props = defineProps({
  patch: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t, tc, __tc } = useI18n()

const osApplicationSelectionRef = ref()

const appTypeOptions = computed(() => [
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

const applicationTableHeight = computed(() => {
  const length = (props.patch.osApplicationIds || []).length
  return calculateTableHeight(length)
})

function changeAppSelection(newValue, preValue) {
  if (newValue !== preValue) {
    props.resetForm({
      ...props.patch,
      osApplicationIds: [],
    })
    if (props.patch && props.patch.osApplicationIds && props.patch.osApplicationIds.length) {
      osApplicationSelectionRef.value && osApplicationSelectionRef.value?.refresh()
    }
  }
}

watch(
  () => props.patch.platform,
  (newValue, preValue) => {
    changeAppSelection(newValue, preValue)
  }
)

watch(
  () => props.patch.appSelectionType,
  (newValue, preValue) => {
    changeAppSelection(newValue, preValue)
  }
)
</script>

<style lang="less" scoped>
.custom-line-heigth {
  line-height: 20px !important;
}
</style>

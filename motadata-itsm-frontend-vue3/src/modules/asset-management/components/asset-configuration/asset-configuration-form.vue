<template>
  <FlotoContentLoader :loading="false">
    <FlotoForm ref="formRef" @submit="handleFormSubmitted">
      <MRow :gutter="0" class="pb-6">
        <MCol :size="12">
          <MRow :gutter="0" class="flex-1">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="display-name-input"
                    v-model="formValue.displayName"
                    auto-focus
                    :label="t('name')"
                    :placeholder="t('name')"
                    rules="required|short_text"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem id="install-after-time-picker" :label="`${t('install_after')}`">
                    <FlotoDatePicker
                      v-model="formValue.installAfterTime"
                      :min-date="Date.now()"
                      show-time
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem id="expire-time-picker" :label="`${t('expiry_date')}`">
                    <FlotoDatePicker
                      v-model="formValue.expireTime"
                      show-time
                      :min-date="Date.now()"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12" class="mt-3">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('usb_configuration', 2) }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol>
                  <FlotoFormItem
                    id="usb-config-input"
                    v-model="formValue.usbConfigItems"
                    :validation-label="t('usb_configuration')"
                    rules="required"
                  >
                    <UsbConfigSelectedItemList
                      ref="usbComponentSelectionRef"
                      v-model="formValue.usbConfigItems"
                      :disabled="disable"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="(formValue.usbConfigItems || []).length" :size="12" class="mt-2">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('endpoint', 2) }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
              <MRow :gutter="0">
                <MCol class="mx-2 my-4">
                  <div
                    class="flex flex-1 flex-col min-h-0"
                    :style="{ height: `${computerTableHeight}px` }"
                  >
                    <ComputerSelectionComponent
                      v-model="formValue.endPointIds"
                      :module-name="Constants.ASSET_CONFIGURATION"
                      scrollable
                      allow-bulk-action
                      selectable
                      item-label="endpoint"
                      :fetch-fn="fetchComputerFn"
                      :fetch-selected-item-fn="fetchSelectedComputerFn"
                      :disable-route="true"
                    />
                  </div>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12" class="mt-3">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('configuration_setting', 2) }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="4">
              <FlotoFormItem
                id="deployment-id-input"
                v-model="formValue.deploymentPolicyId"
                :label="tc('deployment_policy')"
                rules="required"
              >
                <DeploymentPolicyPicker v-model="formValue.deploymentPolicyId" as-input />
              </FlotoFormItem>
            </MCol>
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem id="notified-technicians-picker" :label="tc('notify_to')">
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
            <MCol :size="12"> </MCol>
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="enable-retry-for-fail-switch"
                    :label="`${t('retry_failed_configuration')}`"
                  >
                    <MSwitch
                      :checked="formValue.enableRetryForFail"
                      size="small"
                      @change="(val) => (formValue.enableRetryForFail = val)"
                    />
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
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import DeploymentPolicyPicker from '@/components/data-picker/deployment-policy-picker.vue'
import UsbConfigSelectedItemList from './usb-configuration/usb-config-selected-item-list.vue'
import ComputerSelectionComponent from '@/components/computer-selection-component/computer-selection-component.vue'
import { getAssetConfigurationComputersApi } from '../../api/asset-configuration-api.js'
import { calculateTableHeight } from '@/utils/table'
import { getDiscoveryAgentsApi } from '../../api/discovery-agents-api.js'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'

defineOptions({ name: 'AssetConfigurationForm' })

const { t, tc } = useI18n()
const props = defineProps({
  moduleName: { type: String, required: true },
  modelValue: { type: Object, default: () => ({}) },
  defaultValue: { type: Object, default: () => ({}) },
  withSubmit: { type: Boolean, default: true },
  disable: { type: Boolean, default: false },
  fetchFn: { type: Function, default: undefined },
})

const emit = defineEmits(['submit', 'update:modelValue'])

const formRef = ref(null)
const usbComponentSelectionRef = ref(null)
const usbConfiguration = ref(Object.assign({ ...props.defaultValue }, props.modelValue))

const formValue = computed({
  get() {
    if (props.withSubmit) {
      return usbConfiguration.value
    }
    return props.modelValue
  },
  set(value) {
    if (props.withSubmit) {
      usbConfiguration.value = value
    } else {
      emit('update:modelValue', value)
    }
  },
})

const computerTableHeight = computed(() => {
  const length = (formValue.value.endPointIds || []).length
  return calculateTableHeight(length)
})

const handleFormSubmitted = () => {
  emit('submit', formValue.value)
}

const submit = () => {
  formRef.value.submit()
}

const fetchComputerFn = (filters, searchCriterias, limit, offset) => {
  const criterias = CloneDeep(searchCriterias)
  const q = buildRelationalQualificationStructure(
    'id',
    'not_in',
    formValue.value.endPointIds || [],
    'long',
    'db'
  )
  criterias.quals.push(q)
  return getAssetConfigurationComputersApi(criterias, {}, limit, offset, {
    objectIds: formValue.value.usbConfigItems.map((usbConfigItem) => usbConfigItem.id),
  })
}

const fetchSelectedComputerFn = (filters, searchCriterias, limit, offset) => {
  const criterias = CloneDeep(searchCriterias)
  const q = buildFlatQualificationStructure([
    buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'),
  ])
  criterias.quals.push(q)
  return getDiscoveryAgentsApi(criterias, {}, limit, offset)
}

defineExpose({ submit })
</script>

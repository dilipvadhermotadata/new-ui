<template>
  <MRow class="flex flex-col flex-1">
    <MCol :size="12">
      <div v-if="isEditing">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol :size="3">
              <FlotoFormItem :label="`${t('purchase_date')}`">
                <FlotoDatePicker
                  v-model="formData.purchaseDate"
                  :max-date="formData.expiryDate"
                  :show-time="false"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="3">
              <FlotoFormItem :label="`${t('expiry_date')}`">
                <FlotoDatePicker v-model="formData.expiryDate" :show-time="false" end-of-day />
              </FlotoFormItem>
            </MCol>
            <MCol :size="3" class="-mt-1">
              <FlotoFormItem
                v-model="formData.cost"
                :label="`${tc('cost')}`"
                rules="numeric|min_value|max_value"
              >
                <MInputGroup compact class="input-group-container mb-2">
                  <MInputNumber v-model="formData.cost" :precision="0" :placeholder="t('cost')" />
                  <CurrencyPicker v-model="formData.currencyId" as-input :allow-clear="false" />
                </MInputGroup>
              </FlotoFormItem>
            </MCol>
            <MCol v-if="!hidePurchaseCount" :size="3">
              <FlotoFormItem
                v-model="formData.purchaseCount"
                :label="`${t('purchase_count')}`"
                :precision="0"
                :disabled="purchaseCountDisabled"
                type="number"
              />
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="3">
              <FlotoFormItem v-model="formData.version" :label="`${tc('version')}`" />
            </MCol>
            <MCol :size="9">
              <FlotoFormItem :label="`${t('license_key')}`">
                <FlotoTagsPicker
                  v-model="formData.licenseKeys"
                  :title="`${t('license_key')}`"
                  :auto-complete-search="false"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="3">
              <FlotoFormItem v-model="formData.locationId" :label="tc('location')">
                <FlotoLocationPicker v-model="formData.locationId" as-input />
              </FlotoFormItem>
            </MCol>
            <MCol :size="3">
              <FlotoFormItem v-model="formData.departmentId" :label="tc('department')">
                <FlotoDepartmentPicker v-model="formData.departmentId" as-input />
              </FlotoFormItem>
            </MCol>
            <MCol :size="3">
              <FlotoFormItem v-model="formData.vendorId" :label="tc('vendor')">
                <VendorPicker v-model="formData.vendorId" as-input />
              </FlotoFormItem>
            </MCol>
            <MCol v-if="enableMsp" :size="3">
              <FlotoFormItem v-model="formData.companyId" :label="tc('company')">
                <CompanyPicker v-model="formData.companyId" as-input />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <template #submit>
            <MDivider />
            <div class="text-right">
              <MButton type="submit" :loading="processing" class="mr-2">{{ t('update') }}</MButton>
              <MButton class="mr-2" variant="default" @click="cancelEditing">{{
                t('cancel')
              }}</MButton>
            </div>
          </template>
        </FlotoForm>
      </div>
      <LicenseInfoItem
        v-else
        :license-info="resource"
        :hide-purchase-count="hidePurchaseCount"
        :flat="flat"
        :disabled="disabled"
        :allow-edit="!flat"
        allow-delete
        @edit="isEditing = true"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import cloneDeep from 'lodash/cloneDeep'
import pick from 'lodash/pick'
import LicenseInfoItem from './license-info-item.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { useMspConfigComputed } from '@/state/msp-config'
import { licenseTypeSystemNameMap } from '../../helpers/license-type'

const EDITABLE_KEYS = [
  'purchaseDate',
  'expiryDate',
  'cost',
  'currencyId',
  'purchaseCount',
  'version',
  'licenseKeys',
  'locationId',
  'departmentId',
  'vendorId',
  'companyId',
]

defineOptions({ name: 'LicenseInfoTab' })

const props = defineProps({
  resource: { type: Object, required: true },
  updateApi: { type: Function, required: true },
  licenseType: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
  // Inside a card that already draws the frame (the V2 Overview).
  flat: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { enableMsp } = useMspConfigComputed()

const processing = ref(false)
const formData = ref(cloneDeep(pick(props.resource, EDITABLE_KEYS)))
const isEditing = ref(false)

// The V2 Overview card puts the edit action in its header.
defineExpose({ isEditing, startEditing: () => (isEditing.value = true) })

const hidePurchaseCount = computed(() => {
  const l = licenseTypeSystemNameMap
  return (
    [
      l.UNLIMITED_MACHINES,
      l.UNLIMITED_USERS,
      l.ENTERPRISE_SUBSCRIPTION,
      l.ENTERPRISE_PERPETUAL,
      l.ENTERPRISE_PERPETUAL,
      l.FREE_LICENSE,
    ].indexOf(props.licenseType.systemName) >= 0
  )
})

const purchaseCountDisabled = computed(() => {
  const l = licenseTypeSystemNameMap
  return (
    [l.SINGLE_MACHINE, l.NODE_LOCKED, l.SINGLE_USER, l.OEM].indexOf(props.licenseType.systemName) >=
    0
  )
})

function cancelEditing() {
  isEditing.value = false
  processing.value = false
  formData.value = cloneDeep(pick(props.resource, EDITABLE_KEYS))
}

function handleSubmit() {
  processing.value = true
  props
    .updateApi(formData.value)
    .then(() => {
      isEditing.value = false
    })
    .finally(() => (processing.value = false))
}
</script>

<template>
  <div class="flex flex-1 flex-col px-2">
    <MRow>
      <MCol :size="12" class="px-2">
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="name-input"
              v-model="formData.displayName"
              :placeholder="t('name')"
              :label="t('name')"
              rules="required|short_text"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="product-picker"
              v-model="formData.productId"
              :label="tc('product')"
              rules="required|nonzero"
            >
              <ProductPicker
                v-model="formData.productId"
                :disabled="Boolean(formData.id)"
                as-input
                :allow-clear="false"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="license-type-picker"
              v-model="formData.licenceTypeId"
              :label="`${t('license_type')}`"
              rules="required|nonzero"
            >
              <SoftwareLicenseTypePicker
                v-model="formData.licenceTypeId"
                mandatory
                :allow-clear="false"
                as-input
                @selected="handleSelectedSoftwareLicenseType"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <MCheckbox
              id="is-suite"
              v-model:checked="formData.isSuite"
              class="mb-2"
              :disabled="Boolean(formData.id)"
            >
              {{ tc('is_suite') }}
            </MCheckbox>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="managed-software-picker"
              v-model="formData.softwareAssetIds"
              :label="`${t('managed_software')}`"
              rules="required|nonzero"
            >
              <AssetSelectionComponent
                v-model="formData.softwareAssetIds"
                as-input
                :multiple="formData.isSuite"
                :module-name="constants.ASSET_SOFTWARE"
                :fetch-fn="fetchData"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6" class="mt-2">
            <MCheckbox id="ignore-verion-checkbox" v-model:checked="formData.ignoreVersion">
              {{ tc('ignore_version') }}
            </MCheckbox>
          </MCol>
        </MRow>

        <MRow>
          <MCol>
            <FlotoFormItem id="license-key-picker" class="mt-2" :label="`${t('license_key')}`">
              <FlotoTagsPicker
                v-model="formData.licenseKeys"
                :title="`${t('license_key')}`"
                :auto-complete-search="false"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol v-if="takePurchaseCount" :size="6">
            <FlotoFormItem
              id="purchase-count-input"
              v-model="formData.purchaseCount"
              :label="`${t('purchase_count')}`"
              :precision="0"
              :disabled="purchaseCountDisabled"
              type="number"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem id="purchase-date-picker" :label="`${t('purchase_date')}`">
              <FlotoDatePicker
                v-model="formData.purchaseDate"
                :max-date="formData.expiryDate"
                :show-time="false"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem id="expiry-date-picker" :label="`${t('expiry_date')}`">
              <FlotoDatePicker
                v-model="formData.expiryDate"
                :show-time="false"
                end-of-day
                :min-date="formData.purchaseDate"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-model="formData.cost"
              :label="tc('cost')"
              rules="min_value:1|max_value"
            >
              <MInputGroup compact class="input-group-container">
                <MInputNumber
                  id="cost-input"
                  v-model="formData.cost"
                  :precision="2"
                  :placeholder="t('cost')"
                />
                <CurrencyPicker v-model="formData.currencyId" :allow-clear="false" />
              </MInputGroup>
            </FlotoFormItem>
          </MCol>
          <MCol :size="6" class="mt-1">
            <FlotoFormItem
              id="version-input"
              v-model="formData.version"
              :label="tc('version')"
              rules="short_text"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="location-picker"
              v-model="formData.locationId"
              :label="tc('location')"
            >
              <FlotoLocationPicker v-model="formData.locationId" as-input />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="department-picker"
              v-model="formData.departmentId"
              :label="tc('department')"
            >
              <FlotoDepartmentPicker v-model="formData.departmentId" as-input />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem id="vendor-picker" v-model="formData.vendorId" :label="tc('vendor')">
              <VendorPicker v-model="formData.vendorId" as-input />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="enableMsp" :size="6">
            <FlotoFormItem id="company-picker" v-model="formData.companyId" :label="tc('company')">
              <CompanyPicker v-model="formData.companyId" as-input />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <FlotoFormItem
          id="description-input"
          v-model="formData.description"
          :placeholder="t('description')"
          :label="t('description')"
          :rows="5"
          type="textarea"
        />
        <div class="-mx-2">
          <FormConsumer
            v-if="customFields.length"
            v-model="fieldValueDetails"
            :module-name="constants.SOFTWARE_LICENSE"
            :form-fields="customFields"
            :avoid-default-value="Boolean(formData.id)"
            :with-submit="false"
          />
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed, watch, nextTick, onMounted } from 'vue'
import { useInitFormStores } from '@/composables/useInitFormStores'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import AssetSelectionComponent from './asset-selection-component.vue'
import SoftwareLicenseTypePicker from '@/components/data-picker/software-license-type-picker.vue'
import ProductPicker from '@/components/data-picker/product-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { useMspConfigComputed } from '@/state/msp-config'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { searchSoftwareAssetsSoftwareLicenseApi } from '@/modules/asset/asset-api'
import { getSoftwareLicenseTypeApi } from '@/modules/asset-management/api/software-license-type-api'
import { useFormComputed } from '@/state/form/helpers'
import FormConsumer from '@/components/form-consumer.vue'

defineOptions({ name: 'SoftwareLicenseForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t, tc } = useI18n()
const { software_licenseForm } = useFormComputed()
const initFormStores = useInitFormStores()
const { enableMsp } = useMspConfigComputed()

const takePurchaseCount = defineModel('takePurchaseCount', { type: Boolean, default: false })
const purchaseCountDisabled = defineModel('purchaseCountDisabled', {
  type: Boolean,
  default: false,
})

const customFields = computed(() =>
  software_licenseForm && software_licenseForm.value ? software_licenseForm.value.fields : []
)

// Mirrors Vue 2: loaded items keep top-level copies of custom values that win on save, so
// sync them too. In-place instead of resetForm to avoid the Managed Software reload (Bug 40130).
const fieldValueDetails = computed({
  get: () => props.formData.fieldValueDetails,
  set: (value) => {
    const formData = props.formData
    formData.fieldValueDetails = value
    Object.keys(value || {}).forEach((key) => {
      if (key in formData) formData[key] = value[key]
    })
  },
})

watch(
  () => props.formData.isSuite,
  () => {
    nextTick(() => {
      props.resetForm({
        ...props.formData,
        softwareAssetIds: [],
      })
    })
  }
)

// Ensure Purchase Count visibility on edit by initializing from existing licenceTypeId
onMounted(async () => {
  await initFormStores(constants.SOFTWARE_LICENSE)
  const id = props.formData && props.formData.licenceTypeId
  if (id) {
    getLicenseType(id)
  }
})

const fetchData = (_, criterias, limit, offset) => {
  return searchSoftwareAssetsSoftwareLicenseApi(criterias, limit, offset)
}

const getLicenseType = (id) => {
  getSoftwareLicenseTypeApi(id).then((data) => {
    handleSelectedSoftwareLicenseType(data)
  })
}

const handleSelectedSoftwareLicenseType = (item) => {
  if (
    [
      'Single Machine',
      'Multiple Machines',
      'Node Locked',
      'Single User',
      'Volume Users',
      'OEM',
    ].indexOf(item.name) >= 0
  ) {
    purchaseCountDisabled.value = false
    takePurchaseCount.value = true
    if (['Single Machine', 'Node Locked', 'Single User', 'OEM'].indexOf(item.name) >= 0) {
      nextTick(() => {
        purchaseCountDisabled.value = true
        props.resetForm({
          ...props.formData,
          purchaseCount: 1,
        })
      })
    }
  } else {
    takePurchaseCount.value = false
    purchaseCountDisabled.value = false
    nextTick(() => {
      props.resetForm({
        ...props.formData,
        purchaseCount: 0,
      })
    })
  }
}
</script>

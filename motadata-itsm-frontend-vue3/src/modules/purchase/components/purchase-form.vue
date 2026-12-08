<template>
  <FlotoContentLoader :loading="purchaseLoading" skeleton="form">
    <FlotoForm ref="formRef" @submit="handleFormSubmitted">
      <MRow :gutter="0">
        <MCol :size="12">
          <MRow :gutter="0" class="flex-1">
            <MCol v-if="!Boolean(formValue.id)" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    :label="tc('requester')"
                    v-model="formValue.requesterId"
                    rules="required|nonzero"
                  >
                    <FlotoTechnicianPicker
                      v-model="formValue.requesterId"
                      as-input
                      mandatory-selection
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.displayName"
                    :label="t('name')"
                    :placeholder="t('name')"
                    rules="required|short_text"
                    auto-focus
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.orderNumber"
                    :label="`${t('order_number')}`"
                    :placeholder="`${t('order_number')}`"
                    rules="max:100"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    :label="`${tc('required_by')}`"
                    rules="required|nonzero"
                    v-model="formValue.requiredByTime"
                  >
                    <FlotoDatePicker
                      v-model="formValue.requiredByTime"
                      :min-date="Moment().endOf('day').unix() * 1000"
                      :show-time="false"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <div :style="{ position: 'relative' }">
                    <ProductCatalogListDrawer
                      :style="
                        isRtl
                          ? { position: 'absolute', left: '0', zIndex: '9' }
                          : { position: 'absolute', right: '0', zIndex: '9' }
                      "
                    />
                    <VendorDrawer
                      v-if="canManageCatalogs"
                      :style="
                        isRtl
                          ? { position: 'absolute', left: '2rem', zIndex: '9' }
                          : { position: 'absolute', right: '2rem', zIndex: '9' }
                      "
                      @refresh="handleVendorCreated"
                    />
                    <FlotoFormItem
                      :label="`${tc('vendor')}`"
                      rules="required|nonzero"
                      v-model="formValue.vendorId"
                    >
                      <VendorPicker
                        :key="vendorPickerKey"
                        v-model="formValue.vendorId"
                        allow-clear
                        as-input
                        @selected="($event) => (selectedVendor = $event)"
                      />
                      <span v-if="selectedVendor" class="text-neutral-light">
                        <template v-if="selectedVendor.email">
                          <span class="md-text-xs"> {{ tc('email') }}: </span>
                          <span class="text-primary">
                            {{ selectedVendor.email }}
                          </span>
                        </template>
                        <template v-if="selectedVendor.contactNo">
                          <span class="md-text-xs"> {{ tc('contact_no') }}: </span>
                          <span class="text-primary ltr-value">
                            {{ selectedVendor.contactNo }}
                          </span>
                        </template>
                      </span>
                    </FlotoFormItem>
                  </div>
                </MCol>
              </MRow>
            </MCol>
            <MCol>
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    :label="`${tc('currency')}`"
                    rules="required"
                    v-model="formValue.currencyId"
                  >
                    <CurrencyPicker
                      v-model="formValue.currencyId"
                      :allow-clear="false"
                      @change="handleCurrencyChange"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <FlotoFormItem
                class="mt-2"
                :validation-label="`${tc('order_item', 2)}`"
                rules="required"
                v-model="formValue.itemList"
              >
                <OrderItemSection
                  v-model="formValue"
                  :allowed-max-item="100"
                  :custom-form-fields="availablePriceField"
                  :vendor-id="formValue.vendorId"
                  :hidden-columns="['remainingQuantity', 'receivedQuantity', 'assetTypeId']"
                />
              </FlotoFormItem>
            </MCol>
            <MDivider v-if="(formValue.itemList || []).length > 0" class="mt-0 mb-2" />
            <MCol :size="6" class="mt-2">
              <MRow :gutter="0">
                <MCol class="mx-2 flex justify-between">
                  <h5 class="text-neutral-light">
                    {{ t('shipping_address') }}
                  </h5>
                  <div>
                    <AddressDrawer @selected="handleAddAddress($event, 'shipping')" />
                  </div>
                </MCol>
                <MDivider class="mt-0 mb-2" />
              </MRow>
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <AddressForm
                    :model-value="formValue.shippingAddress"
                    type="shipping"
                    :mandatory-fields="['street', 'city', 'state', 'country']"
                    @update:modelValue="
                      (val) => {
                        formValue.value = {
                          ...formValue.value,
                          shippingAddress: val,
                          ...(formValue.value.copyToBilling ? { billingAddress: val } : {}),
                        }
                      }
                    "
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="6" class="mt-2">
              <MRow :gutter="0">
                <MCol class="ml-2 flex justify-between">
                  <h5 class="text-neutral-light flex justify-between cursor-pointer items-center">
                    {{ t('billing_address') }}
                    <!-- <FlotoFormItem :style="{ margin: 0, padding: 0}"> -->
                    <MCheckbox v-model:checked="formValue.copyToBilling" class="!mx-3">
                      <span class="md-text-sm font-light">
                        {{ tc('same_as_shipping') }}
                      </span>
                    </MCheckbox>
                    <!-- </FlotoFormItem> -->
                  </h5>
                  <div v-if="!formValue.copyToBilling">
                    <AddressDrawer @selected="handleAddAddress($event, 'billing')" />
                  </div>
                </MCol>
                <MDivider class="mt-0 mb-2" />
              </MRow>
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <AddressForm
                    :model-value="formValue.billingAddress"
                    type="billing"
                    :mandatory-fields="['street', 'city', 'state', 'country']"
                    @update:modelValue="
                      (val) => {
                        formValue.value = {
                          ...formValue.value,
                          billingAddress: val,
                        }
                      }
                    "
                  />
                </MCol>
              </MRow>
            </MCol>
          </MRow>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem :label="tc('description')" v-model="formValue.description">
                  <FlotoRichEditor
                    v-model="formValue.description"
                    :affix-toolbar="false"
                    :min-rows="8"
                    :placeholder="tc('description')"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  v-model="formValue.terms"
                  rules="description"
                  :label="`${tc('terms')}`"
                  :rows="3"
                  :placeholder="t('terms')"
                  type="textarea"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="!Boolean(formValue.id)" :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem :label="tc('owner')">
                  <FlotoTechnicianPicker
                    v-model="formValue.technicianId"
                    as-input
                    mandatory-selection
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="!Boolean(formValue.id)" :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem :label="tc('cost_center')">
                  <CostCenterPicker v-model="formValue.costCenter" as-input />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="!Boolean(formValue.id)" :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem :label="tc('gl_code')">
                  <GlCodePicker v-model="formValue.glCode" as-input />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="!Boolean(formValue.id)" :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem :label="tc('tag', 2)">
                  <FlotoTagsPicker v-model="formValue.tags" />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="regularCustomFields.length > 0 && !Boolean(formValue.id)" :size="12">
            <MRow :gutter="0">
              <FormConsumer
                v-if="regularCustomFields.length > 0"
                v-model="formValue.fieldValueDetails"
                :form-fields="regularCustomFields"
                :avoid-default-value="Boolean(formValue.id)"
                :with-submit="false"
              />
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem :label="tc('attachment', 2)">
                  <FlotoAttachment v-model="formValue.fileAttachments" />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow>
              <MCol class="mx-2" :size="6">
                <FlotoFormItem :label="`${t('print_template')}`">
                  <PrintTemplatePicker
                    v-model="formValue.printTemplateId"
                    mandatory
                    as-input
                    :module-name="Constants.PURCHASE"
                    :allow-clear="false"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <SigningAuthorityMapping
                  v-model="formValue.signingAuthorities"
                  :module-name="moduleName"
                />
              </MCol>
            </MRow>
          </MCol>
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
import { ref, reactive, computed, watch, onMounted } from 'vue'
import Moment from 'moment'
import { useAuthComputed } from '@/state/auth/helpers'
import { useLicenseComputed } from '@/state/license'
import { useFormComputed } from '@/state/form/helpers'
import { useInitFormStores } from '@/composables/useInitFormStores'
import FormConsumer from '@/components/form-consumer.vue'
import { usePreferenceComputed } from '@/state/preference'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import AddressForm from '@/components/address-form.vue'
import CostCenterPicker from '@/components/data-picker/cost-center-picker.vue'
import GlCodePicker from '@/components/data-picker/gl-code-picker.vue'
import OrderItemSection from './form-components/order-item-section.vue'
import { calculateTotal } from '../helpers/utils'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import PrintTemplatePicker from '@/components/data-picker/print-template-picker.vue'
import AddressDrawer from '@/modules/purchase/components/address-drawer.vue'
import SigningAuthorityMapping from '../components/signing-authority-mapping.vue'
import ProductCatalogListDrawer from '../components/product-catalog-list-drawer.vue'
import VendorDrawer from '@/components/item-creation-forms/vendor-drawer.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'

defineOptions({
  name: 'PurchaseForm',
})

// Props
const props = defineProps({
  useTemplate: { type: Boolean, default: false },
  withSubmit: { type: Boolean, default: true },
  defaultValue: {
    type: Object,
    default: () => ({}),
  },
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'update:value', 'change', 'submit'])

// Composables
const { t, tc } = useI18n()
const { purchaseLoading, isRtl } = useAuthComputed()
const licenseComputed = useLicenseComputed()
const preferenceComputed = usePreferenceComputed()
const formComputed = useFormComputed()
const initFormStores = useInitFormStores()

// Refs
const formRef = ref(null)
const moduleName = ref(Constants.PURCHASE)
const purchase = reactive({ ...props.defaultValue, ...props.modelValue })
const selectedVendor = ref(null)
const billingAddressKey = ref(1)
const vendorPickerKey = ref(1)

const canManageCatalogs = computed(
  () => (preferenceComputed.myAllowedModules?.value || []).indexOf('admin.asset_catalogs') >= 0
)

const handleVendorCreated = (created) => {
  vendorPickerKey.value += 1
  if (created?.id) {
    formValue.value = { ...formValue.value, vendorId: created.id }
  }
}

// Computed properties
const formValue = computed({
  get() {
    if (props.withSubmit) {
      return purchase
    }
    return props.modelValue
  },
  set(value) {
    if (props.withSubmit) {
      Object.assign(purchase, {
        ...value,
        ...((value.itemList || []).length ? calculateTotal(value, availablePriceField.value) : {}),
      })
      emit('change', purchase)
    } else {
      const nextVal = {
        ...value,
        ...((value.itemList || []).length ? calculateTotal(value, availablePriceField.value) : {}),
      }
      emit('update:modelValue', nextVal)
      emit('change', nextVal)
    }
  },
})

const customFormFields = computed(() => {
  return formComputed[`${moduleName.value}Fields`]({
    exclude: [...(props.useTemplate ? [] : ['template'])],
  })
})

const priceCustomFields = computed(() => {
  if (purchase.id) {
    return customFormFields.value.filter((f) => f.attributes.costField === 'true')
  }
  return customFormFields.value.filter((f) => f.attributes.costField === 'true' && !f.hidden)
})

const availablePriceField = computed(() => {
  if (purchase.id) {
    const fieldValueDetails = purchase.fieldValueDetails || {}
    return priceCustomFields.value.filter((f) => {
      if (f.hidden) {
        return fieldValueDetails[f.id]
      }
      return f
    })
  }
  return priceCustomFields.value
})

const regularCustomFields = computed(() => {
  return customFormFields.value.filter(
    (f) => !f.attributes.costField || f.attributes.costField === 'false'
  )
})

// Watchers
watch(
  () => formValue.value.vendorId,
  (vendorId) => {
    if (!vendorId) {
      selectedVendor.value = null
    }
    formValue.value = {
      ...formValue.value,
      itemList: [],
    }
  }
)

watch(
  () => formValue.value.copyToBilling,
  (newValue) => {
    if (newValue) {
      formValue.value = {
        ...formValue.value,
        billingAddress: formValue.value.shippingAddress,
      }
    } else {
      const billing = Object.assign({}, { ...formValue.value.billingAddress })
      formValue.value = {
        ...formValue.value,
        shippingAddress: { ...formValue.value.shippingAddress },
        billingAddress: billing,
      }
    }
  },
  { immediate: true }
)

// Methods
const handleFormSubmitted = () => {
  const requestedData = { ...formValue.value }
  // delete following property
  delete requestedData.invoiceReceived
  delete requestedData.paymentStatus
  // delete spread custom field values
  Object.keys(requestedData).forEach((paramName) => {
    if (/^\d+$/.test(paramName)) {
      delete requestedData[paramName]
    }
  })
  // delete on update
  if (requestedData.id) {
    delete requestedData.requesterId
    delete requestedData.technicianId
    delete requestedData.costCenter
    delete requestedData.glCode
    delete requestedData.tags
  }
  emit('submit', {
    ...requestedData,
  })
}

const submit = () => {
  formRef.value?.submit()
}

const handleCurrencyChange = () => {
  formValue.value = {
    ...formValue.value,
  }
}

const handleAddAddress = (selectedItems, type) => {
  if (selectedItems) {
    const addressData = {
      city: selectedItems.city,
      country: selectedItems.country,
      landmark: selectedItems.landmark,
      state: selectedItems.state,
      pinCode: selectedItems.zipCode,
      street: selectedItems.streetLine,
    }
    if (type === 'shipping') {
      formValue.value = {
        ...formValue.value,
        shippingAddress: addressData,
        billingAddress: formValue.value.copyToBilling
          ? addressData
          : formValue.value.billingAddress,
      }
    } else if (type === 'billing') {
      formValue.value = {
        ...formValue.value,
        billingAddress: addressData,
      }
    }
  }
}

onMounted(async () => {
  await initFormStores(Constants.PURCHASE)
})
// Expose methods for parent component
defineExpose({
  submit,
})
</script>

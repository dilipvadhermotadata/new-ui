<template>
  <FlotoForm ref="formRef" @submit="handleFormSubmitted">
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow :gutter="0" class="flex-1">
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <h5>{{ t('movement_type') }} - {{ tc(formValue.movementType) }}</h5>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow>
              <MCol class="mx-2" :size="6">
                <FlotoFormItem
                  id="requester-id-picker"
                  v-model="formValue.requesterId"
                  :label="tc('requester')"
                  :placeholder="tc('requester')"
                  rules="required"
                >
                  <FlotoRequesterPicker
                    v-model="formValue.requesterId"
                    as-input
                    :disabled="formValue.id ? true : false"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <!-- Location/Department grouped mandatory section — Asset Transfer only (TFS-40794) -->
          <MCol v-if="movement.movementType === 'asset_transfer'" :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <div
                  class="location-department-group border border-solid rounded border-neutral-lighter px-3 pt-2 pb-1"
                >
                  <div class="location-department-group__header mb-3">
                    <span class="font-medium">
                      {{ t('location_department') }}
                    </span>
                    <span class="required-form-item" />
                    <div class="location-department-group__hint text-neutral-light text-xs mt-1">
                      {{ t('location_department_hint') }}
                    </div>
                  </div>
                  <MRow :gutter="0">
                    <MCol :size="6">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            id="from-location-picker"
                            v-model="formValue.fromLocation"
                            :label="t('from_location')"
                            :placeholder="t('from_location')"
                          >
                            <FlotoLocationPicker v-model="formValue.fromLocation" as-input />
                          </FlotoFormItem>
                        </MCol>
                      </MRow>
                    </MCol>
                    <MCol :size="6">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            id="to-location-picker"
                            v-model="formValue.toLocation"
                            :label="t('to_location')"
                            :placeholder="t('to_return_location')"
                          >
                            <FlotoLocationPicker v-model="formValue.toLocation" as-input />
                          </FlotoFormItem>
                        </MCol>
                      </MRow>
                    </MCol>
                    <MCol :size="6">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            id="from-department-picker"
                            :label="t('from_department')"
                            :placeholder="t('from_department')"
                          >
                            <FlotoDepartmentPicker v-model="formValue.fromDepartment" as-input />
                          </FlotoFormItem>
                        </MCol>
                      </MRow>
                    </MCol>
                    <MCol :size="6">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            id="to-department-picker"
                            :label="t('to_department')"
                            :placeholder="t('to_department')"
                          >
                            <FlotoDepartmentPicker v-model="formValue.toDepartment" as-input />
                          </FlotoFormItem>
                        </MCol>
                      </MRow>
                    </MCol>
                  </MRow>
                </div>
                <FlotoFormItem
                  id="location-department-group-validator"
                  ref="locationDepartmentValidatorRef"
                  :model-value="locationDepartmentGroupValue"
                  :validation-label="locationDepartmentValidationLabel"
                  :label-col="{ span: 0 }"
                  :wrapper-col="{ span: 24 }"
                  rules="required"
                  class="location-department-group__validator !mb-0 !mt-1"
                >
                  <span />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <!-- Location fields for Send to Repair / Return From Repair (unchanged) -->
          <template v-else>
            <MCol :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="from-location-picker"
                    v-model="formValue.fromLocation"
                    :label="
                      movement.movementType === 'return_from_repair'
                        ? t('from_location_from_repair')
                        : t('from_location')
                    "
                    :placeholder="t('from_location')"
                    :rules="{
                      required: ['send_to_repair'].indexOf(movement.movementType) >= 0,
                    }"
                  >
                    <FlotoLocationPicker
                      v-model="formValue.fromLocation"
                      as-input
                      :disabled="
                        movement.movementType === 'send_to_repair' && formValue.id ? true : false
                      "
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="to-location-picker"
                    v-model="formValue.toLocation"
                    :label="
                      movement.movementType === 'send_to_repair'
                        ? t('to_location_to_repair')
                        : t('to_location')
                    "
                    :placeholder="t('to_return_location')"
                    :rules="{
                      required: ['return_from_repair'].indexOf(movement.movementType) >= 0,
                    }"
                  >
                    <FlotoLocationPicker
                      v-model="formValue.toLocation"
                      as-input
                      :disabled="
                        movement.movementType === 'return_from_repair' && formValue.id
                          ? true
                          : false
                      "
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
          </template>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="reference-number-input"
                  v-model="formValue.referenceNumber"
                  rules="max:100"
                  :label="t('reference_number')"
                  :placeholder="t('reference_number')"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="movement-date-picker"
                  v-model="formValue.movementDate"
                  :label="t('movement_date')"
                  :placeholder="t('movement_date')"
                  rules="required"
                >
                  <FlotoDatePicker v-model="formValue.movementDate" :min-date="Date.now()" />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="returnable-type-picker"
                  v-model="formValue.returnableType"
                  :label="`${tc('returnable_type')}`"
                  rules="required"
                  :placeholder="`${tc('returnable_type')}`"
                >
                  <AssetMovementReturnableTypePicker
                    v-model="formValue.returnableType"
                    :type="movement.movementType"
                    as-input
                    searchable
                    :placeholder="`${tc('returnable_type')}`"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol
            v-if="
              ['send_to_repair', 'asset_transfer'].indexOf(movement.movementType) >= 0 &&
              ['temporary_transfer', 'returnable'].indexOf(formValue.returnableType) >= 0
            "
            :size="6"
          >
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="expected-date-picker"
                  v-model="formValue.expectedDate"
                  :label="`${tc('expected_return_date')}`"
                  :placeholder="`${tc('expected_return_date')}`"
                  :rules="{ required: true }"
                >
                  <FlotoDatePicker
                    v-model="formValue.expectedDate"
                    :min-date="formValue.movementDate"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="asset-type-picker"
                  v-model="formValue.assetType"
                  :label="`${tc('asset_type')}`"
                  rules="required"
                >
                  <FlotoDropdownPicker
                    v-model="formValue.assetType"
                    :disabled="formValue.id ? true : false"
                    as-input
                    searchable
                    :placeholder="`${tc('asset_type')}`"
                    :options="assetTypeOptionsList"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="remark-picker"
                  v-model="formValue.remark"
                  rules="max:255"
                  :label="`${tc('remark', 2)}`"
                  :placeholder="`${tc('remark', 2)}`"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="file-attachments-input"
                  :label="`${tc('attachment', 2)}`"
                  :placeholder="`${tc('attachment', 2)}`"
                >
                  <FlotoAttachment v-model="formValue.fileAttachments" />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="movement.movementType !== 'asset_transfer'" :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <div :style="{ position: 'relative' }">
                  <VendorDrawer
                    v-if="!formValue.id"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', zIndex: '9' }
                        : { position: 'absolute', right: '0', zIndex: '9' }
                    "
                    @refresh="vendorRenderCount = vendorRenderCount + 1"
                  />
                  <FlotoFormItem
                    id="vendor-id-pikcer"
                    v-model="formValue.vendorId"
                    :label="`${tc('vendor')}`"
                    :placeholder="`${tc('vendor')}`"
                    rules="required|nonzero"
                  >
                    <VendorPicker
                      v-model="formValue.vendorId"
                      :disabled="formValue.id ? true : false"
                      :allow-clear="false"
                      as-input
                      @selected="handleSelectedVendor"
                    />
                  </FlotoFormItem>
                </div>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="email-input"
                  v-model="formValue.email"
                  :label="`${tc('email')}`"
                  :placeholder="`${tc('email')}`"
                  rules="email"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="contact-no-input"
                  v-model="formValue.contactNo"
                  class="ltr-field"
                  rules="new_contact_number"
                  :label="`${tc('contact_no')}`"
                  :placeholder="`${tc('contact_no')}`"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12" class="mt-2">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <h5 class="text-neutral-light">
                  {{ t('dispatch_address') }}
                </h5>
              </MCol>
              <MDivider class="mt-0 mb-2" />
            </MRow>
            <MRow :gutter="0">
              <MCol class="mx-2">
                <AddressForm v-model="formValue.address" />
              </MCol>
            </MRow>
          </MCol>
          <template v-if="formValue.assetType">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('asset_details', 2) }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="target-container">
                  <FlotoFormItem
                    id="asset-ids-input"
                    v-model="formValue.assetIds"
                    :label="tc('asset_details', 2)"
                    rules="required"
                  >
                    <div class="flex flex-1 flex-col min-h-0">
                      <AssetSelectionComponent
                        v-model="formValue.assetIds"
                        scrollable
                        :asset-type="formValue.assetType"
                        :hidden-columns="hiddenColumns"
                        :type="movement.type"
                        :movement="movement"
                      />
                    </div>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
          </template>

          <!-- Additional Details Section for Custom Fields Start -->
          <MCol v-if="customFields.length" :size="12" class="mt-2">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <h5 class="text-neutral-light">
                  {{ t('additional_details') }}
                </h5>
              </MCol>
              <MDivider class="mt-0 mb-2" />
            </MRow>
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FormConsumer
                  :model-value="formValue.fieldValueDetails"
                  :module-name="Constants.ASSET_MOVEMENT"
                  :form-fields="customFields"
                  :avoid-default-value="Boolean(formValue.id)"
                  :with-submit="false"
                  :disabled="disabled"
                  @change="handleFieldValueDetailsChange"
                />
              </MCol>
            </MRow>
          </MCol>
          <!-- Additional Details Section for Custom Fields End -->
        </MRow>
      </MCol>
    </MRow>
    <MDivider />
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import AddressForm from '@/components/address-form.vue'
import AssetMovementReturnableTypePicker from '@/components/data-picker/asset-movement-returnable-time-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import { useAuthComputed } from '@/state/auth/helpers'
import FormConsumer from '@/components/form-consumer.vue'
import VendorDrawer from '@/components/item-creation-forms/vendor-drawer.vue'
import { assetTypeOptions } from '@/modules/asset-management/helpers/option-map'
import AssetSelectionComponent from './asset-selection-component.vue'
import Constants from '@/constants'

defineOptions({
  name: 'AssetMovementForm',
})

const props = defineProps({
  hiddenColumns: {
    type: Array,
    default() {
      return []
    },
  },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  processing: { type: Boolean, default: false },
  withSubmit: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['submit', 'change'])

// Composables
const { t, tc } = useI18n()
const { asset_movementForm } = useFormComputed()

// Data
const assetTypeOptionsList = assetTypeOptions()
const { isRtl } = useAuthComputed()
const vendorRenderCount = ref(1)
const movement = ref({ ...props.defaultValue })
const formRef = ref(null)
const locationDepartmentValidatorRef = ref(null)

// Computed properties
const formValue = computed({
  get() {
    if (props.withSubmit) {
      return movement.value
    }
    return props.defaultValue
  },
  set(value) {
    if (props.withSubmit) {
      movement.value = value
    } else {
      emit('change', value)
    }
  },
})

const locationDepartmentGroupValue = computed(() => {
  const { fromLocation, toLocation, fromDepartment, toDepartment } = formValue.value || {}
  // From/To must be filled together — pair is valid only when both empty or both filled
  const locationPairComplete = Boolean(fromLocation) === Boolean(toLocation)
  const departmentPairComplete = Boolean(fromDepartment) === Boolean(toDepartment)
  const hasAny = fromLocation || toLocation || fromDepartment || toDepartment
  return hasAny && locationPairComplete && departmentPairComplete ? 'filled' : ''
})

// Message reflects the specific missing counterpart, e.g. "To Location is required"
const locationDepartmentValidationLabel = computed(() => {
  const { fromLocation, toLocation, fromDepartment, toDepartment } = formValue.value || {}
  if (fromLocation && !toLocation) return t('to_location')
  if (toLocation && !fromLocation) return t('from_location')
  if (fromDepartment && !toDepartment) return t('to_department')
  if (toDepartment && !fromDepartment) return t('from_department')
  return t('location_or_department')
})

// Re-validate the group whenever any From/To field changes so the message updates live
watch(
  () => {
    const { fromLocation, toLocation, fromDepartment, toDepartment } = formValue.value || {}
    return [fromLocation, toLocation, fromDepartment, toDepartment]
  },
  async () => {
    await nextTick()
    locationDepartmentValidatorRef.value?.validate()
  }
)

// Read through a computed so a custom-field keystroke doesn't rebuild the field list.
const movementType = computed(() => movement.value.movementType)
const customFields = computed(() => {
  const allFields = (asset_movementForm.value || {}).fields || []
  return allFields.filter(
    (f) =>
      f.moduleName === Constants.ASSET_MOVEMENT &&
      f.attributes &&
      ((f.attributes || {}).movementType || []).indexOf(movementType.value) >= 0
  )
})

// Methods
const handleFieldValueDetailsChange = (value) => {
  formValue.value = {
    ...formValue.value,
    fieldValueDetails: {
      ...formValue.value.fieldValueDetails,
      ...value,
    },
    ...value,
  }
}

const handleSelectedVendor = (vendor) => {
  formValue.value = {
    ...formValue.value,
    email: vendor.email,
    contactNo: vendor.contactNo,
  }
}

const handleFormSubmitted = () => {
  emit('submit', movement.value)
}

const submit = () => {
  formRef.value.submit()
}

// Expose methods for parent component access
defineExpose({
  submit,
})
</script>

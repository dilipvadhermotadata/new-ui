<template>
  <FlotoDrawerForm :open="showForm" @submit="handleFormSubmit" @cancel="showForm = false">
    <template v-slot:header>
      {{ t('edit') }}
      <template v-if="selectedIds.length > 1">
        {{ tc(moduleName, 2) }}
      </template>
      <template v-else>{{ tc(moduleName) }}</template>
    </template>
    <MRow>
      <MCol :size="4">
        <FlotoFormItem v-if="moduleName === Constants.CMDB" :label="tc('ci_type')">
          <FlotoCITypePicker
            :model-value="formData.ciTypeId"
            :available-asset-type="getAssetTypeSystemName[moduleName]"
            as-input
            @update:model-value="toggleField($event || undefined, 'ciTypeId')"
          />
        </FlotoFormItem>
        <FlotoFormItem v-else :label="tc('asset_type')">
          <FlotoAssetTypePicker
            :model-value="formData.assetTypeId"
            :available-asset-type="getAssetTypeSystemName[moduleName]"
            as-input
            @update:model-value="toggleField($event || undefined, 'assetTypeId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem v-if="moduleName === Constants.CMDB" :label="tc('ci_group')">
          <AssetGroupPicker
            :module-name="Constants.CMDB"
            :model-value="formData.ciGroupId"
            as-input
            @update:model-value="toggleField($event || undefined, 'ciGroupId')"
          />
        </FlotoFormItem>
        <FlotoFormItem v-else :label="tc('asset_group')">
          <AssetGroupPicker
            :model-value="formData.assetGroupId"
            as-input
            @update:model-value="toggleField($event || undefined, 'assetGroupId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="t('impact')">
          <FlotoImpactPicker
            :model-value="formData.impactId"
            as-input
            @update:model-value="toggleField($event || undefined, 'impactId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="tc('status')">
          <FlotoStatusPicker
            v-if="moduleName === Constants.CMDB"
            :model-value="formData.ciStatusId"
            :module-name="Constants.CMDB"
            as-input
            @update:model-value="toggleField($event || undefined, 'ciStatusId')"
          />
          <FlotoStatusPicker
            v-else
            :model-value="formData.statusId"
            :module-name="Constants.ASSET"
            as-input
            @update:model-value="toggleField($event || undefined, 'statusId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="tc('product')">
          <ProductPicker
            :model-value="formData.productId"
            as-input
            @update:model-value="toggleField($event || undefined, 'productId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="tc('vendor')">
          <VendorPicker
            :model-value="formData.vendorId"
            as-input
            @update:model-value="toggleField($event || undefined, 'vendorId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="tc('department')">
          <FlotoDepartmentPicker
            :model-value="formData.assignedDepartmentId"
            as-input
            :module-name="moduleName"
            @update:model-value="toggleField($event || undefined, 'assignedDepartmentId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="enableMsp" :size="4">
        <FlotoFormItem id="company-id-picker" :label="tc('company')">
          <CompanyPicker
            :model-value="formData.companyId"
            as-input
            @update:model-value="toggleField($event || undefined, 'companyId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="moduleName !== Constants.ASSET_SOFTWARE" :size="4">
        <FlotoFormItem :label="tc('location')">
          <FlotoLocationPicker
            :model-value="formData.locationId"
            :module-name="moduleName"
            @update:model-value="toggleField($event || undefined, 'locationId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="`${t('business_service')}`">
          <FlotoBusinessServicePicker
            :model-value="formData.businessServiceId"
            as-input
            @update:model-value="toggleField($event || undefined, 'businessServiceId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="`${t('managed_by_group')}`">
          <FlotoTechnicianGroupPicker
            :model-value="formData.managedByGroupId"
            as-input
            @update:model-value="toggleField($event, 'managedByGroupId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="t('managed_by')">
          <FlotoTechnicianPicker
            :model-value="formData.managedById"
            change-technician-on-group-change
            :group-id="formData.managedByGroupId"
            as-input
            @update:model-value="toggleField($event, 'managedById')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="moduleName !== Constants.ASSET_SOFTWARE" :size="4">
        <FlotoFormItem :label="t('used_by')">
          <FlotoRequesterPicker
            :model-value="formData.assignedUserIds"
            as-input
            multiple
            @update:model-value="toggleField($event, 'assignedUserIds')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="moduleName === Constants.ASSET_SOFTWARE" :size="4">
        <FlotoFormItem :label="tc('software_type')">
          <SoftwareTypePicker
            :model-value="formData.swTypeId"
            as-input
            @update:model-value="toggleField($event, 'swTypeId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="
          [Constants.ASSET_SOFTWARE, Constants.ASSET_CONSUMABLE, Constants.CMDB].indexOf(
            moduleName
          ) === -1
        "
        :size="4"
      >
        <FlotoFormItem :label="`${t('asset_condition')}`">
          <AssetConditionPicker
            :model-value="formData.assetCondition"
            keep-unassigned
            as-input
            @update:model-value="toggleField($event, 'assetCondition')"
          />
          <!-- {{ formData.assetCondition }} -->
        </FlotoFormItem>
      </MCol>
      <MCol v-if="moduleName !== Constants.CMDB" :size="4">
        <FlotoFormItem :label="`${tc('category')}`">
          <FlotoCategoryPicker
            :model-value="formData.categoryId"
            :module-name="Constants.ASSET"
            @update:model-value="toggleField($event, 'categoryId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="moduleName === Constants.ASSET_SOFTWARE" :size="4">
        <FlotoFormItem :label="`${t('software_category')}`">
          <FlotoCategoryPicker
            :model-value="formData.swCategoryId"
            :module-name="Constants.ASSET_SOFTWARE"
            @update:model-value="toggleField($event, 'swCategoryId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="[Constants.ASSET_CONSUMABLE, Constants.CMDB].indexOf(moduleName) === -1"
        :size="4"
      >
        <FlotoFormItem id="acquition-date-picker" :label="`${t('acquition_date')}`">
          <FlotoDatePicker
            :model-value="formData.acquitionTime"
            :show-time="false"
            @update:model-value="toggleField($event, 'acquitionTime')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="
          [Constants.ASSET_SOFTWARE, Constants.ASSET_CONSUMABLE, Constants.CMDB].indexOf(
            moduleName
          ) === -1
        "
        :size="4"
      >
        <FlotoFormItem id="assignment-date-picker" :label="`${t('assignment_date')}`">
          <FlotoDatePicker
            :model-value="formData.assignmentTime"
            :show-time="false"
            @update:model-value="toggleField($event, 'assignmentTime')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="isHardwareOrNonIt" :size="4">
        <FlotoFormItem id="warranty-start-date-picker" :label="t('warranty_start_date')">
          <FlotoDatePicker
            :model-value="formData.warrantyStartDate"
            :show-time="false"
            @update:model-value="toggleField($event, 'warrantyStartDate')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="isHardwareOrNonIt" :size="4">
        <FlotoFormItem id="warranty-expiration-date-picker" :label="t('warranty_expiration_date')">
          <FlotoDatePicker
            :model-value="formData.warrentyExpirationDate"
            :show-time="false"
            :min-date="formData.warrantyStartDate || undefined"
            @update:model-value="toggleField($event, 'warrentyExpirationDate')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="isHardwareOrNonIt" :size="4">
        <FlotoFormItem id="audit-date-picker" :label="t('audit_date')">
          <FlotoDatePicker
            :model-value="formData.auditDate"
            :show-time="false"
            @update:model-value="toggleField($event, 'auditDate')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="isHardware" :size="4">
        <FlotoFormItem id="manufacturer-picker" :label="t('manufacturer')">
          <ManufacturerPicker
            :model-value="formData.manufacturerId"
            as-input
            @update:model-value="toggleField($event || undefined, 'manufacturerId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem id="file-attachments-input" :label="tc('attachment', 2)">
          <FlotoAttachment
            :model-value="formData.fileAttachments"
            @update:model-value="toggleField($event.length ? $event : undefined, 'fileAttachments')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoTagsPicker
          :model-value="formData.tags"
          @update:model-value="toggleField($event.length ? $event : undefined, 'tags')"
        />
      </MCol>
      <MCol class="mt-2" :size="12">
        <MCheckbox v-model:checked="formData.append">
          {{ t('append_to_existing_tags') }}
        </MCheckbox>
      </MCol>
      <MDivider v-if="customFields.length" />
      <h5 v-if="customFields.length" class="px-6">Custom Fields</h5>
      <MCol :size="12">
        <FormConsumer
          v-if="customFields.length"
          v-model="formData.fieldValueDetails"
          :form-fields="customFields"
          :with-submit="false"
          :focus-event-brodcast="false"
        />
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide, submit }">
      <MButton class="mr-2" :loading="processing" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed } from 'vue'
import Omit from 'lodash/omit'
import ProductPicker from '@components/data-picker/product-picker.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import AssetGroupPicker from '@components/data-picker/asset-group-picker.vue'
import SoftwareTypePicker from '@components/data-picker/software-type-picker.vue'
import AssetConditionPicker from '@components/data-picker/asset-condition-picker.vue'
import ManufacturerPicker from '@components/data-picker/manufacturer-picker.vue'
import { getAssetTypeRestFromModule, getAssetTypeSystemName } from '../../helpers/asset-type'
import { bulkUpdateApi } from '../../asset-api'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { useFormComputed } from '@/state/form/helpers'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
  customFieldAttributesTypePrefix,
} from '@modules/asset/helpers/asset-custom-fields'
import FormConsumer from '@components/form-consumer.vue'
import { findValueObject } from '@data/recursive'
import { flattenFields } from '@data/form'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

const props = defineProps({
  show: { type: Boolean, default: false },
  selectedIds: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['trigger', 'bulk-update-error', 'done'])

defineOptions({ name: 'AssetBulkUpdate' })

const { t, tc } = useI18n()

// Store helpers
const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()
const { assetForm } = useFormComputed()
const { enableMsp } = useMspConfigComputed()
const customRulesComputed = useCustomRulesComputed()

const showForm = ref(false)
const processing = ref(false)
const initialFormData = () => ({
  append: true,
})
const formData = ref(initialFormData())

// Warranty / Audit dates apply to Hardware and Non-IT assets; Manufacturer is
// Hardware only. Visibility is driven by the list's module, mirroring how the
// asset type/rest is resolved for the bulk payload (getAssetTypeRestFromModule).
const isHardware = computed(() => props.moduleName === Constants.ASSET_HARDWARE)
const isHardwareOrNonIt = computed(
  () => props.moduleName === Constants.ASSET_HARDWARE || props.moduleName === Constants.ASSET_NON_IT
)

// Get approval setting based on module
const getAskForApproval = computed(() => {
  const key = `${props.moduleName}AskForApproval`
  return customRulesComputed[key]?.value || false
})

const customFields = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(props.moduleName)
  const fieldAttributeModuleName =
    props.moduleName === Constants.CMDB ? Constants.CMDB : Constants.ASSET
  const allFields = flattenFields(assetForm.value.fields || [])
  const fields = allFields.filter(
    (f) =>
      [
        'text',
        'textarea',
        'richtextarea',
        'radio',
        'dropdown',
        'dependent',
        'datetime',
        'number',
        'url',
        'currency',
      ].indexOf(f.type) >= 0 && f.attributes.model === fieldAttributeModuleName
  )
  const filteredFields = fields.filter((f) => {
    return !f.attributes.systemManagedField || f.attributes.systemManagedField === false
  })
  const allTypefields = customFieldsForAllAssetType(filteredFields, props.moduleName)

  const typeStoreData = props.moduleName === Constants.CMDB ? ciTypes.value : assetTypes.value
  const assetType = findValueObject(
    typeStoreData,
    getAssetTypeSystemName[props.moduleName],
    'children',
    'systemName'
  )
  const assetTypeId = (assetType || {}).id
  const assetTypeFields = customFieldForAssetType(props.moduleName, filteredFields, [assetTypeId])
  let finalFields = [...allTypefields, ...assetTypeFields]
  finalFields.forEach((field) => {
    field.required = false
  })
  return finalFields
})

// The drawer stays mounted between bulk edits, so each open must start clean
// or values from the previous batch get resubmitted.
function openForm() {
  formData.value = initialFormData()
  processing.value = false
  showForm.value = true
}

function triggerAction() {
  emit('trigger')
  setTimeout(openForm, 400)
}

function toggleField($event, fieldName) {
  let data
  if ($event !== 0 && typeof $event !== 'boolean' && !$event) {
    data = Omit(formData.value, [fieldName])
  } else {
    data = {
      ...formData.value,
      [fieldName]: $event,
    }
  }
  formData.value = data
}

function handleFormSubmit() {
  processing.value = true
  const data = {
    ...formData.value,
    type: getAssetTypeRestFromModule[props.moduleName],
  }
  Object.keys(data.fieldValueDetails || {}).forEach((key) => {
    if (!data.fieldValueDetails[key]) {
      data.fieldValueDetails[key] = undefined
    }
  })
  const message = getAskForApproval.value ? tc('your_request_is_submitted_for_approval') : undefined
  bulkUpdateApi(
    props.moduleName,
    props.selectedIds,
    data,
    props.moduleName === Constants.CMDB ? 'ci' : undefined,
    undefined,
    message
  )
    .then((response) => {
      emit('bulk-update-error', response.failed || [])
      showForm.value = false
      emit('done')
    })
    .catch(() => {
      processing.value = false
    })
}

defineExpose({
  open: openForm,
})
</script>

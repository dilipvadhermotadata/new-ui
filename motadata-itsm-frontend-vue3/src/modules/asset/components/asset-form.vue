<template>
  <FlotoContentLoader :loading="assetLoadingComputed" skeleton="form">
    <FlotoForm ref="formRef" @submit="handleFormSubmitted">
      <MRow :gutter="0">
        <MCol :size="12">
          <MRow :gutter="0" class="flex-1">
            <MCol v-if="!isHide('displayName')" :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-if="moduleName === Constants.ASSET"
                    id="name-input"
                    v-model="formValue.displayName"
                    :disabled="isDisabled('displayName')"
                    :label="t('name')"
                    :placeholder="t('name')"
                    rules="required|short_text"
                    @blur="
                      handleFieldChange({
                        displayName: formValue.displayName,
                      })
                    "
                  />
                  <FlotoFormItem
                    v-if="moduleName === Constants.CMDB"
                    id="name-input"
                    v-model="formValue.ciDisplayName"
                    auto-focus
                    :label="t('name')"
                    :placeholder="t('name')"
                    rules="required|short_text"
                    @update="handleFieldChange({ ciDisplayName: $event })"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('assetTypeId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-if="moduleName === Constants.ASSET"
                    id="asset-type-picker"
                    :label="tc('asset_type')"
                    rules="required|nonzero"
                    v-model="formValue.assetTypeId"
                  >
                    <FlotoAssetTypePicker
                      :value="formValue.assetTypeId"
                      as-input
                      :disabled="isDisabled('assetTypeId')"
                      :available-asset-type="
                        formValue.id && assetModel
                          ? getAssetTypeSystemNameRef[assetModel]
                          : availableAssetType
                      "
                      @update:model-value="handleFieldChange({ assetTypeId: $event })"
                    />
                  </FlotoFormItem>
                  <FlotoFormItem
                    v-if="moduleName === Constants.CMDB"
                    id="ci-type-picker"
                    :label="tc('ci_type')"
                    rules="required|nonzero"
                    v-model="formValue.ciTypeId"
                  >
                    <FlotoCITypePicker v-model="formValue.ciTypeId" as-input />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('productId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="product-picker"
                    v-model="formValue.productId"
                    :label="tc('product')"
                    :rules="mandatoryRules('productId')"
                  >
                    <ProductPicker
                      v-model="formValue.productId"
                      :disabled="isDisabled('productId')"
                      v-bind="getFieldOptions('productId')"
                      @update:model-value="handleFieldChange({ productId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol
              v-if="!isConsumable && moduleName !== Constants.CMDB && !isHide('vendorId')"
              :size="6"
            >
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="vendor-picker"
                    v-model="formValue.vendorId"
                    :label="tc('vendor')"
                    :rules="mandatoryRules('vendorId')"
                  >
                    <VendorPicker
                      v-model="formValue.vendorId"
                      :disabled="isDisabled('vendorId')"
                      v-bind="getFieldOptions('vendorId')"
                      @update:model-value="handleFieldChange({ vendorId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('managedByGroupId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="managed-by-group-picker"
                    v-model="formValue.managedByGroupId"
                    :label="`${t('managed_by_group')}`"
                    :rules="mandatoryRules('managedByGroupId')"
                  >
                    <FlotoTechnicianGroupPicker
                      v-model="formValue.managedByGroupId"
                      mandatory-selection
                      as-input
                      :disabled="isDisabled('managedByGroupId')"
                      v-bind="getFieldOptions('managedByGroupId')"
                      @update:model-value="handleFieldChange({ managedByGroupId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('managedById')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="managed-by-picker"
                    v-model="formValue.managedById"
                    :label="tc('managed_by')"
                    :rules="mandatoryRules('managedById')"
                  >
                    <FlotoTechnicianPicker
                      v-model="formValue.managedById"
                      mandatory-selection
                      change-technician-on-group-change
                      :group-id="formValue.managedByGroupId"
                      as-input
                      :disabled="isDisabled('managedById')"
                      v-bind="getFieldOptions('managedById')"
                      @update:model-value="handleFieldChange({ managedById: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('assignedDepartmentId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="department-picker"
                    v-model="formValue.assignedDepartmentId"
                    :label="tc('department')"
                    :rules="mandatoryRules('assignedDepartmentId')"
                  >
                    <FlotoDepartmentPicker
                      v-model="formValue.assignedDepartmentId"
                      as-input
                      :disabled="isDisabled('assignedDepartmentId')"
                      v-bind="getFieldOptions('assignedDepartmentId')"
                      @update:model-value="handleFieldChange({ assignedDepartmentId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isSoftware && !isHide('locationId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="location-picker"
                    v-model="formValue.locationId"
                    :label="tc('location')"
                    :rules="mandatoryRules('locationId')"
                  >
                    <FlotoLocationPicker
                      v-model="formValue.locationId"
                      :disabled="isDisabled('locationId')"
                      v-bind="getFieldOptions('locationId')"
                      @update:model-value="handleFieldChange({ locationId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('assetGroupId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-if="moduleName === Constants.ASSET"
                    id="asset-group-picker"
                    v-model="formValue.assetGroupId"
                    :label="tc('asset_group')"
                    :rules="mandatoryRules('assetGroupId')"
                  >
                    <AssetGroupPicker
                      v-model="formValue.assetGroupId"
                      :module-name="moduleName"
                      :disabled="isDisabled('assetGroupId')"
                      v-bind="getFieldOptions('assetGroupId')"
                      @update:model-value="handleFieldChange({ assetGroupId: $event })"
                    />
                  </FlotoFormItem>
                  <FlotoFormItem
                    v-if="moduleName === Constants.CMDB"
                    id="ci-group-picker"
                    v-model="formValue.ciGroupId"
                    :label="tc('ci_group')"
                    :rules="mandatoryRules('ciGroupId')"
                  >
                    <AssetGroupPicker
                      v-model="formValue.ciGroupId"
                      :module-name="moduleName"
                      :disabled="isDisabled('ciGroupId')"
                      v-bind="getFieldOptions('ciGroupId')"
                      @update:model-value="handleFieldChange({ ciGroupId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isSoftware && !isConsumable && !isHide('assignedUserIds')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="used-by-picker"
                    v-model="formValue.assignedUserIds"
                    :label="tc('used_by')"
                    :rules="mandatoryRules('assignedUserIds')"
                  >
                    <FlotoRequesterPicker
                      v-model="formValue.assignedUserIds"
                      multiple
                      as-input
                      :disabled="isDisabled('assignedUserIds')"
                      v-bind="getFieldOptions('assignedUserIds')"
                      @update:model-value="handleFieldChange({ assignedUserIds: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol
              v-if="!isConsumable && moduleName !== Constants.CMDB && !isHide('acquitionTime')"
              :size="6"
            >
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="acquition-date-picker"
                    v-model="formValue.acquitionTime"
                    :label="t('acquisition_date')"
                    :rules="mandatoryRules('acquitionTime')"
                  >
                    <FlotoDatePicker
                      v-model="formValue.acquitionTime"
                      :show-time="false"
                      :disabled="isDisabled('acquitionTime')"
                      @update:model-value="handleFieldChange({ acquitionTime: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isSoftware && !isConsumable && !isHide('assignmentTime')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="assignment-date-picker"
                    v-model="formValue.assignmentTime"
                    :label="t('assignment_date')"
                    :rules="mandatoryRules('assignmentTime')"
                  >
                    <FlotoDatePicker
                      v-model="formValue.assignmentTime"
                      :show-time="false"
                      :disabled="isDisabled('assignmentTime')"
                      @update:model-value="handleFieldChange({ assignmentTime: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isConsumable && !isHide('statusId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="status-picker"
                    v-model="formValue.statusId"
                    :label="tc('status')"
                    :rules="mandatoryRules('statusId')"
                  >
                    <FlotoStatusPicker
                      v-if="moduleName === Constants.ASSET"
                      v-model="formValue.statusId"
                      :allow-clear="false"
                      mandatory
                      :module-name="moduleName"
                      as-input
                      :disabled="isDisabled('statusId')"
                      v-bind="getFieldOptions('statusId')"
                      @update:model-value="handleFieldChange({ statusId: $event })"
                      @set-default-value="handleSetFieldDefaultValue('statusId', $event)"
                    />
                    <FlotoStatusPicker
                      v-if="moduleName === Constants.CMDB"
                      v-model="formValue.ciStatusId"
                      :allow-clear="false"
                      mandatory
                      :module-name="moduleName"
                      as-input
                      @update:model-value="handleFieldChange({ ciStatusId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isConsumable && !isHide('impactId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="impact-picker"
                    v-model="formValue.impactId"
                    :label="tc('impact')"
                    :rules="mandatoryRules('impactId')"
                  >
                    <FlotoImpactPicker
                      v-model="formValue.impactId"
                      as-input
                      :allow-clear="false"
                      mandatory
                      :disabled="isDisabled('impactId')"
                      v-bind="getFieldOptions('impactId')"
                      @update:model-value="handleFieldChange({ impactId: $event })"
                      @set-default-value="handleSetFieldDefaultValue('impactId', $event)"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="moduleName !== Constants.CMDB && !isHide('categoryId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="category-picker"
                    v-model="formValue.categoryId"
                    :label="tc('category')"
                    :rules="mandatoryRules('categoryId')"
                  >
                    <FlotoCategoryPicker
                      v-model="formValue.categoryId"
                      :module-name="Constants.ASSET"
                      as-input
                      :disabled="isDisabled('categoryId')"
                      v-bind="getFieldOptions('categoryId')"
                      @update:model-value="handleFieldChange({ categoryId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol
              v-if="!isConsumable && moduleName !== Constants.CMDB && !isHide('barCode')"
              :size="6"
            >
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="barcode-input"
                    v-model="formValue.barCode"
                    :label="tc('barcode')"
                    :placeholder="tc('barcode')"
                    :rules="mandatoryRules('barCode')"
                    :disabled="isDisabled('barCode')"
                    @update="handleFieldChange({ barCode: $event })"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol
              v-if="
                (isHardware || isNonIt) && moduleName !== Constants.CMDB && !isHide('serialNumber')
              "
              :size="6"
            >
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="serial-number-input"
                    v-model="formValue.serialNumber"
                    :label="tc('serial_number')"
                    :placeholder="tc('serial_number')"
                    :rules="mandatoryRules('serialNumber')"
                    :disabled="isDisabled('serialNumber')"
                    @update="handleFieldChange({ serialNumber: $event })"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="(isHardware || isNonIt) && !isHide('warrantyStartDate')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="warranty-start-date-picker"
                    v-model="formValue.warrantyStartDate"
                    :label="t('warranty_start_date')"
                    :rules="mandatoryRules('warrantyStartDate')"
                  >
                    <FlotoDatePicker
                      v-model="formValue.warrantyStartDate"
                      :show-time="false"
                      :disabled="isDisabled('warrantyStartDate')"
                      @update:model-value="handleFieldChange({ warrantyStartDate: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="(isHardware || isNonIt) && !isHide('warrentyExpirationDate')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="warranty-expiration-date-picker"
                    v-model="formValue.warrentyExpirationDate"
                    :label="t('warranty_expiration_date')"
                    :rules="mandatoryRules('warrentyExpirationDate')"
                  >
                    <FlotoDatePicker
                      v-model="formValue.warrentyExpirationDate"
                      :show-time="false"
                      :min-date="formValue.warrantyStartDate || undefined"
                      :disabled="isDisabled('warrentyExpirationDate')"
                      @update:model-value="handleFieldChange({ warrentyExpirationDate: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="isHardware && !isHide('manufacturerId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="manufacturer-picker"
                    v-model="formValue.manufacturerId"
                    :label="t('manufacturer')"
                    :rules="mandatoryRules('manufacturerId')"
                  >
                    <ManufacturerPicker
                      v-model="formValue.manufacturerId"
                      as-input
                      :disabled="isDisabled('manufacturerId')"
                      @update:model-value="handleFieldChange({ manufacturerId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol
              v-if="isHardware && !isHide('ipAddress') && moduleName !== Constants.CMDB"
              :size="6"
            >
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="ip-address-input"
                    v-model="formValue.ipAddress"
                    :placeholder="t('ip_address')"
                    :label="t('ip_address')"
                    :rules="{
                      ...mandatoryRules('ipAddress'),
                      ip: true,
                    }"
                    :disabled="isDisabled('ipAddress')"
                    @update="handleFieldChange({ ipAddress: $event })"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol
              v-if="isHardware && !isHide('hostName') && moduleName !== Constants.CMDB"
              :size="6"
            >
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="host-name"
                    v-model="formValue.hostName"
                    :placeholder="t('host_name')"
                    :label="t('host_name')"
                    :rules="{
                      ...mandatoryRules('hostName'),
                      // eslint-disable-next-line
                      ip_or_host: true,
                    }"
                    :disabled="isDisabled('hostName')"
                    @update="handleFieldChange({ hostName: $event })"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="enableMsp && !isHide('companyId')" :size="6">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="company-picker"
                    v-model="formValue.companyId"
                    :label="tc('company')"
                    :rules="mandatoryRules('companyId')"
                  >
                    <CompanyPicker
                      v-model="formValue.companyId"
                      as-input
                      :disabled="isDisabled('companyId')"
                      @update:model-value="handleFieldChange({ companyId: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('tags')" :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="tags-picker"
                    v-model="formValue.tags"
                    :label="tc('tag', 2)"
                    :rules="mandatoryRules('tags')"
                  >
                    <FlotoTagsPicker
                      v-model="formValue.tags"
                      :disabled="isDisabled('tags')"
                      :preview="isDisabled('tags')"
                      @update:model-value="handleFieldChange({ tags: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('description')" :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="description-input"
                    v-model="formValue.description"
                    :label="tc('description')"
                    :rules="{
                      ...mandatoryRules('description'),
                      description: true,
                    }"
                  >
                    <FlotoRichEditor
                      v-model="formValue.description"
                      :disabled="isDisabled('description')"
                      :read-only="isDisabled('description')"
                      :affix-toolbar="false"
                      :min-rows="8"
                      :placeholder="tc('description')"
                      @blur="handleFieldBlur({ description: $event })"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol>
                  <FormConsumer
                    v-if="customFieldsForAll.length"
                    ref="formConsumerRef"
                    :model-value="formValue"
                    :module-name="moduleName"
                    :apply-form-rules="applyFormRules"
                    :form-fields="customFieldsForAll"
                    :avoid-default-value="Boolean(formValue.id)"
                    :focus-event-brodcast="false"
                    :with-submit="false"
                    :handle-field-blur-external-fn="handleFieldBlur"
                    @change="handleCustomFieldChange"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol v-if="!isHide('fileAttachments')" :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.fileAttachments"
                    :label="tc('attachment', 2)"
                    :rules="mandatoryRules('fileAttachments')"
                  >
                    <FlotoAttachment
                      v-model="formValue.fileAttachments"
                      :disabled="isDisabled('fileAttachments')"
                      :preview="isDisabled('fileAttachments')"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
          <div v-if="(formValue.assetTypeId || formValue.ciTypeId) && customFields.length">
            <div v-for="assetTypeField in selectedAssetTypes.list" :key="assetTypeField.id">
              <template v-if="(availableCustomFieldForAssetType[assetTypeField.id] || []).length">
                <MDivider dashed />
                <div class="mx-2 text-primary md-text-base my-2">
                  {{ assetTypeField.name }}
                </div>
                <FormConsumer
                  v-if="(availableCustomFieldForAssetType[assetTypeField.id] || []).length"
                  :model-value="formValue.fieldValueDetails"
                  :module-name="moduleName"
                  :form-fields="availableCustomFieldForAssetType[assetTypeField.id]"
                  :avoid-default-value="Boolean(formValue.id)"
                  :with-submit="false"
                  :focus-event-brodcast="false"
                  :apply-form-rules="applyFormRules"
                  :handle-field-blur-external-fn="handleFieldBlur"
                  @change="handleAssetTypeCustomFieldChange"
                />
              </template>
            </div>
          </div>
        </MCol>
      </MRow>
      <MDivider class="mt-0" />
      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick, inject } from 'vue'
import Constants from '@constants'
import { useAssetTypeStore } from '@state/asset-type/assetTypeStore'
import { useMspConfigStore } from '@state/msp-config/mspConfigStore'
import FormConsumer from '@components/form-consumer.vue'
import ProductPicker from '@components/data-picker/product-picker.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import ManufacturerPicker from '@components/data-picker/manufacturer-picker.vue'
import AssetGroupPicker from '@components/data-picker/asset-group-picker.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import { findValuePathWithItems } from '@data/recursive'
import { assetTypeModuleMap, assetTypeRest } from '../helpers/asset-type'
import {
  customFieldsForAllAssetType,
  customFieldAttributesTypePrefix,
  customFieldAttributesModuleName,
  customFieldForAssetType,
} from '../helpers/asset-custom-fields'
import { executionTypeMap, eventTypeMap, mandatorySystemFieldParamNames } from '@data/form-rules'
import { fieldValueParamName, ReferencedSystemFieldValue } from '@data/qualification-execution'
import scriptEvaluator from '@utils/script-evaluator'
import Bus from '@utils/emitter'
import { assetExteranSystemField } from '@modules/service-catalog/utils/requester-field-data'
import { useCiTypeStore } from '@/state/ci-type'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import { useInitFormStores } from '@/composables/useInitFormStores'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
defineOptions({
  name: 'AssetForm',
  inheritAttrs: false,
})

const { tc, t } = useI18n()

// Injections
const formRulesContext = inject('formRulesContext', {
  isFormRuleQualified: () => {},
  executeFormRules: () => {},
  handleRemoveExecutedScript: () => {},
  updatedResource: {},
  fieldRulesState: {},
  showEditFormModal: false,
})

const formScriptContext = inject('formScriptContext', {
  form: null,
})

// Props
const props = defineProps({
  value: {
    type: Object,
    default: () => ({}),
  },
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  processing: { type: Boolean, default: false },
  withSubmit: { type: Boolean, default: true },
  availableAssetType: { type: [String, Array], default: undefined },
  moduleName: {
    type: String,
    default: 'asset',
  },
  applyFormRules: { type: Boolean, default: false },
  assetModel: {
    type: String,
    default: undefined,
  },
})

// Emits
const emit = defineEmits(['change', 'submit', 'custom-sript-set-value-executed', 'data-fetching'])
// Stores
const assetTypeStore = useAssetTypeStore()
const ciTypeStore = useCiTypeStore()
const mspConfigStore = useMspConfigStore()
const formComputed = useFormComputed()
const initFormStores = useInitFormStores()
const assetFields = computed(() => {
  const formData = formComputed.assetForm?.value || {}
  return formData.fields || []
})

// Template refs
const formRef = ref(null)
const formConsumerRef = ref(null)

// State
const internalProcessing = ref(false)
const asset = ref(Object.assign({}, props.modelValue))
const getAssetTypeSystemNameRef = ref(getAssetTypeSystemName)
const updatedMandatorySystemFields = ref([])
const isSettingDefaults = ref(true)
// Computed properties
const assetLoadingComputed = computed(() => {
  return formComputed.assetLoading.loading?.value
})
const assetTypes = computed(() => assetTypeStore.assetTypes || [])
const ciTypes = computed(() => ciTypeStore.ciTypes || [])
const enableMsp = computed(() => mspConfigStore.enableMsp || false)

const fieldMap = computed(() => {
  const fields = [...assetExteranSystemField(), ...customFieldsForAll.value]
  return fields.reduce((acc, field) => {
    const fieldKey = field.isSystemField ? field.paramName : field.id
    acc[(field.title || '').toLowerCase()] = fieldKey
    return acc
  }, {})
})

watch(
  assetLoadingComputed,
  (newValue, prevValue) => {
    // add immediate: true to watch
    emit('data-fetching', newValue)
  },
  { immediate: true }
)

const formValue = computed({
  get() {
    if (props.withSubmit) {
      return asset.value
    }
    return props.modelValue
  },
  set(value) {
    if (props.withSubmit) {
      asset.value = value
    } else {
      emit('change', value)
    }
  },
})
const customFields = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(props.moduleName)
  return (
    (assetFields.value || []).filter(
      (f) =>
        f.attributes.model === customFieldAttributesModuleName(props.moduleName) &&
        !f.attributes[`${typePrefix}PropertyType`] &&
        !f.attributes[`${typePrefix}ComponentType`]
    ) || []
  )
})
// Read through a computed so a custom-field keystroke doesn't rebuild the asset-type field lists.
const selectedTypeId = computed(
  () => formValue.value[`${customFieldAttributesTypePrefix(props.moduleName)}TypeId`]
)
const selectedAssetTypes = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(props.moduleName)
  if (selectedTypeId.value) {
    const collection = typePrefix === 'asset' ? assetTypes.value : ciTypes.value
    const assetTypeId = selectedTypeId.value
    const path = findValuePathWithItems(collection, assetTypeId)
    const rootItem = path?.[0]
    if (!rootItem) return {}
    return {
      list: path,
      ...rootItem,
      assetTypeRest: assetTypeModuleMap[rootItem.systemName],
    }
  }
  return {}
})
const isSoftware = computed(() => {
  return selectedAssetTypes.value.assetTypeRest === assetTypeRest.SOFTWARE
})

const isConsumable = computed(() => {
  return selectedAssetTypes.value.assetTypeRest === assetTypeRest.CONSUMABLE
})

const isHardware = computed(() => {
  return selectedAssetTypes.value.assetTypeRest === assetTypeRest.HARDWARE
})

const isNonIt = computed(() => {
  return selectedAssetTypes.value.assetTypeRest === assetTypeRest.NONIT
})

const customFieldsForAll = computed(() => {
  return customFieldsForAllAssetType(customFields.value, props.moduleName)
})
const availableCustomFieldForAssetType = computed(() => {
  if (!selectedTypeId.value) {
    return {}
  }
  const fullPath = selectedAssetTypes.value.list
  const assetTypeFields = {}
  fullPath.forEach((p) => {
    assetTypeFields[p.id] = customFieldForAssetType(props.moduleName, customFields.value, [p.id])
  })
  return assetTypeFields
})
const globalProcessing = computed(() => {
  return props.processing || internalProcessing.value
})

const fieldRulesState = computed(() => {
  return (formRulesContext || {}).fieldRulesState || {}
})
// Watchers
watch(
  () => formValue.value.assetTypeId,
  (newValue, preValue) => {
    // Only recompute `type` when the asset type id genuinely changes to a
    // new truthy value. Guards against spurious triggers during form-rule
    // merges where the id lands the same but the reference differs, and
    // never falls back to an undefined/wrong type.
    if (newValue && newValue !== preValue) {
      nextTick(() => {
        formValue.value = {
          ...formValue.value,
          type: selectedAssetTypes.value.assetTypeRest,
          fieldValueDetailsForAssetType: {},
        }
      })
    }
  }
)

watch(
  () => formValue.value.ciTypeId,
  (newValue, preValue) => {
    // CMDB-only: only fire when a real ciTypeId is set and it actually
    // changes. Prevents the hardcoded Hardware assignment from clobbering
    // a software/non-IT/consumable asset's `type` when ciTypeId briefly
    // transitions across undefined/0 during form-rule merges.
    if (newValue && newValue !== preValue) {
      nextTick(() => {
        formValue.value = {
          ...formValue.value,
          type: assetTypeModuleMap.Hardware,
          fieldValueDetailsForAssetType: {},
        }
      })
    }
  }
)

watch(
  fieldRulesState,
  (newValue) => {
    Object.keys(newValue).forEach((key) => {
      if ('setValue' in newValue[key]) {
        formValue.value = {
          ...formValue.value,
          [key]: newValue[key].setValue,
          fieldValueDetailsForAssetType: {
            ...formValue.value.fieldValueDetailsForAssetType,
          },
        }
      }
      if ('clearValue' in newValue[key]) {
        formValue.value = {
          ...formValue.value,
          [key]: newValue[key].clearValue,
          fieldValueDetailsForAssetType: {
            ...formValue.value.fieldValueDetailsForAssetType,
          },
        }
      }
    })
    if (
      'executableCustomScripts' in newValue &&
      newValue.executableCustomScripts &&
      newValue.executableCustomScripts.length &&
      formScriptContext.form
    ) {
      newValue.executableCustomScripts.forEach((script) => {
        formRulesContext.handleRemoveExecutedScript(script)
        return scriptEvaluator(script, {
          MS: formScriptContext.form,
        })
      })
    }
  },
  { deep: true }
)

// Asset has 2 mandatory system fields with defaults: statusId, impactId.
const ASSET_MANDATORY_DEFAULT_FIELDS = mandatorySystemFieldParamNames.filter(
  (f) => ['statusId', 'impactId'].indexOf(f) >= 0
)

// Lifecycle hooks
onMounted(async () => {
  // Edit mode: no picker default emits, allow rules immediately
  if (formValue.value.id) {
    isSettingDefaults.value = false
  }
  // Fetch form fields for the asset module
  // Note: Store initialization (status, category, department, etc.) is handled by useInitAssetModule in parent view
  try {
    await initFormStores(Constants.ASSET)
  } catch (error) {
    console.error('Failed to fetch asset form fields:', error)
  }

  formHelperActionsExecution()

  // Set form reference first, then execute form rules
  // This ensures scripts can use MS.setValue(), MS.getValue(), etc.
  setTimeout(() => {
    if ((formScriptContext || {}).form && formRef.value) {
      ;((formScriptContext || {}).form || {}).setForm &&
        ((formScriptContext || {}).form || {}).setForm(formRef.value)
    }
    // Execute form rules after setForm is called
    setTimeout(() => {
      formRulesContext.executeFormRules(formValue.value, {
        executionTypes: [
          executionTypeMap.create_and_edit,
          ...(formValue.value.id ? [executionTypeMap.edit] : [executionTypeMap.create]),
        ],
        userTypes: 'all_users',
        eventType: eventTypeMap.load,
        requesterDetails: {},
      })
    }, 100)
  }, 500)
})
// Helper to extract only custom field values (numeric keys) from value object
const extractCustomFieldValues = (value) => {
  return Object.fromEntries(Object.entries(value || {}).filter(([key]) => /^\d+$/.test(key)))
}

// Methods
const handleCustomFieldChange = (value) => {
  const customFieldValues = extractCustomFieldValues(value)
  formValue.value = {
    ...formValue.value,
    ...customFieldValues,
    fieldValueDetails: {
      ...formValue.value.fieldValueDetails,
      ...customFieldValues,
    },
    fieldValueDetailsForAssetType: {
      ...formValue.value.fieldValueDetailsForAssetType,
    },
  }
}

const handleAssetTypeCustomFieldChange = (value) => {
  const customFieldValues = extractCustomFieldValues(value)
  formValue.value = {
    ...formValue.value,
    ...customFieldValues,
    fieldValueDetails: {
      ...formValue.value.fieldValueDetails,
      ...customFieldValues,
    },
    fieldValueDetailsForAssetType: {
      ...formValue.value.fieldValueDetailsForAssetType,
      ...customFieldValues,
    },
  }
}

const formHelperActionsExecution = () => {
  const handler = ({ field, value }) => {
    if (Object.keys(fieldMap.value).indexOf(field) >= 0) {
      formValue.value = {
        ...formValue.value,
        [fieldMap.value[field]]: value,
      }
      setTimeout(() => {
        emit('custom-sript-set-value-executed', {
          [fieldMap.value[field]]: value,
        })
      }, 1000)
    }
  }
  const getHandler = ({ field }) => {
    if (Object.keys(fieldMap.value).indexOf(field) >= 0) {
      Bus.emit('form:helper:get:value:response', formValue.value[fieldMap.value[field]])
    }
  }
  Bus.on('form:helper:get:value', getHandler)
  Bus.on('form:helper:set:value', handler)

  onBeforeUnmount(() => {
    Bus.off('form:helper:set:value', handler)
    Bus.off('form:helper:get:value', getHandler)
  })
}

const getAssetTypeRestFromModule = (assetTypeId) => {
  if (assetTypeId) {
    const collection = assetTypes.value
    const path = findValuePathWithItems(collection, assetTypeId)
    const rootItem = path[0]
    return assetTypeModuleMap[rootItem.systemName]
  }
  return 'HardwareAssetRest'
}

const handleFormSubmitted = async () => {
  if (
    props.applyFormRules &&
    formRulesContext.isFormRuleQualified({
      executionTypes: [
        executionTypeMap.create_and_edit,
        ...(formValue.value.id ? [executionTypeMap.edit] : [executionTypeMap.create]),
      ],
      userTypes: 'all_users',
      eventType: eventTypeMap.submit,
      requesterDetails: {},
    })
  ) {
    formRulesContext.executeFormRules(formValue.value, {
      executionTypes: [
        executionTypeMap.create_and_edit,
        ...(formValue.value.id ? [executionTypeMap.edit] : [executionTypeMap.create]),
      ],
      userTypes: 'all_users',
      eventType: eventTypeMap.submit,
      requesterDetails: {},
    })
    const formData = {
      ...formValue.value,
      ...formRulesContext.updatedResource,
      fieldValueDetails: {
        ...(formValue.value.fieldValueDetails || {}),
      },
      fieldValueDetailsForAssetType: {
        ...(formValue.value.fieldValueDetailsForAssetType || {}),
      },
    }
    const fieldRulesStateValue = formRulesContext.fieldRulesState
    const overridedFieldValue = {}
    Object.keys(fieldRulesStateValue).map((key) => {
      const fieldKey = /^\d+$/.test(key) ? +key : key
      if (fieldRulesStateValue[fieldKey] && 'setValue' in fieldRulesStateValue[fieldKey]) {
        let finalValue = fieldRulesStateValue[fieldKey].setValue
        // check for system field
        if (/^\d+$/.test(key) === false) {
          // set value for system field from custom field action.
          if (
            typeof fieldRulesStateValue[fieldKey].setValue === 'string' &&
            /^\d+$/.test(fieldRulesStateValue[fieldKey].setValue)
          ) {
            if (Object.keys(formData).indexOf(fieldRulesStateValue[fieldKey].setValue) >= 0) {
              finalValue = formData[fieldRulesStateValue[fieldKey].setValue]
              // special condition for task field duration(days)
            } else if (fieldKey === 'duration') {
              finalValue = fieldRulesStateValue[fieldKey].setValue
            } else {
              finalValue = 0
            }
          } else {
            finalValue = fieldRulesStateValue[fieldKey].setValue
          }
        }
        overridedFieldValue[fieldKey] =
          fieldValueParamName.indexOf(fieldRulesStateValue[fieldKey].setValue) >= 0
            ? ReferencedSystemFieldValue(fieldRulesStateValue[fieldKey].setValue, formData, {})
            : finalValue
        // Imp 36607: "Append Tags to Existing Tags" — on submit, union the configured
        // tags with the tags currently on the form instead of replacing them. Gated on
        // the tags field (AC #6). Idempotent with the merge in qualification-execution.
        if (
          fieldKey === 'tags' &&
          fieldRulesStateValue[fieldKey].appendTags === true &&
          Array.isArray(overridedFieldValue[fieldKey])
        ) {
          const existingTags = Array.isArray(formData[fieldKey]) ? formData[fieldKey] : []
          overridedFieldValue[fieldKey] = [
            ...new Set([...existingTags, ...overridedFieldValue[fieldKey]]),
          ]
        }
      }
      if (fieldRulesStateValue[fieldKey] && 'clearValue' in fieldRulesStateValue[fieldKey]) {
        overridedFieldValue[fieldKey] = fieldRulesStateValue[fieldKey].clearValue
      }
    })
    if (fieldRulesStateValue.executableCustomScripts) {
      const runCustomScripts = (fieldRulesStateValue.executableCustomScripts || []).filter((e) => e)
      if (!props.disabled && runCustomScripts.length) {
        await Promise.all(
          runCustomScripts.map((script) => {
            formRulesContext.handleRemoveExecutedScript(script)
            return scriptEvaluator(script, {
              MS: formScriptContext.form,
              FORMDATA: formValue.value,
            })
          })
        )

        if (formScriptContext.form && !formScriptContext.form.canSubmit()) {
          // TODO: Replace with proper notification method
          formScriptContext.form.resetAbort()
        } else {
          const excludedKeys = formScriptContext.form?.getExcludedPayloadKeys?.() || []
          const payload = { ...formValue.value, ...overridedFieldValue }
          excludedKeys.forEach((key) => delete payload[key])
          setTimeout(() => {
            emit('submit', payload, fieldRulesState.value || {})
          }, 1000)
        }
        return
      }
    }

    // Build final data object that preserves both:
    // - Global custom fields
    // - Asset-type specific custom fields
    // reflected in both the top-level numeric keys and in fieldValueDetails.
    const numericCustomFieldValues = Object.fromEntries(
      Object.entries({ ...formData, ...overridedFieldValue }).filter(([key]) => /^\d+$/.test(key))
    )

    const finalData = {
      ...formData,
      ...overridedFieldValue,
      // Preserve / merge global custom field values
      fieldValueDetails: {
        ...(formData.fieldValueDetails || {}),
        ...(formValue.value.fieldValueDetails || {}),
        ...numericCustomFieldValues,
      },
      // Preserve asset type custom field values that might not be in formData
      fieldValueDetailsForAssetType:
        formValue.value.fieldValueDetailsForAssetType || formData.fieldValueDetailsForAssetType,
    }
    // A hidden Asset Type/Name must still submit the user's selection, not the
    // undefined the provider wiped it to — otherwise `type` resolves wrong.
    preserveHiddenRequiredValues(finalData, formValue.value)
    finalData.type = getAssetTypeRestFromModule(finalData.assetTypeId)
    emit('submit', finalData)
  } else {
    emit('submit', formValue.value)
  }
}
const handleSetFieldDefaultValue = (paramName, value) => {
  if (fieldRulesState.value[paramName]?.isDirty) return
  formValue.value = { ...formValue.value, [paramName]: value }
  if (
    ASSET_MANDATORY_DEFAULT_FIELDS.indexOf(paramName) >= 0 &&
    !updatedMandatorySystemFields.value.includes(paramName)
  ) {
    updatedMandatorySystemFields.value = [...updatedMandatorySystemFields.value, paramName]
  }
  // Once all mandatory defaults are loaded, wait for the picker's
  // update:modelValue → handleFieldChange (200ms setTimeout → handleFieldBlur)
  // chain to flush, then allow on_field_change rules.
  if (updatedMandatorySystemFields.value.length === ASSET_MANDATORY_DEFAULT_FIELDS.length) {
    setTimeout(() => {
      isSettingDefaults.value = false
    }, 300)
  }
}
const handleFieldChange = (change) => {
  if (!props.applyFormRules) {
    formValue.value = {
      ...formValue.value,
      ...change,
      fieldValueDetailsForAssetType: {
        ...formValue.value.fieldValueDetailsForAssetType,
      },
    }
  } else {
    formValue.value = {
      ...formValue.value,
      ...change,
      fieldValueDetailsForAssetType: {
        ...formValue.value.fieldValueDetailsForAssetType,
      },
    }
    setTimeout(() => {
      handleFieldBlur(change)
    }, 200)
  }
}
const handleFieldBlur = (change) => {
  if (!props.applyFormRules || isSettingDefaults.value) return

  formRulesContext.executeFormRules(formValue.value, {
    executionTypes: [
      executionTypeMap.create_and_edit,
      ...(formValue.value.id ? [executionTypeMap.edit] : [executionTypeMap.create]),
    ],
    userTypes: 'all_users',
    eventType: eventTypeMap.change,
    triggerFields: Object.keys(change),
    requesterDetails: {},
  })
  const previousValue = formValue.value
  const formRulesResult = formRulesContext.updatedResource || {}

  if (Object.keys(formRulesResult).length > 0) {
    formValue.value = preserveHiddenRequiredValues(
      {
        ...formRulesContext.updatedResource,
        ...formRulesResult,
        type: selectedAssetTypes.value.assetTypeRest,
        fieldValueDetailsForAssetType: {
          ...formValue.value.fieldValueDetailsForAssetType,
          ...formRulesResult.fieldValueDetailsForAssetType,
        },
      },
      previousValue
    )

    emit('change', formValue.value)
  }
}
// Warranty Expiration Date must be strictly after Warranty Start Date.
// If the start date is moved to a value that makes the already-selected
// expiration invalid (expiration <= start), clear the expiration field.
watch(
  () => formValue.value.warrantyStartDate,
  (newStart) => {
    const expiration = formValue.value.warrentyExpirationDate
    if (newStart && expiration && expiration <= newStart) {
      handleFieldChange({ warrentyExpirationDate: undefined })
    }
  }
)

const singleFieldRulesStateFn = (paramName) => {
  return (fieldRulesState.value || {})[paramName] || {}
}

const isHide = (paramName) => {
  if (props.moduleName === Constants.ASSET && props.applyFormRules) {
    return singleFieldRulesStateFn(paramName).hide
  }
  return false
}
// Asset Type & Name are the only always-required core fields (hardcoded
// `required` rules). A plain "Hide" form-rule action wipes the target field's
// value to its defaultValue — undefined for asset system fields, which are
// defined `required: false` and so skip the provider's value-preservation guard
// (form-rules-provider). For these two fields that undefined is an invalid
// value, so submit fails with "Invalid Data Input" even though the field is
// hidden. Keep the user's selection when the field is merely hidden (no
// explicit clear/set), so validation passes and the correct value is saved.
const HIDDEN_PRESERVE_FIELDS = ['assetTypeId']
const preserveHiddenRequiredValues = (merged, previous) => {
  HIDDEN_PRESERVE_FIELDS.forEach((key) => {
    if (isHide(key) && merged[key] == null && previous[key] != null) {
      merged[key] = previous[key]
    }
  })
  return merged
}
const mandatoryRules = (paramName) => {
  if (
    props.moduleName === Constants.ASSET &&
    props.applyFormRules &&
    singleFieldRulesStateFn(paramName).isDirty
  ) {
    return {
      required: singleFieldRulesStateFn(paramName).mandatory || false,
      nonzero: singleFieldRulesStateFn(paramName).mandatory || false,
    }
  }
  return {}
}
const isDisabled = (paramName) => {
  if (props.moduleName === Constants.ASSET && props.applyFormRules) {
    return singleFieldRulesStateFn(paramName).disable
  }
  return false
}
const getFieldOptions = (paramName) => {
  if (props.moduleName === Constants.ASSET && props.applyFormRules) {
    return {
      visibleOptionsKeys: singleFieldRulesStateFn(paramName).visibleOptionsKeys || [],
      hiddenOptionsKeys: singleFieldRulesStateFn(paramName).hiddenOptionsKeys || [],
    }
  }
  return {}
}
const submit = () => {
  formRef.value.submit()
}

// Expose methods for parent component
defineExpose({
  submit,
})
</script>

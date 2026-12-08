<template>
  <MRow :gutter="0" class="mb-4">
    <MCol :size="12">
      <MRow :gutter="0" class="flex-1">
        <MCol v-for="field in filteredFields" :key="field.key" :size="filedSize">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                v-if="field.inputType === 'text'"
                :id="field.name"
                v-model="formData[field.paramName]"
                :label="field.name"
                :placeholder="field.name"
                :rules="validationRules(field)"
                :disabled="disabled"
              />
              <FlotoFormItem
                v-else-if="field.inputType === 'textarea'"
                :id="field.name"
                v-model="formData[field.paramName]"
                type="textarea"
                :label="field.name"
                :placeholder="field.name"
                rules="description"
                :disabled="disabled"
              />
              <FlotoFormItem
                v-else-if="field.inputType === 'hardwareAssetPicker'"
                id="hardware-asset-picker"
                :label="`${__tc('parent_vm_host')}`"
              >
                <AssetPickerDrawer
                  v-model="formData[field.paramName]"
                  as-input
                  :module-name="moduleName"
                  :disabled="disabled"
                  :fetch-fn="fetchData"
                />
              </FlotoFormItem>
              <FlotoFormItem
                v-else-if="field.inputType === 'ciPicker'"
                id="hardware-asset-picker"
                :label="`${__t('parent_ci')}`"
              >
                <AssetPickerDrawer
                  v-model="formData[field.paramName]"
                  as-input
                  :module-name="moduleName"
                  :disabled="disabled"
                  :fetch-fn="(...$event) => fetchData(...$event, field)"
                />
              </FlotoFormItem>
              <FlotoFormItem
                v-else
                v-model="formData[field.paramName]"
                :label="field.name"
                :rules="field.inputType === 'tags' ? {} : validationRules(field)"
              >
                <div
                  v-if="field.inputType === 'number'"
                  :class="{ flex: field.unit, 'w-full': field.unit }"
                >
                  <MInputGroup
                    v-if="field.unit || field.currency"
                    compact
                    class="input-group-container"
                  >
                    <div :class="field.currency ? '' : 'flex-1'">
                      <MInputNumber
                        :id="field.name"
                        v-model="formData[field.paramName]"
                        :disabled="disabled"
                        :precision="field.precision ? field.precision : 0"
                      />
                    </div>
                    <div
                      v-if="field.unit"
                      class="px-2 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                      style="display: inline-flex"
                    >
                      {{ tc(field.unit) }}
                    </div>
                    <CurrencyPicker
                      v-if="field.currency"
                      v-model="formData.currencyId"
                      :allow-clear="false"
                    />
                  </MInputGroup>
                  <!-- <FlotoFormItem
                    v-else
                    :id="field.name"
                    v-model="formData[field.paramName]"
                    type="number"
                    :validation-label="field.name"
                    :rules="validationRules(field)"
                    :disabled="disabled"
                  /> -->
                  <MInputNumber
                    v-else
                    v-model="formData[field.paramName]"
                    :disabled="disabled"
                    :precision="field.precision ? field.precision : 0"
                  />
                </div>
                <TimePicker
                  v-if="field.inputType === 'timePicker'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  :unit="field.unit ? field.unit : 'minutes'"
                  :disabled="disabled"
                />
                <BytesPicker
                  v-if="field.inputType === 'bytes'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  :unit="field.unit ? field.unit : 'gb'"
                  :disabled="disabled"
                />
                <HertzPicker
                  v-if="field.inputType === 'hertz'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  :unit="field.unit ? field.unit : 'ghz'"
                  :disabled="disabled"
                />
                <EnumDropdownPicker
                  v-if="field.inputType === 'boolean'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  as-input
                  :disabled="disabled"
                  :allow-clear="false"
                  :unassigned-value="false"
                  :options="
                    field.contextOptionKey
                      ? propertyComponentContext[field.contextOptionKey]
                      : propertyComponentContext.booleanOptions
                  "
                />
                <EnumDropdownPicker
                  v-if="field.inputType === 'dropdown'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  searchable
                  as-input
                  :disabled="disabled"
                  :options="propertyComponentContext[field.contextOptionKey]"
                />
                <FlotoTagsPicker
                  v-if="field.inputType === 'tags'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  type="multiStringValue"
                  :title="field.name"
                  :auto-complete-search="false"
                  :disabled="disabled"
                  :rules="validationRules(field)"
                />
                <FlotoDatePicker
                  v-if="field.inputType === 'dateTime' || field.inputType === 'date'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  :show-time="field.inputType === 'dateTime'"
                  as-input
                  :min-date="
                    ['hardware_property_group', 'non_it_property_group'].includes(type) &&
                    field.paramName === 'warrentyExpirationDate'
                      ? formData.warrantyStartDate || undefined
                      : [
                            'storage_bucket_component',
                            'computer_property_group',
                            'os_component',
                          ].includes(type) ||
                          (['hardware_property_group', 'non_it_property_group'].includes(type) &&
                            field.paramName === 'warrantyStartDate')
                        ? null
                        : Moment().valueOf()
                  "
                  :disabled="disabled"
                />
                <ProductPicker
                  v-if="field.inputType === 'product'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  as-input
                  :disabled="disabled"
                />
                <VendorPicker
                  v-if="field.inputType === 'vendor'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  as-input
                  :disabled="disabled"
                />
                <ManufacturerPicker
                  v-if="field.inputType === 'manufacturer'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  as-input
                  :disabled="disabled"
                />
                <SoftwareLicenseTypePicker
                  v-if="field.inputType === 'softwareLicenseType'"
                  :id="field.name"
                  v-model="formData[field.paramName]"
                  as-input
                  :disabled="disabled"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </MCol>
    <MCol v-if="customFields.length" :size="12">
      <MDivider />
      <MRow :gutter="0" class="flex-1">
        <MCol>
          <MRow :gutter="0">
            <FormConsumer
              v-if="customFields.length"
              v-model="formData.fieldValueDetails"
              :form-fields="customFields"
              :avoid-default-value="Boolean(formData.id)"
              :with-submit="false"
              :focus-event-brodcast="false"
            />
          </MRow>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { inject, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CurrencyPicker from '@components/data-picker/currency-picker.vue'
import FormConsumer from '@components/form-consumer.vue'
import ProductPicker from '@components/data-picker/product-picker.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import ManufacturerPicker from '@components/data-picker/manufacturer-picker.vue'
import SoftwareLicenseTypePicker from '@components/data-picker/software-license-type-picker.vue'
import BytesPicker from '@components/data-picker/bytes-picker.vue'
import HertzPicker from '@components/data-picker/hertz-picker.vue'
import TimePicker from '@components/data-picker/time-picker.vue'
import EnumDropdownPicker from './enum-dropdown-picker.vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'
import Moment from 'moment'
import { getHardwareAssetTypeApi, searchAssetsApi } from '@modules/asset/asset-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getAssetTypeSystemName } from '../../helpers/asset-type'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { flattenRecursive } from '@/data/recursive'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/modules/asset/components/propery-component-list/property-component-form.vue
// Changes: Converted to Composition API, updated i18n usage, preserved all business logic
// Verified: All form functionality and validation rules preserved

defineOptions({
  name: 'PropertyComponentForm',
})

// Props
const props = defineProps({
  fieldDetails: { type: Object, required: true },
  formData: {
    type: Object,
    required: true,
  },
  customFields: {
    type: Array,
    default() {
      return []
    },
  },
  type: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  rules: { type: String, default: undefined },
  filedSize: { type: Number, default: 6 },
  moduleName: { type: String, required: true },
})

// Composables
const { t, tc, __t, __tc } = useI18n()
const propertyComponentContext = inject('propertyComponentContext')
const { ciTypes } = useCiTypeComputed()

// Computed properties
const flattenCITypes = computed(() => {
  return flattenRecursive(ciTypes.value)
})

const filteredFields = computed(() => {
  return props.fieldDetails.fields.filter((f) => !f.viewOnly)
})

// Methods
const validationRules = (field) => {
  let rules = {}
  if (field.inputType === 'text') {
    // override inputType text validation based on perticular defined field rules
    // If rules are blank OR define specific rules like 'subject', 'max' than apply those rules
    if (!field.rules || (field.rules && !('subject' in field.rules || 'max' in field.rules))) {
      // apply defult ruls for inputType text
      rules.short_text = true
    }
  }
  if (field.inputType === 'number') {
    rules.numeric = true
    rules.min_value = 0
  }
  if (field.rules) {
    rules = {
      ...rules,
      ...field.rules,
    }
  }
  return rules
}

const fetchData = (moduleName, criterias, limit, offset, field = undefined) => {
  if (field && field.paramName === 'parentCi') {
    const quals = criterias
    const availableCiTypes = [
      getAssetTypeSystemName['server'],
      getAssetTypeSystemName['desktops'],
      getAssetTypeSystemName['laptops'],
    ].map((ciType) => {
      return flattenCITypes.value.find((ci) => ci.systemName === ciType).id
    })

    quals.quals.push(
      buildRelationalQualificationStructure('ciTypeId', 'in', availableCiTypes, 'long', 'variable')
    )
    return searchAssetsApi(moduleName, quals, limit, offset)
  }
  return getHardwareAssetTypeApi(moduleName, criterias, limit, offset)
}

// Expose methods and computed for template
defineExpose({
  validationRules,
  fetchData,
})
</script>

<style lang="less" scoped>
.input-group-container {
  top: 3px !important;
  display: flex !important;
  .@{ant-prefix}-input-number {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }
}
</style>

<style lang="less">
.input-group-container {
  .duration-type {
    .@{ant-prefix}-select-selection {
      background-color: var(--neutral-lightest);
      color: var(--neutral-darker);
    }
  }
}
</style>

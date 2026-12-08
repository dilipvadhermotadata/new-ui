<template>
  <div v-if="!disabled">
    <FlotoFormItem
      v-if="field.inputType === 'text'"
      :key="field.key"
      v-model="item.value"
      :vid="field.key"
      auto-focus
      :validation-label="field.name"
      :placeholder="field.name"
      :rules="validationRules(field)"
      :disabled="disabled"
    />
    <FlotoFormItem
      v-else-if="field.inputType === 'textarea'"
      :key="field.key"
      v-model="item.value"
      :vid="field.key"
      auto-focus
      type="textarea"
      :validation-label="field.name"
      :placeholder="field.name"
      rules="description"
      :disabled="disabled"
    />
    <FlotoFormItem
      v-else
      :key="field.key"
      v-model="item.value"
      :vid="field.key"
      :validation-label="field.name"
      rules="required|nonzero"
    >
      <div v-if="field.inputType === 'number'" :class="{ flex: field.unit, 'w-full': field.unit }">
        <MInputGroup v-if="field.unit" compact class="input-group-container">
          <div class="flex-1">
            <MInputNumber
              v-model="item.value"
              auto-focus
              :disabled="disabled"
              :precision="field.precision ? field.precision : 0"
              :rules="validationRules(field)"
            />
          </div>
          <div
            v-if="field.unit"
            class="px-2 flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
            style="display: inline-flex; background-color: var(--neutral-lightest)"
          >
            {{ tc(field.unit) }}
          </div>
        </MInputGroup>
        <FlotoFormItem
          v-else
          v-model="item.value"
          type="number"
          :validation-label="field.name"
          :rules="validationRules(field)"
          :disabled="disabled"
        />
      </div>
      <TimePicker
        v-if="field.inputType === 'timePicker'"
        v-model="item.value"
        :unit="field.unit ? field.unit : 'minutes'"
        :disabled="disabled"
      />
      <BytesPicker
        v-if="field.inputType === 'bytes'"
        v-model="item.value"
        auto-focus
        :unit="field.unit ? field.unit : 'gb'"
        :disabled="disabled"
      />
      <HertzPicker
        v-if="field.inputType === 'hertz'"
        v-model="item.value"
        auto-focus
        :unit="field.unit ? field.unit : 'ghz'"
        :disabled="disabled"
      />
      <EnumDropdownPicker
        v-if="field.inputType === 'boolean'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
        :unassigned-value="false"
        :options="
          field.contextOptionKey
            ? propertyComponentContext[field.contextOptionKey]
            : propertyComponentContext.booleanOptions
        "
      />
      <EnumDropdownPicker
        v-if="field.inputType === 'dropdown'"
        v-model="item.value"
        searchable
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
        :options="propertyComponentContext[field.contextOptionKey]"
      />
      <FlotoTagsPicker
        v-if="field.inputType === 'tags'"
        v-model="item.value"
        type="multiStringValue"
        :title="field.name"
        :auto-complete-search="false"
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <FlotoDatePicker
        v-if="field.inputType === 'dateTime' || field.inputType === 'date'"
        v-model="item.value"
        :show-time="field.inputType === 'dateTime'"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <FlotoLocationPicker
        v-if="field.inputType === 'location'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <FlotoDepartmentPicker
        v-if="field.inputType === 'department'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <CompanyPicker
        v-if="field.inputType === 'company'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <ProductPicker
        v-if="field.inputType === 'product'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <VendorPicker
        v-if="field.inputType === 'vendor'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <ManufacturerPicker
        v-if="field.inputType === 'manufacturer'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
      <SoftwareLicenseTypePicker
        v-if="field.inputType === 'softwareLicenseType'"
        v-model="item.value"
        as-input
        :disabled="disabled"
        :get-popup-container="getPopupContainer"
      />
    </FlotoFormItem>
  </div>
  <div v-else>
    <div class="text-ellipsis">
      <FlotoLocationPicker
        v-if="field.inputType === 'location'"
        v-model="item.value"
        placeholder="---"
        as-input
        text-only
        disabled
      />
      <FlotoDepartmentPicker
        v-else-if="field.inputType === 'department'"
        v-model="item.value"
        placeholder="---"
        as-input
        text-only
        disabled
      />
      <CompanyPicker
        v-else-if="field.inputType === 'company'"
        v-model="item.value"
        placeholder="---"
        as-input
        text-only
        disabled
      />
      <ProductPicker
        v-else-if="field.inputType === 'product'"
        :model-value="item.value"
        placeholder="---"
        as-input
        text-only
        disabled
      />
      <VendorPicker
        v-else-if="field.inputType === 'vendor'"
        :model-value="item.value"
        placeholder="---"
        as-input
        text-only
        disabled
      />
      <ManufacturerPicker
        v-else-if="field.inputType === 'manufacturer'"
        :key="item.value"
        :model-value="item.value"
        placeholder="---"
        as-input
        text-only
        disabled
      />
      <SoftwareLicenseTypePicker
        v-else-if="field.inputType === 'softwareLicenseType'"
        :model-value="item.value"
        placeholder="---"
        as-input
        text-only
        disabled
      />
      <template v-else>
        <span style="white-space: pre-wrap">{{ getValue(field) }}</span>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import ProductPicker from '@/components/data-picker/product-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import SoftwareLicenseTypePicker from '@/components/data-picker/software-license-type-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import BytesPicker from '@/components/data-picker/bytes-picker.vue'
import HertzPicker from '@/components/data-picker/hertz-picker.vue'
import TimePicker from '@/components/data-picker/time-picker.vue'
import EnumDropdownPicker from '@/modules/asset/components/propery-component-list/enum-dropdown-picker.vue'
import { convertValueForDescription } from '@/utils/value'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import { attributeFields } from './attribute-field-map'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  column: { type: [Array, Object], required: true },
  disabled: { type: Boolean, default: false },
})

const propertyComponentContext = inject('propertyComponentContext')
const { tc } = useI18n()

const field = computed(() => {
  return {
    ...(attributeFields().fields.find((f) => f.paramName === props.item.key) || {}),
    name: (props.column || {}).text,
  }
})

const validationRules = (field) => {
  let rules = {
    required: true,
  }
  if (field.inputType === 'text') {
    rules.short_text = true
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

const getValue = (field) => {
  if (field.inputType === 'number') {
    return props.item.value ? `${props.item.value} ${field.unit ? tc(field.unit) : ''}` : '---'
  }
  if (field.inputType === 'dropdown') {
    return props.item.value && field.contextOptionKey
      ? (
          propertyComponentContext[field.contextOptionKey].find(
            (i) => i.key === props.item.value
          ) || {}
        ).text
      : '---'
  }
  const value = convertValueForDescription(field.inputType, props.item.value, field)
  if (value) {
    return value
  }
  return '---'
}
</script>

<style scoped>
.input-group-container {
  top: 3px !important;
  display: flex !important;
}
.input-group-container :deep(.ant-input-number) {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}
.input-group-container :deep(.duration-type .ant-select-selection) {
  background-color: var(--neutral-lightest);
  color: var(--neutral-darker);
}
</style>

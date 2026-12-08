<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="operation-picker"
            v-model="formData.itemAction"
            rules="required"
            :label="tc('operation')"
          >
            <FlotoDropdownPicker
              v-model="formData.itemAction"
              as-input
              :options="registryItemActionOptions()"
              :disabled="disabled"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="header-key-picker"
            v-model="formData.headerKey"
            rules="required"
            :label="t('header_key')"
          >
            <FlotoDropdownPicker
              v-model="formData.headerKey"
              as-input
              :options="registryItemHeaderKeyOptions()"
              :disabled="disabled"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="sub-key-input"
            v-model="formData.subKey"
            :disabled="disabled"
            :placeholder="t('sub_key')"
            rules="required|max:2000"
            :label="t('sub_key')"
          />
        </MCol>
        <MCol v-if="canShowDataType" :size="6" class="pr-2">
          <FlotoFormItem
            id="data-type-picker"
            v-model="formData.dataType"
            rules="required"
            :label="t('data_type')"
          >
            <FlotoDropdownPicker
              v-model="formData.dataType"
              as-input
              :options="registryItemDataTypeOptions()"
              :disabled="disabled"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="canShowValueName" :size="6" class="pr-2">
          <FlotoFormItem
            id="value-name"
            v-model="formData.valueName"
            rules="required|subject"
            :label="t('value_name')"
            :disabled="disabled"
            :placeholder="t('value_name')"
          >
            <template v-slot:addonAfter>
              <DynamicVariableDrawer
                :disabled="disabled"
                @change="($event) => handleDynamicVariableChange({ valueName: $event })"
              />
            </template>
          </FlotoFormItem>
        </MCol>
        <MCol
          v-if="canShowValueData && formData.itemAction !== 'delete_value'"
          :size="6"
          class="pr-2"
        >
          <FlotoFormItem
            id="value-data"
            v-model="formData.valueData"
            rules="required|max:2000"
            :label="t('value_data')"
            :disabled="disabled"
            :placeholder="t('value_data')"
          >
            <template v-slot:addonAfter>
              <DynamicVariableDrawer
                :disabled="disabled"
                @change="($event) => handleDynamicVariableChange({ valueData: $event })"
              />
            </template>
          </FlotoFormItem>
        </MCol>
        <MCol :size="12" class="pr-2">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :disabled="disabled"
            type="textarea"
            :rows="2"
            :label="tc('description')"
            :placeholder="tc('description')"
            rules="description"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DynamicVariableDrawer from './dynamic-veriable-drawer.vue'
import {
  registryItemActionOptions,
  registryItemHeaderKeyOptions,
  registryItemDataTypeOptions,
} from '../../helpers/option-map'

defineOptions({ name: 'RegistryItemForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

const canShowValueName = computed(() => {
  let canShow = true
  if (['add_key', 'delete_key'].indexOf(props.formData.itemAction) >= 0) {
    canShow = false
  }
  return canShow
})

const canShowValueData = computed(() => {
  let canShow = true
  if (['add_key', 'delete_key'].indexOf(props.formData.itemAction) >= 0) {
    canShow = false
  }
  return canShow
})

const canShowDataType = computed(() => {
  let canShow = true
  if (['add_key', 'delete_key'].indexOf(props.formData.itemAction) >= 0) {
    canShow = false
  }
  return canShow
})

watch(
  () => props.formData.itemAction,
  (newValue, preValue) => {
    if (newValue !== preValue && ['add_key', 'delete_key'].indexOf(newValue) >= 0) {
      props.resetForm({
        ...props.formData,
        valueName: null,
        valueData: null,
      })
    }
  },
  { immediate: true }
)

function handleDynamicVariableChange(change) {
  props.resetForm({
    ...props.formData,
    ...change,
  })
}
</script>

<template>
  <MultipleFormItems v-model="fieldMapping" button-size="small" :show-icon="false">
    <template v-slot:add-item="{ add }">
      <div class="m-1">
        <MButton outline @click="add">
          {{ t('add_execution_group') }}
        </MButton>
      </div>
    </template>

    <template v-slot="{ item, remove, update }">
      <div class="bg-neutral-lightest px-2 py-2 rounded mb-1">
        <div class="qualification-input p-2 rounded">
          <FieldMappingItem
            :item="item"
            :remove="remove"
            :update="update"
            :disabled="disabled"
            :source-field-options="sourceFieldOptions"
            :destination-field-options="destinationFieldOptions"
          />
        </div>
      </div>
    </template>
  </MultipleFormItems>
</template>
<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useFormComputed } from '@/state/form/helpers'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import FieldMappingItem from './field-mapping-item.vue'
import { flattenFields } from '@/data/form'

defineOptions({ name: 'SyncRuleFieldMapping' })

const { t, tc } = useI18n()
const formComputed = useFormComputed()

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const excludedFields = ['system', 'section', 'label', 'upload', 'dependent']

const fieldMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(value) {
    emit('update:modelValue', value || [])
  },
})

const assetCustomFields = computed(() => {
  const fields = (formComputed.assetForm?.value || {}).fields || []
  return flattenFields(fields || [])
    .filter(
      (f) => excludedFields.indexOf(f.inputType) === -1 && f.attributes.model === Constants.ASSET
    )
    .map((f) => ({
      text: f.title,
      key: `${f.id}`,
      inputType: f.inputType,
    }))
})

const cmdbCustomFields = computed(() => {
  const fields = (formComputed.assetForm?.value || {}).fields || []
  return flattenFields(fields || [])
    .filter(
      (f) => excludedFields.indexOf(f.inputType) === -1 && f.attributes.model === Constants.CMDB
    )
    .map((f) => ({
      text: f.title,
      key: `${f.id}`,
      inputType: f.inputType,
    }))
})

const sourceFieldOptions = computed(() => {
  if (props.moduleName === Constants.ASSET) {
    return assetCustomFields.value
  }
  return cmdbCustomFields.value
})

const destinationFieldOptions = computed(() => {
  if (props.moduleName === Constants.ASSET) {
    return cmdbCustomFields.value
  }
  return assetCustomFields.value
})
</script>
<style lang="less" scoped>
.qualification-input {
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  .@{ant-prefix}-form-item {
    padding-bottom: 0 !important;
    margin-bottom: 0 !important;
  }
}
</style>

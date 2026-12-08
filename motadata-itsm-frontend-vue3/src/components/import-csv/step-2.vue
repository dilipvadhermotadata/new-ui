<template>
  <MRow :gutter="0">
    <MCol>
      <h5 class="text-primary">{{ t('import_csv.map_fields') }}</h5>
      <div class="text-neutral-light">
        {{ t('import_csv.mapping_instruction') }}
      </div>
      <MDivider />
      <div v-for="(columns, key) in resourceColumnsGroupBy" :key="key" class="my-2 px-2">
        <h5>
          {{
            moduleName === Constants.SINGLE_COLUMN
              ? t('field')
              : key === Constants.CMDB
                ? t('ci')
                : t(key)
          }}
          {{ t('details') }}
        </h5>
        <MDivider />
        <ColumnMappingPicker
          v-for="column in columns"
          :key="column.columnKey"
          :model-value="modelValue[column.columnKey]"
          :column-options="columnOptions"
          :column-name="column.columnName"
          :required="column.required || uniqueIdentifiers.includes(column.columnKey)"
          @update:model-value="handleChangeValue({ [column.columnKey]: $event })"
        />
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import GroupBy from 'lodash/groupBy'
import ColumnMappingPicker from './column-mapping-picker.vue'

defineOptions({
  name: 'MappingStep',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  fileColumns: { type: Array, required: true },
  resourceColumns: { type: Array, required: true },
  moduleName: { type: String, required: true },
  uniqueIdentifiers: { type: Array, default: () => [] },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// Composables
const { t } = useI18n()
// Computed
const columnOptions = computed(() => {
  return props.fileColumns.map((c) => ({ text: c, key: c }))
})

const resourceColumnsGroupBy = computed(() => {
  return GroupBy(props.resourceColumns, 'groupName')
})

// Methods
const handleChangeValue = (change) => {
  emit('update:modelValue', {
    ...props.modelValue,
    ...change,
  })
  emit('change')
}
</script>

<style scoped>
.ant-table-small .ant-table-thead > tr > th {
  background-color: var(--neutral-lightest);
  font-weight: 600;
}
</style>

<template>
  <MRow>
    <MCol :size="12">
      <SelectedColumns
        v-model="columns"
        :disabled="disabled"
        :available-columns="availableColumns"
        :report-type="reportType"
      />
    </MCol>
    <MCol :size="12">
      <TabularColumnSelector
        v-if="['tabular', 'summary'].indexOf(reportType) >= 0 && !disabled"
        :columns="selectableColumns"
        :column-value="columns"
        @selected="handleColumnsSelected"
        @clear="handleClearColumns"
      />
      <MatrixColumnSelector
        v-if="reportType === 'matrix' && !disabled"
        :columns="selectableMatrixColumns"
        :report-selected-columns="columns"
        @selected="handleColumnsSelected"
        @clear="handleClearColumns"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import SelectedColumns from './selected-columns.vue'
import TabularColumnSelector from './tabular-column-selector.vue'
import MatrixColumnSelector from './matrix-column-selector.vue'

defineOptions({ name: 'ColumnSelection' })

const props = defineProps({
  modelValue: { type: Array, required: true },
  disabled: { type: Boolean, default: false },
  availableColumns: { type: Array, required: true },
  reportType: { type: String, required: true },
  blackListedColumns: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:model-value'])

const columns = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:model-value', value)
  },
})

const selectableColumns = computed(() => {
  const reportColumnKeys = props.modelValue.map((c) => c.key)
  return props.availableColumns.filter(
    (column) =>
      reportColumnKeys.indexOf(column.key) === -1 &&
      column.selectableColumn &&
      props.blackListedColumns.indexOf(column.key) === -1
  )
})

const selectableMatrixColumns = computed(() => {
  return props.availableColumns.filter(
    (column) => props.blackListedColumns.indexOf(column.key) === -1
  )
})

function handleColumnsSelected(selectedColumns) {
  emit('update:model-value', [...columns.value, ...selectedColumns])
}

function handleClearColumns() {
  emit('update:model-value', [])
}
</script>

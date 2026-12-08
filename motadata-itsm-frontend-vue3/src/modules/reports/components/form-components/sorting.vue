<template>
  <MRow>
    <MCol :size="4">
      <FlotoFormItem id="sort-order-picker" v-model="report.sortOrder" :label="t('sort_order')">
        <FlotoDropdownPicker
          v-model="report.sortOrder"
          :disabled="disabled"
          as-input
          :options="[
            { text: t('asc'), key: 'asc' },
            { text: t('desc'), key: 'desc' },
          ]"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.sortOrder" :size="4">
      <FlotoFormItem
        id="sort-by-picker"
        v-model="report.sortByColumn"
        :label="t('sort_by')"
        :rules="{ required: !disabled }"
      >
        <FlotoDropdownPicker
          v-model="report.sortByColumn"
          :disabled="disabled"
          as-input
          :options="sortOptions"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.sortOrder && sortByColumnValueOptions.length" :size="4">
      <FlotoFormItem
        id="column-value-picker"
        v-model="report.sortByColumnValue"
        :label="`${t('column_value')}`"
        :rules="{ required: !disabled }"
      >
        <FlotoDropdownPicker
          v-model="report.sortByColumnValue"
          :disabled="disabled"
          as-input
          :options="sortByColumnValueOptions"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.sortOrder" :size="4">
      <FlotoFormItem
        id="top-value"
        v-model="report.topCount"
        :label="`${t('top_value')}`"
        :rules="{ min_value: 0 }"
      >
        <MInputNumber v-model="report.topCount" :disabled="disabled" :precision="0" />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Sorting' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  availableColumns: { type: Array, required: true },
})

const emit = defineEmits(['update:model-value'])

// Inject reportContext from parent
const reportContext = inject('reportContext', {})

const report = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    return emit('update:model-value', v)
  },
})

const sortOptions = computed(() => {
  const columns = props.modelValue.columns.map((c) => c.key)
  return props.availableColumns.filter((c) => columns.indexOf(c.key) >= 0 && c.sorting)
})

const sortByColumnValueOptions = computed(() => {
  if (report.value.sortByColumn) {
    const column = report.value.columns.find((c) => c.key === report.value.sortByColumn)
    const selectedValues = column.values || []
    return (reportContext.columnValues[report.value.sortByColumn] || []).filter(
      (c) => selectedValues.length === 0 || selectedValues.indexOf(c.key) >= 0
    )
  }
  return []
})
</script>

<template>
  <ResizableTable
    style="line-height: undet"
    sticky-headers
    :use-scroll="false"
    :min-height="0"
    @resize-done="columnWidths = $event"
  >
    <table class="w-full item-list-table">
      <thead>
        <tr>
          <td
            v-for="(column, index) in columns"
            :key="column.key"
            class="sticky"
            :class="column.class"
            :style="columnStyle(column, index)"
            :data-initial-width="column.width"
            :align="column.align"
          >
            <div class="flex items-center">
              <span class="min-w-0 flex-1 text-ellipsis">
                {{ column.name }}
              </span>
            </div>
          </td>
        </tr>
      </thead>
      <MultipleFormItem v-model="attributes" as-table :can-add="false">
        <template #default="{ item, remove, add, isLastItem, isFirstItem, update }">
          <AttributeItem
            :key="item.guid"
            :item="item"
            :remove="remove"
            :update="update"
            :disabled="disabled"
            :column="availableColumns.find((a) => a.key === item.key)"
          />
        </template>
      </MultipleFormItem>
    </table>
  </ResizableTable>
</template>

<script setup>
import { ref, computed } from 'vue'
import MultipleFormItem from '@/components/multiple-form-item.vue'
import Pick from 'lodash/pick'
import ResizableTable from '@/components/table/resizable-table.vue'
import AttributeItem from './attribute-item.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  availableColumns: { type: [Array, Object], required: true },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const columns = [
  { name: `${t('attribute_name')}`, key: 'name' },
  { name: `${tc('value')}`, key: 'value' },
  ...(!props.disabled
    ? [
        {
          name: `${tc('action')}`,
          key: 'action',
          width: '100px',
        },
      ]
    : []),
]

const columnWidths = ref([])

const attributes = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const columnStyle = (column, index) => {
  return {
    width: `${columnWidths.value[index]}px`,
    ...Pick(column, ['minWidth']),
  }
}
</script>

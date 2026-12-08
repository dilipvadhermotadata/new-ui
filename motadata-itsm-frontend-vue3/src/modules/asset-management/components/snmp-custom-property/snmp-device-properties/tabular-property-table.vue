<template>
  <ResizableTable :use-scroll="false" sticky-headers :min-height="0">
    <table
      class="item-list-table report-preview-table w-full"
      :style="{ borderCollapse: 'separate' }"
    >
      <thead>
        <tr>
          <td
            v-for="column in tableColumns"
            :key="column.key"
            class="text-ellipsis sticky"
            :style="{ width: column.width }"
          >
            {{ column.name }}
          </td>
        </tr>
      </thead>
      <tbody>
        <template v-for="(rows, table) in tableRows" :key="table">
          <tr>
            <td
              :colspan="tableColumns.length - 1"
              class="header-column text-ellipsis sticky"
              style="top: 34px"
            >
              {{ tc('table') }}: {{ table }}
            </td>
            <td class="header-column text-ellipsis sticky flex" style="top: 34px">
              <EditTableNameDrawer
                :table-name="table"
                :properties="rows"
                :device-id="deviceId"
                @refresh="emit('refresh')"
              />
              <FlotoDeleteBtn
                size="lg"
                only-icon
                :message="t('confirm_delete_item', { item: tc('table') })"
                @confirm="bulkRemove(rows)"
              />
            </td>
          </tr>
          <tr v-for="row in rows" :key="row.id">
            <td
              v-for="column in tableColumns.filter((i) => i.key !== 'actions')"
              :key="column.key"
              class="text-ellipsis"
            >
              {{ row[column.key] }}
            </td>
            <td class="text-ellipsis">
              <span class="flex items-center">
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      variant="transparent"
                      :shadow="false"
                      class="small-icon-button"
                      @click="edit(row)"
                    >
                      <MIcon name="pencil" size="lg" />
                    </MButton>
                  </template>
                  {{ tc('edit') }}
                </MTooltip>
                <FlotoDeleteBtn
                  size="lg"
                  only-icon
                  :message="t('confirm_delete_item', { item: __tc('table_property') })"
                  @confirm="remove(row)"
                />
              </span>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </ResizableTable>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ResizableTable from '@/components/table/resizable-table.vue'
import EditTableNameDrawer from './edit-table-name-drawer.vue'
import GroupBy from 'lodash/groupBy'

defineOptions({ name: 'TabularPropertyTable' })

const { t, tc, __tc } = useI18n()
const emit = defineEmits(['refresh'])

const props = defineProps({
  items: {
    type: Array,
    default() {
      return []
    },
  },
  edit: { type: Function, default: undefined },
  remove: { type: Function, default: undefined },
  bulkRemove: { type: Function, default: undefined },
  deviceId: { type: Number, required: true },
})

const tableColumns = [
  {
    name: __tc('display_name'),
    key: 'oidLablel',
  },
  {
    name: __tc('oid'),
    key: 'oid',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

const tableRows = computed(() => {
  return GroupBy(props.items, 'tableName')
})
</script>

<style lang="less" scoped>
.header-column {
  font-weight: bold;
  background: var(--neutral-lightest) !important;
}
</style>

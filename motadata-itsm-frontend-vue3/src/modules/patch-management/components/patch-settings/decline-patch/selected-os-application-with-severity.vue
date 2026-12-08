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
              <span class="min-w-0 flex-1 text-ellipsis">{{ column.name }}</span>
            </div>
          </td>
        </tr>
      </thead>
      <tbody v-if="items.length">
        <tr v-for="item in items" :key="item.id">
          <td class="text-ellipsis">
            {{
              item.productId ? (osApplications.find((o) => o.id === item.productId) || {}).name : ''
            }}
          </td>
          <td>
            <PatchSeverityPicker
              multiple
              :model-value="item.severitySet"
              @change="($event) => emit('change', { ...item, severitySet: $event })"
            />
          </td>
          <td>
            <FlotoDeleteBtn
              :message="t('confirm_delete_item', { item: tc('application_patch') })"
              only-icon
              size="lg"
              @confirm="() => emit('remove', item)"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </ResizableTable>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Pick from 'lodash/pick'
import ResizableTable from '@components/table/resizable-table.vue'
import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'

defineOptions({ name: 'SelectedOsApplicationWithSeverity' })

const props = defineProps({
  items: { type: Array, default: () => [] },
  osApplications: { type: Array, default: () => [] },
})
const emit = defineEmits(['change', 'remove'])
const { t, tc } = useI18n()

const columns = [
  { name: tc('application_name'), key: 'applicationName', width: '200px' },
  { name: tc('severity'), key: 'severity' },
  { name: tc('action'), key: 'action', width: '100px' },
]
const columnWidths = ref([])

function columnStyle(column, index) {
  return { width: `${columnWidths.value[index]}px`, ...Pick(column, ['minWidth']) }
}
</script>

<template>
  <MRow :gutter="0" class="flex flex-col flex-1 min-h-0">
    <MCol class="flex flex-col flex-1 min-h-0">
      <h5 class="text-primary">{{ t('import_csv.preview') }}</h5>
      <div class="text-neutral-light">
        {{ t('import_csv.preview_instruction') }}
      </div>
      <MDivider />
      <div class="flex flex-1 flex-col min-h-0 overflow-hidden">
        <FlotoCrudContainer
          ref="list"
          :columns="previewColumns"
          prepend-new-item
          as-table
          :paging="false"
          :per-page="9999"
          :fetch-fn="fetchItems"
        >
          <template #Message="{ item }">
            <td>
              {{ item.Message }}
            </td>
          </template>
        </FlotoCrudContainer>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'PreviewStep',
})

// Props
const props = defineProps({
  previewData: {
    type: Array,
    default: () => [],
  },
  previewColumns: {
    type: Array,
    default: () => [],
  },
})

// Composables
const { t } = useI18n()

// Refs
const list = ref(null)

// Methods
const fetchItems = () => {
  return new Promise((resolve) => {
    const formattedItems = props.previewData.map((row, index) => {
      const item = {
        id: index,
      }
      Object.keys(row).forEach((key) => {
        item[key] = row[key] !== undefined && row[key] !== null ? row[key] : ''
      })
      return item
    })
    resolve({
      items: formattedItems,
      total: formattedItems.length,
    })
  })
}
</script>

<!-- <style scoped>
.ant-table-small .ant-table-thead > tr > th {
  background-color: var(--neutral-lightest);
  font-weight: 600;
}

.ant-table-tbody > tr > td {
  padding: 8px;
}
</style> -->

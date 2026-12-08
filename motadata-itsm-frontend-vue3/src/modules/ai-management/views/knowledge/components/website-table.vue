<template>
  <div class="flex flex-col h-full">
    <!-- Search -->
    <div class="border-b border-neutral-lighter pb-2">
      <MInput v-model="searchQuery" :placeholder="t('search')" class="!w-1/4 ml-2">
        <template #prefix>
          <MIcon name="search" class="text-neutral-light" />
        </template>
      </MInput>
    </div>

    <!-- Table -->
    <ResizableTable
      :disabled="false"
      sticky-headers
      :use-scroll="true"
      :min-height="0"
      class="flex-1"
      @resize-done="columnWidths = $event"
    >
      <table class="w-full website-table">
        <thead class="">
          <tr>
            <!-- <th
              class="p-3 text-left w-10 sticky top-0 z-10 border-b border-neutral-light"
            >
              <MCheckbox
                :checked="isAllSelected"
                :indeterminate="isPartiallySelected"
                @change="toggleSelectAll"
              />
            </th> -->
            <th
              v-for="(column, index) in columns"
              :key="column.key"
              class="p-3 text-left text-sm font-medium text-neutral sticky top-0 z-10 border-b border-neutral-light"
              :style="{ width: `${columnWidths[index]}px` }"
            >
              <div class="flex items-center">
                <span class="truncate flex-1" :title="column.title">
                  {{ column.title }}
                </span>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="page in filteredPages"
            :key="page.url"
            class="border-b border-neutral-lighter hover:bg-neutral-lightest cursor-pointer group last:border-b-0"
          >
            <!-- <td class="p-3">
              <MCheckbox
                :checked="selectedUrls.includes(page.url)"
                @change="toggleSelect(page)"
              />
            </td> -->
            <td class="p-3 text-sm">
              <div class="truncate" :title="page.url">
                <a
                  v-if="isUrl(page.url)"
                  :href="page.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="hover:underline"
                  @click.stop
                >
                  {{ page.url }}
                </a>
                <span v-else>{{ page.url }}</span>
              </div>
            </td>
            <td v-if="!hideStatus" class="p-3">
              <MTooltip>
                <template #trigger>
                  <MTag
                    :closable="false"
                    :variant="getStatusVariant(page.lastAiKnowledgeProcessingStatus)"
                  >
                    {{ t(page?.lastAiKnowledgeProcessingStatus) }}
                  </MTag>
                </template>
                {{ t(getStatusTooltip(page?.lastAiKnowledgeProcessingStatus)) }}
              </MTooltip>
            </td>
            <!-- <td class="p-3 text-sm text-neutral-light">
              {{ page.lastSync }}
            </td> -->
            <td v-if="showActions" class="p-3">
              <div class="flex items-center gap-2">
                <MButton
                  v-if="
                    !hideRetry && page.lastAiKnowledgeProcessingStatus?.toLowerCase() === 'failed'
                  "
                  variant="transparent"
                  shape="square"
                  size="small"
                  class="small-icon-button"
                  @click.stop="handleRetry(page)"
                >
                  <MTooltip>
                    <template #trigger>
                      <MIcon name="redo" class="text-primary" />
                    </template>
                    {{ t('retry') }}
                  </MTooltip>
                </MButton>
                <MButton
                  variant="transparent"
                  shape="square"
                  size="small"
                  class="small-icon-button"
                  @click.stop="handleEdit(page)"
                >
                  <MIcon name="pencil" class="text-neutral" />
                </MButton>
                <FlotoDeleteBtn
                  :message="t('confirm_delete_item', { item: tc('file') })"
                  @confirm="handleDelete(page)"
                >
                  <MButton
                    variant="transparent"
                    shape="square"
                    size="small"
                    class="small-icon-button"
                  >
                    <MIcon name="trash-alt" class="text-secondary-red" />
                  </MButton>
                </FlotoDeleteBtn>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Empty State -->
      <FlotoNoData v-if="filteredPages.length === 0" class="py-8"> </FlotoNoData>
    </ResizableTable>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ResizableTable from '@/components/table/resizable-table.vue'
import { getStatusTooltip, getStatusVariant } from '@/modules/ai-management/utils'

defineOptions({
  name: 'WebsiteTable',
})

const props = defineProps({
  pages: {
    type: Array,
    default: () => [],
  },
  showActions: {
    type: Boolean,
    default: false,
  },
  onEdit: {
    type: Function,
    default: null,
  },
  onDelete: {
    type: Function,
    default: null,
  },
  onRetry: {
    type: Function,
    default: null,
  },
  hideStatus: {
    type: Boolean,
    default: false,
  },
  hideRetry: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['edit', 'delete', 'retry'])

const { t, tc } = useI18n()

// State
const searchQuery = ref('')
const selectedUrls = ref([])
const columnWidths = ref([])
const sortKey = ref(null)
const sortOrder = ref(null) // 'asc' or 'desc'

// Columns Configuration
const columns = computed(() => {
  const cols = [
    { key: 'url', title: t('name'), sortable: true },
    ...(props.hideStatus
      ? []
      : [
          {
            key: 'lastAiKnowledgeProcessingStatus',
            title: t('status'),
            sortable: true,
          },
        ]),
    // { key: "lastSync", title: t("last_sync"), sortable: true },
  ]

  if (props.showActions) {
    cols.push({ key: 'actions', title: t('actions'), sortable: false })
  }

  return cols
})

// Computed
const filteredPages = computed(() => {
  let result = [...props.pages]

  // Filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter((page) => page.url.toLowerCase().includes(query))
  }

  // Sort
  if (sortKey.value && sortOrder.value) {
    result.sort((a, b) => {
      const valA = a[sortKey.value]?.toString().toLowerCase() || ''
      const valB = b[sortKey.value]?.toString().toLowerCase() || ''
      if (valA < valB) return sortOrder.value === 'asc' ? -1 : 1
      if (valA > valB) return sortOrder.value === 'asc' ? 1 : -1
      return 0
    })
  }

  return result
})

const isAllSelected = computed(() => {
  return (
    filteredPages.value.length > 0 &&
    filteredPages.value.every((p) => selectedUrls.value.includes(p.url))
  )
})

const isPartiallySelected = computed(() => {
  return (
    selectedUrls.value.length > 0 &&
    !isAllSelected.value &&
    filteredPages.value.some((p) => selectedUrls.value.includes(p.url))
  )
})

// Methods
const toggleSelect = (page) => {
  const index = selectedUrls.value.indexOf(page.url)
  if (index >= 0) {
    selectedUrls.value.splice(index, 1)
  } else {
    selectedUrls.value.push(page.url)
  }
}

const toggleSelectAll = () => {
  if (isAllSelected.value) {
    selectedUrls.value = []
  } else {
    selectedUrls.value = filteredPages.value.map((p) => p.url)
  }
}

const handleSort = (key) => {
  if (sortKey.value === key) {
    if (sortOrder.value === 'asc') sortOrder.value = 'desc'
    else {
      sortKey.value = null
      sortOrder.value = null
    }
  } else {
    sortKey.value = key
    sortOrder.value = 'asc'
  }
}

const getSortIcon = (key) => {
  if (sortKey.value !== key) return 'sort'
  return sortOrder.value === 'asc' ? 'sort-up' : 'sort-down'
}

const isUrl = (url) => {
  if (!url) return false
  return /^https?:\/\//.test(url)
}

const handleEdit = (page) => {
  if (props.onEdit) {
    props.onEdit(page)
  } else {
    emit('edit', page)
  }
}

const handleDelete = (page) => {
  if (props.onDelete) {
    props.onDelete(page)
  } else {
    emit('delete', page)
  }
}

const handleRetry = (page) => {
  if (props.onRetry) {
    props.onRetry(page)
  } else {
    emit('retry', page)
  }
}
</script>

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
      <table class="w-full article-table">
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
                <span class="truncate flex-1" :title="column.name">
                  {{ column.name }}
                </span>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="article in filteredArticles"
            :key="article.id"
            class="border-b border-neutral-lighter hover:bg-neutral-lightest cursor-pointer group"
          >
            <!-- <td class="p-3">
              <MCheckbox
                :checked="selectedIds.includes(article.id)"
                @change="toggleSelect(article)"
              />
            </td> -->
            <td class="p-3 text-sm">
              <ResourceListTitle
                :name="article.name"
                external-link
                :link="{
                  name: 'knowledge.read',
                  params: { id: article.id },
                }"
              />
            </td>
            <td class="p-3 text-sm">
              <div class="truncate">{{ article.subject }}</div>
            </td>
            <td class="p-3 text-sm">
              <div class="truncate">{{ article.folderName }}</div>
            </td>
            <td v-if="showActions" class="p-3">
              <div class="flex items-center gap-2">
                <FlotoDeleteBtn
                  :message="t('confirm_delete_item', { item: tc('article') })"
                  @confirm="handleDelete(article)"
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

      <FlotoNoData v-if="filteredArticles.length === 0" class="py-8"> </FlotoNoData>
    </ResizableTable>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ResizableTable from '@/components/table/resizable-table.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'

defineOptions({
  name: 'ArticleTable',
})

const props = defineProps({
  articles: {
    type: Array,
    default: () => [],
  },
  showActions: {
    type: Boolean,
    default: false,
  },
  onDelete: {
    type: Function,
    default: null,
  },
})

const emit = defineEmits(['delete'])

const { t, tc } = useI18n()

// State
const searchQuery = ref('')
const selectedIds = ref([])
const columnWidths = ref([])
const sortKey = ref(null)
const sortOrder = ref(null) // 'asc' or 'desc'

// Columns Configuration
const columns = computed(() => {
  const cols = [
    { key: 'name', name: t('id'), sortable: true },
    { key: 'subject', name: t('subject'), sortable: true },
    { key: 'folderName', name: t('folder'), sortable: true },
  ]

  if (props.showActions) {
    cols.push({ key: 'actions', name: t('actions'), sortable: false })
  }

  return cols
})

// Computed
const filteredArticles = computed(() => {
  let result = [...props.articles]

  // Filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(
      (article) =>
        article.name?.toLowerCase().includes(query) ||
        article.subject?.toLowerCase().includes(query) ||
        article.folderName?.toLowerCase().includes(query)
    )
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
    filteredArticles.value.length > 0 &&
    filteredArticles.value.every((a) => selectedIds.value.includes(a.id))
  )
})

const isPartiallySelected = computed(() => {
  return (
    selectedIds.value.length > 0 &&
    !isAllSelected.value &&
    filteredArticles.value.some((a) => selectedIds.value.includes(a.id))
  )
})

// Methods
const toggleSelect = (article) => {
  const index = selectedIds.value.indexOf(article.id)
  if (index >= 0) {
    selectedIds.value.splice(index, 1)
  } else {
    selectedIds.value.push(article.id)
  }
}

const toggleSelectAll = () => {
  if (isAllSelected.value) {
    selectedIds.value = []
  } else {
    selectedIds.value = filteredArticles.value.map((a) => a.id)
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

const handleDelete = (article) => {
  if (props.onDelete) {
    props.onDelete(article)
  } else {
    emit('delete', article)
  }
}
</script>

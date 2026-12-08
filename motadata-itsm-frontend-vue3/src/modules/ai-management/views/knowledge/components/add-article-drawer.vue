<template>
  <MDrawer v-model:visible="drawerVisible" width="600px" @close="handleClose">
    <template #trigger><span></span> </template>
    <template #title>
      <div class="flex flex-col">
        <h5 class="mb-0 font-medium">{{ t('add_articles') }}</h5>
        <p class="text-neutral-light font-normal text-sm mb-0">
          {{ t('select_articles_from_knowledge_base') }}
        </p>
      </div>
    </template>

    <div
      class="flex flex-col border rounded-lg border-neutral-lighter m-4 overflow-hidden h-[calc(100%-2rem)]"
    >
      <!-- Search and Filters -->
      <div class="border-b border-neutral-lighter">
        <div class="flex justify-between items-center bg-neutral-lightest px-3 py-4 rounded-t-lg">
          <span class="font-medium">{{ t('available_articles') }}</span>
          <span class="text-neutral-light text-sm">
            {{
              t('articles_selected_info', {
                selected: selectedCount,
                total: totalArticles,
              })
            }}
          </span>
        </div>
        <div class="p-2 w-1/2">
          <MInput v-model="searchQuery" :placeholder="t('search')">
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto custom-scrollbar">
        <div class="flex items-center gap-2 px-3 py-2 border-b border-neutral-lighter">
          <MCheckbox
            :checked="isAllSelected"
            :indeterminate="isAllIndeterminate"
            :disabled="totalArticles === 0"
            @update:checked="toggleSelectAll"
          />
          <span class="text-sm">{{ t('select_all') }}</span>
        </div>
        <MCollapse
          v-model:activeKey="activeFolders"
          :bordered="false"
          class="folders-collapse collapse-menu-icon"
        >
          <MCollapsePanel v-for="folder in filteredFolders" :key="folder.id">
            <template #header>
              <div class="flex items-center gap-2">
                <MCheckbox
                  :checked="isFolderSelected(folder)"
                  :indeterminate="isFolderIndeterminate(folder)"
                  :disabled="folder.articles.length === 0"
                  @update:checked="(val) => toggleFolder(folder, val)"
                  @click.stop
                />
                <MIcon
                  name="folder"
                  size="xl"
                  class="text-primary !flex items-center justify-center"
                />
                <span>{{ folder.name }}</span>
              </div>
            </template>
            <div class="">
              <template v-if="folder.articles.length > 0">
                <div
                  v-for="article in folder.articles"
                  :key="article.id"
                  class="flex items-center py-2 border-b border-dashed border-neutral-lighter last:border-0 hover:bg-neutral-lightest transition-colors px-2 rounded cursor-pointer"
                  @click="toggleArticle(article)"
                >
                  <MCheckbox
                    :checked="isArticleSelected(article.id)"
                    @update:checked="(val) => toggleArticle(article, val)"
                    @click.stop
                  />
                  <ResourceListTitle
                    :name="article.name"
                    class="w-full ml-2"
                    :subject="article.subject"
                    external-link
                    :link="{
                      name: 'knowledge.read',
                      params: { id: article.id },
                    }"
                  />
                </div>
              </template>
              <div v-else-if="folder.loaded" class="py-4 pr-4">
                <FlotoNoData />
              </div>
            </div>
          </MCollapsePanel>
        </MCollapse>

        <!-- Empty State -->
        <div
          v-if="filteredFolders.length === 0"
          class="flex flex-col items-center justify-center py-10 text-neutral-light"
        >
          <FlotoNoData />
        </div>
      </div>
    </div>
    <template #footer>
      <div class="flex justify-end gap-3">
        <MButton variant="default" @click="handleReset">
          {{ t('reset') }}
        </MButton>
        <MButton
          variant="primary"
          @click="handleAdd"
          :disabled="selectedCount === 0"
          :loading="addingArticles"
        >
          {{ t('add_article') }}
        </MButton>
      </div>
    </template>
  </MDrawer>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { addKbArticlesToAiKnowledgeSetApi } from '@/modules/ai-management/ai-management-api'
import { searchFoldersApi } from '@/modules/knowledge/components/folder/folder-api'
import { searchKnowledgeApi } from '@/modules/knowledge/knowledge-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import constants from '@/constants'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'AddArticleDrawer' })

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  existingArticles: {
    type: Array,
    default: () => [],
  },
  collectionId: {
    type: [Number, String],
    default: null,
  },
  sourceType: {
    type: String,
    default: 'kb',
  },
})

const emit = defineEmits(['update:visible', 'add', 'refresh'])

const { t } = useI18n()
const modulesStore = useModulesStore()

// State
const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

const searchQuery = ref('')
const activeFolders = ref([])
const selectedArticlesMap = ref(new Set()) // Using Set for efficient lookup

// Mock Data Generation (Dummy API)
const folders = ref([])
const loadingFolders = ref(false)
const addingArticles = ref(false)

const fetchFolders = async () => {
  loadingFolders.value = true
  try {
    const res = await searchFoldersApi(constants.KNOWLEDGE, { publicOnly: false }, 1000, 0)
    folders.value = (res.items || []).map((f) => ({
      ...f,
      articles: [],
      loading: false,
      loaded: false,
    }))

    if (folders.value.length > 0) {
      activeFolders.value = [folders.value[0].id]
      fetchFolderArticles(folders.value[0].id)
    }
  } catch (error) {
    console.error('Failed to fetch folders:', error)
  } finally {
    loadingFolders.value = false
  }
}

const fetchFolderArticles = async (folderId) => {
  const folder = folders.value.find((f) => f.id === folderId)
  if (!folder || folder.loaded || folder.loading) return

  folder.loading = true
  try {
    // Only show published articles in the picker (exclude drafts).
    const publishedQual = buildRelationalQualificationStructure(
      'knowledge.kbStatus',
      'equal',
      'published',
      'enum'
    )
    const res = await searchKnowledgeApi({ folderId }, [publishedQual], 1000, 0)
    folder.articles = res.items || []
    folder.loaded = true
  } catch (error) {
    console.error('Failed to fetch folder articles:', error)
  } finally {
    folder.loading = false
  }
}

// Computed
const existingArticleIds = computed(() => new Set((props.existingArticles || []).map((a) => a.id)))

const getSelectableArticles = (folder) =>
  folder.articles.filter((a) => !existingArticleIds.value.has(a.id))

const filteredFolders = computed(() => {
  // Always filter out the Trash folder
  const baseFolders = folders.value
    .filter((f) => (f.name || '').toLowerCase() !== 'trash')
    .map((f) => (existingArticleIds.value.size ? { ...f, articles: getSelectableArticles(f) } : f))

  if (!searchQuery.value) return baseFolders

  const query = searchQuery.value.toLowerCase()
  return baseFolders
    .map((folder) => {
      // If folder name matches, show all articles
      if (folder.name.toLowerCase().includes(query)) {
        return folder
      }
      // Otherwise filter articles
      const matchingArticles = folder.articles.filter((a) =>
        (a.subject || a.name || '').toLowerCase().includes(query)
      )
      return {
        ...folder,
        articles: matchingArticles,
      }
    })
    .filter((folder) => folder.name.toLowerCase().includes(query) || folder.articles.length > 0)
})

const totalArticles = computed(() => {
  return folders.value.reduce((acc, folder) => acc + getSelectableArticles(folder).length, 0)
})

const selectedCount = computed(() => selectedArticlesMap.value.size)

// Visible articles based on current search filter
const visibleArticleIds = computed(() => {
  return filteredFolders.value.flatMap((f) => f.articles.map((a) => a.id))
})

const visibleTotal = computed(() => visibleArticleIds.value.length)

const visibleSelectedCount = computed(() => {
  return visibleArticleIds.value.filter((id) => selectedArticlesMap.value.has(id)).length
})

const isAllSelected = computed(() => {
  return visibleTotal.value > 0 && visibleSelectedCount.value === visibleTotal.value
})

const isAllIndeterminate = computed(() => {
  return visibleSelectedCount.value > 0 && visibleSelectedCount.value < visibleTotal.value
})

const selectingAll = ref(false)

const toggleSelectAll = async (checked) => {
  if (!checked) {
    // Only deselect visible/filtered articles
    visibleArticleIds.value.forEach((id) => selectedArticlesMap.value.delete(id))
    return
  }
  // Fetch articles for filtered folders that haven't been loaded yet
  selectingAll.value = true
  try {
    const unloadedFolders = filteredFolders.value.filter((f) => !f.loaded && !f.loading)
    await Promise.all(unloadedFolders.map((f) => fetchFolderArticles(f.id)))
    // Select only visible/filtered articles
    visibleArticleIds.value.forEach((id) => selectedArticlesMap.value.add(id))
  } finally {
    selectingAll.value = false
  }
}

// Methods
const handleClose = () => {
  drawerVisible.value = false
}

const handleSearch = () => {
  // Search is reactive already, but can add debounce logic here if real API
}

const isArticleSelected = (id) => {
  return selectedArticlesMap.value.has(id)
}

const toggleArticle = (article, forcedState = null) => {
  if (forcedState !== null) {
    if (forcedState) selectedArticlesMap.value.add(article.id)
    else selectedArticlesMap.value.delete(article.id)
  } else {
    // Toggle
    if (selectedArticlesMap.value.has(article.id)) {
      selectedArticlesMap.value.delete(article.id)
    } else {
      selectedArticlesMap.value.add(article.id)
    }
  }
}

const isFolderSelected = (folder) => {
  if (folder.articles.length === 0) return false
  return folder.articles.every((a) => selectedArticlesMap.value.has(a.id))
}

const isFolderIndeterminate = (folder) => {
  if (folder.articles.length === 0) return false
  const selectedCount = folder.articles.filter((a) => selectedArticlesMap.value.has(a.id)).length
  return selectedCount > 0 && selectedCount < folder.articles.length
}

const toggleFolder = async (folder, checked) => {
  if (!checked) {
    folder.articles.forEach((a) => selectedArticlesMap.value.delete(a.id))
    return
  }
  // Fetch articles first if not loaded
  if (!folder.loaded) {
    await fetchFolderArticles(folder.id)
  }
  // filteredFolders yields copies, so re-resolve to see articles fetched above
  const current = filteredFolders.value.find((f) => f.id === folder.id) || folder
  current.articles.forEach((a) => selectedArticlesMap.value.add(a.id))
}

const handleReset = () => {
  selectedArticlesMap.value.clear()
  searchQuery.value = ''
}

const handleAdd = async () => {
  if (selectedCount.value === 0) return

  const kbIds = Array.from(selectedArticlesMap.value)

  // If collectionId is provided, perform the API call
  if (props.collectionId) {
    addingArticles.value = true
    try {
      await addKbArticlesToAiKnowledgeSetApi(parseInt(props.collectionId, 10), kbIds)
      emit('refresh', props.sourceType || 'kb')
      handleClose()
      handleReset()
    } catch (error) {
      console.error('Failed to add articles:', error)
    } finally {
      addingArticles.value = false
    }
    return
  }

  // Fallback for standalone usage if any
  const selectedArticles = []
  folders.value.forEach((folder) => {
    ;(folder.articles || []).forEach((article) => {
      if (selectedArticlesMap.value.has(article.id)) {
        selectedArticles.push({
          ...article,
          folder: folder.name,
        })
      }
    })
  })

  emit('add', selectedArticles)
  handleClose()
  handleReset()
}

// Methods for expansion
watch(activeFolders, (newVal) => {
  // Normalize to array for consistent handling
  const folderIds = Array.isArray(newVal) ? newVal : [newVal]
  folderIds.forEach((folderId) => {
    if (folderId != null) {
      const numericFolderId = typeof folderId === 'string' ? parseInt(folderId, 10) : folderId
      fetchFolderArticles(numericFolderId)
    }
  })
})

// Watch for visible to reset or sync with existing if needed
watch(
  () => props.visible,
  (val) => {
    if (val) {
      handleReset()
      if (folders.value.length === 0) {
        fetchFolders()
      } else {
        // Optionally re-fetch folders or just ensure first one is active
        if (folders.value.length > 0) {
          activeFolders.value = [folders.value[0].id]
          fetchFolderArticles(folders.value[0].id)
        }
      }
    }
  }
)

onMounted(() => {
  if (props.visible) {
    fetchFolders()
  }
})
</script>

<style scoped>
/* Custom scrollbar class if not global */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f1f1f1;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #ccc;
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #aaa;
}

:deep(.m-drawer-body) {
  padding: 0;
  overflow: hidden;
}
</style>

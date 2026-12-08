<template>
  <MModal
    :visible="visible"
    :title="t('move_to_folder')"
    width="500px"
    centered
    closable
    @cancel="handleCancel"
    overlayClassName="collapse-modal"
  >
    <template #title>
      <div class="flex items-center">
        <h5 class="">{{ t('move_to_folder') }}</h5>
      </div>
    </template>
    <div class="move-to-folder-container">
      <!-- Search Input (Optional, but useful) -->
      <div class="mb-4">
        <MInput v-model="searchQuery" :placeholder="t('search_folders')" clearable>
          <template #prefix>
            <MIcon name="search" class="text-neutral-light" />
          </template>
        </MInput>
      </div>

      <!-- Folders List -->
      <FlotoScrollView class="max-h-[400px]" @ps-y-reach-end="handleLoadMore">
        <FlotoContentLoader :loading="loading">
          <div
            v-for="folder in filteredFolders"
            :key="folder.id"
            class="folder-item"
            :class="{ selected: selectedFolderId === folder.id }"
            @click="selectFolder(folder.id)"
          >
            <div
              class="flex items-center gap-3 py-2 px-3 rounded hover:bg-neutral-lighter cursor-pointer transition-colors"
            >
              <MCheckbox
                :checked="selectedFolderId === folder.id"
                @update:checked="selectFolder(folder.id)"
              />
              <div
                class="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0"
              >
                <MIcon name="folder" class="text-primary" size="lg" />
              </div>
              <div class="flex-1 min-w-0">
                <div class="font-medium text-sm truncate">
                  {{ folder.name }}
                </div>
                <div class="text-xs text-neutral-light truncate">
                  {{ folder.description || '---' }}
                </div>
              </div>
            </div>
          </div>
          <FlotoNoData v-if="filteredFolders.length === 0 && !loading" />
        </FlotoContentLoader>
        <div v-if="loadingMore" class="py-4 flex justify-center">
          <MIcon name="loading" spin class="text-primary" />
        </div>
      </FlotoScrollView>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <MButton variant="default" @click="handleCancel">
          {{ t('cancel') }}
        </MButton>
        <MButton
          variant="primary"
          :disabled="!selectedFolderId || processing"
          :loading="processing"
          @click="handleMove"
        >
          {{ t('move') }}
        </MButton>
      </div>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAiFoldersApi, updateAiKnowledgeSetApi } from '@/modules/ai-management/ai-management-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import debounce from 'lodash/debounce'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  collection: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['update:visible', 'success'])

const { t } = useI18n()

const loading = ref(false)
const loadingMore = ref(false)
const processing = ref(false)
const folders = ref([])
const searchQuery = ref('')
const selectedFolderId = ref(null)
const offset = ref(0)
const limit = 10
const hasMore = ref(true)

const fetchFolders = async (isLoadMore = false) => {
  if (isLoadMore) {
    if (loadingMore.value || !hasMore.value) return
    loadingMore.value = true
    offset.value += limit
  } else {
    loading.value = true
    offset.value = 0
    folders.value = []
    hasMore.value = true
  }

  try {
    const qualDetails = searchQuery.value
      ? {
          type: 'FlatQualificationRest',
          quals: [
            buildRelationalQualificationStructure(
              'name',
              'contains',
              searchQuery.value,
              'string',
              'db'
            ),
          ],
        }
      : {}

    const res = await getAiFoldersApi(qualDetails, limit, offset.value)
    const newItems = res.items || []

    if (isLoadMore) {
      folders.value = [...folders.value, ...newItems]
    } else {
      folders.value = newItems
    }

    hasMore.value = folders.value.length < res.total
  } catch (error) {
    console.error('Failed to fetch folders:', error)
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

const handleLoadMore = () => {
  fetchFolders(true)
}

const debouncedFetch = debounce(() => {
  fetchFolders()
}, 300)

const filteredFolders = computed(() => {
  let list = folders.value

  // Filter out the current folder
  if (props.collection?.folderId) {
    list = list.filter((f) => f.id !== props.collection.folderId)
  }

  return list
})

const selectFolder = (id) => {
  selectedFolderId.value = id
}

const handleCancel = () => {
  emit('update:visible', false)
}

const handleMove = async () => {
  if (!props.collection?.id || !selectedFolderId.value) return

  processing.value = true
  try {
    await updateAiKnowledgeSetApi(props.collection.id, {
      ...props.collection,
      folderId: selectedFolderId.value,
    })
    emit('success')
    handleCancel()
  } catch (error) {
    console.error('Failed to move collection:', error)
  } finally {
    processing.value = false
  }
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      fetchFolders()
      selectedFolderId.value = null
      searchQuery.value = ''
    }
  }
)

watch(searchQuery, (val) => {
  debouncedFetch()
})
</script>

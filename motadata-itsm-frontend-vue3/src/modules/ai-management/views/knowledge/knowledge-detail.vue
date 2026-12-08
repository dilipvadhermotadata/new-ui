<template>
  <AdminPage :remove-scroll="true" class="font-semibold">
    <div class="flex flex-col flex-1 min-h-0">
      <FlotoCrudContainer
        ref="crudContainerRef"
        :restore-through-refresh="false"
        :fetch-fn="fetchCollections"
        :update-fn="updateCollection"
        :delete-fn="deleteCollection"
        :create-fn="createCollection"
        :show-no-data="false"
        :immediate="true"
        :module-name="moduleName"
        :resource-name="tc('collections', 2)"
        :page="currentPage"
        class="h-100 resource-list-table-layout"
        @items-received="handleNewItemsReceived"
      >
        <template #add-controls="{ refreshList }">
          {{ storeRefreshList(refreshList) }}
          <!-- Page Header -->
          <!-- <FlotoPageHeader
            class="px-4"
            :use-padding="false"
            :title="tc('ai_knowledge_collections')"
          >
            <template #after-title>
              <p class="text-neutral-light text-sm mb-0">
                {{ t("ai_knowledge_collections_description") }}
              </p>
            </template>
          </FlotoPageHeader> -->

          <!-- Breadcrumb -->
          <div class="flex items-center gap-2 px-4 py-2 text-sm">
            <router-link :to="backLink" class="text-primary hover:underline cursor-pointer">
              {{ t('all_folder') }}
            </router-link>
            <MIcon name="chevron-right" size="sm" class="text-neutral-light" />
            <span class="text-neutral">{{ folderTitle }}</span>
          </div>

          <!-- Toolbar -->
          <div class="flex w-full gap-10 px-4">
            <div class="flex-1 flex gap-1 items-center">
              <div class="flex-1">
                <FlotoSearchBar
                  class="w-full"
                  :module-name="Constants.AI_KNOWLEDGE_SET"
                  :model-value="searchCriteria"
                  :allow-keywords="false"
                  :persist-criteria="true"
                  :prevent-supported-api="true"
                  placeholder="Select field or enter a keyword to search..."
                  @change="refreshList"
                />
              </div>

              <!-- Filter Dropdown -->
              <FlotoDropdownPicker
                :model-value="selectedFilter"
                :options="filterOptions"
                @update:model-value="handleFilterChange($event, refreshList)"
              >
                <template #trigger="{ toggle }">
                  <MButton variant="default" class="!flex items-center h-full" @click="toggle">
                    <span>{{ selectedFilter?.systemName }}</span>
                    <MIcon name="filter" size="md" />
                  </MButton>
                </template>
              </FlotoDropdownPicker>

              <!-- View Toggle -->
              <MButton
                variant="default"
                shape="square"
                class="!flex items-center h-full !px-2"
                @click="toggleViewMode"
              >
                <MIcon :name="viewMode === 'grid' ? 'listView' : 'card-view'" />
              </MButton>
            </div>

            <div class="flex items-center gap-2">
              <!-- Create Collection -->
              <MButton variant="primary" @click="handleCreateCollection">
                <MIcon name="folder-plus" class="mr-1" />
                {{ t('create_collection') }}
              </MButton>
            </div>
          </div>
        </template>

        <template #form>
          <span />
        </template>

        <template #before-list>
          <MRow v-if="bulkUpdateErrors?.length" class="!px-4">
            <MCol>
              <MAlert type="error" banner>
                <b
                  class="text-secondary-red text-underline mr-1"
                  style="text-decoration: underline"
                >
                  {{ bulkUpdateErrors.length }}
                </b>
                {{
                  t('bulk_update_error', {
                    resource: tc(moduleName, bulkUpdateErrors.length),
                  })
                }}
                <template #close-btn>
                  <MIcon
                    class="opacity-75 md-text-regular"
                    name="times"
                    @click="bulkUpdateErrors = null"
                  />
                </template>
              </MAlert>
            </MCol>
          </MRow>
        </template>

        <template #bulk-actions="slotData">
          <BulkActions
            v-bind="slotData"
            :module-name="moduleName"
            :mode="bulkActionsMode"
            @bulk-update-error="bulkUpdateErrors = $event"
          />
        </template>

        <template #list-items="listSlotData">
          <div class="w-full flex flex-col flex-1">
            <!-- Grid View -->
            <MRow v-if="viewMode === 'grid'" :gutter="[16, 16]" class="px-4 mt-2">
              <MCol v-for="collection in listSlotData.items" :key="collection.id" :span="8">
                <CollectionCard
                  :collection="collection"
                  :is-archived="isArchived"
                  @click="handleCardClick"
                  @edit="handleEditCollection"
                  @delete="handleDeleteCollection(collection, listSlotData.removeItem)"
                  @archive="handleRestoreCollection"
                  @restore="handleRestoreCollection"
                  @status-change="handleStatusChange"
                  @move-to-folder="handleMoveToFolder"
                />
              </MCol>
            </MRow>

            <!-- List View -->
            <div v-else class="w-full flex flex-col flex-1">
              <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
                <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
                  <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                    <FlotoScrollView>
                      <div
                        class="flex flex-col min-w-0"
                        :class="{ 'flex-1': listSlotData.items.length === 0 }"
                      >
                        <ListTable
                          v-if="listSlotData.items.length >= 0"
                          :key="`${columns.length}`"
                          :shrink-table="true"
                          selectable
                          :resource-name="tc('knowledge_collection', 2)"
                          :columns="columns"
                          view="list"
                          show-no-data
                          v-bind="listSlotData"
                          @update="listSlotData.update"
                          @item-click="listSlotData.activateItem"
                        >
                          <template #row="rowSlotData">
                            <CollectionTableRow
                              v-bind="rowSlotData"
                              :update="rowSlotData.update"
                              :is-archived="isArchived"
                              @edit="handleEditCollection"
                              @delete="
                                handleDeleteCollection(rowSlotData.item, listSlotData.removeItem)
                              "
                              @archive="handleRestoreCollection"
                              @restore="handleRestoreCollection"
                              @status-change="handleStatusChange"
                              @move-to-folder="handleMoveToFolder"
                            />
                          </template>
                        </ListTable>
                      </div>
                    </FlotoScrollView>
                  </FlotoFixedView>
                </MCol>
              </MRow>
            </div>

            <!-- No Data -->
            <div
              v-if="listSlotData.items.length === 0 && viewMode === 'grid'"
              class="flex items-center justify-center flex-1 px-4"
            >
              <FlotoNoData :size="listSlotData.messageSize" />
            </div>
          </div>
        </template>
      </FlotoCrudContainer>

      <!-- Drawers -->
      <CreateCollectionDrawer
        v-model:visible="createCollectionVisible"
        :folderId="folderId"
        :item="currentCollection"
        @create="handleCollectionCreated"
        @update="handleCollectionUpdated"
      />

      <MoveToFolderModal
        v-model:visible="moveToFolderVisible"
        :collection="currentCollection"
        @success="handleMoveSuccess"
      />
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import { useModules } from '@/composables/useModules'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import ListTable from '@/components/table/list-table.vue'
import CollectionCard from './components/collection-card.vue'
import CollectionTableRow from './components/collection-table-row.vue'
import CreateCollectionDrawer from './components/create-collection-drawer.vue'
import MoveToFolderModal from './components/MoveToFolderModal.vue'
import BulkActions from '@/modules/ai-management/components/bulk-actions.vue'
import { transformSearchCriteriasForServer, isArchivedQualExist } from '@/data/search'
import {
  getAiFolderApi,
  getAiKnowledgeSetsApi,
  bulkRestoreApi,
  updateAiKnowledgeSetApi,
  deleteAiKnowledgeSetApi,
} from '@/modules/ai-management/ai-management-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import Constants from '@/constants'

defineOptions({
  name: 'AiKnowledgeDetail',
})

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const modules = useModules()

const pageComputed = usePageComputed()
const pageMethods = usePageMethods()

// State
const viewMode = ref('grid')
const folderTitle = ref('')
const folderId = ref(null)
const createCollectionVisible = ref(false)
const moveToFolderVisible = ref(false)
const currentCollection = ref(null)
const searchCriteria = ref([])
const moduleName = Constants.AI_KNOWLEDGE_SET
const isArchived = ref(false)
const crudContainerRef = ref(null)
const currentPage = ref(1)
const bulkUpdateErrors = ref(null)
const refreshListFn = ref(null)

// Filter options
const filterOptions = ref([
  {
    key: 'all',
    text: 'All',
    name: 'All',
    systemName: 'All',
    value: 'all',
    qualification: null,
  },
  {
    key: 'archive',
    text: 'Archive',
    name: 'Archive',
    systemName: 'Archive',
    value: 'archive',
    qualification: {
      type: 'FlatQualificationRest',
      quals: [buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db')],
    },
  },
])

const selectedFilter = ref(filterOptions.value[0])

// Computed
const exactModuleName = computed(() => moduleName)

const searchCriterias = computed(() => {
  const key = `${exactModuleName.value}SearchCriterias`
  const getter = pageComputed[key]
  return getter ? getter() : undefined
})

const aiKnowledgeSetPageData = computed(() => {
  const key = `${exactModuleName.value}PageData`
  const getter = pageComputed[key]
  return getter ? getter() || {} : {}
})

currentPage.value = restoredPageFrom(aiKnowledgeSetPageData.value)

const bulkActionsMode = computed(() => {
  if (selectedFilter.value?.value === 'archive') return 'archive'
  return undefined
})

const backLink = computed(() => {
  return modules.getModuleRoute('ai-knowledge')
})

// Columns for list view
const columns = computed(() => [
  {
    key: 'title',
    name: t('title'),
    sortable: true,
    default: true,
    order: 1,
  },
  {
    key: 'description',
    name: t('description'),
    sortable: false,
    default: true,
    order: 2,
  },
  {
    key: 'totalKb',
    name: t('articles'),
    sortable: true,
    default: true,
    order: 3,
  },
  {
    key: 'totalWebsite',
    name: t('website'),
    sortable: true,
    default: true,
    order: 4,
  },
  {
    key: 'totalFile',
    name: t('files'),
    sortable: true,
    default: true,
    order: 5,
  },
  {
    key: 'enabled',
    name: t('status'),
    sortable: false,
    default: true,
    order: 7,
  },
  {
    key: 'actions',
    name: t('actions'),
    sortable: false,
    default: true,
    order: 8,
    class: 'text-right',
  },
])

const toggleViewMode = () => {
  viewMode.value = viewMode.value === 'grid' ? 'list' : 'grid'
}

const storeRefreshList = (refreshList) => {
  refreshListFn.value = refreshList
  return ''
}

const handleFilterChange = (selectedValue, refreshList) => {
  // Find the full filter object
  let fullFilter = selectedValue

  if (typeof selectedValue === 'string' || typeof selectedValue === 'number') {
    fullFilter = filterOptions.value.find((option) => option.value === selectedValue)
  }

  selectedFilter.value = fullFilter
  isArchived.value = fullFilter?.value === 'archive'

  if (refreshList) {
    refreshList()
  }
}

const handleCreateCollection = () => {
  currentCollection.value = null
  createCollectionVisible.value = true
}

const handleCollectionCreated = () => {
  // Refresh the list after creating a collection
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleCollectionUpdated = () => {
  // Refresh the list after updating a collection
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleCardClick = (collection) => {
  // Navigate to collection element details
  router.push(
    modules.getModuleRoute('ai-knowledge', 'collection-element', {
      params: { folderId: folderId.value, id: collection.id },
    })
  )
}

const handleEditCollection = (collection) => {
  currentCollection.value = collection
  createCollectionVisible.value = true
}

const handleDeleteCollection = () => {
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleRestoreCollection = async () => {
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleMoveToFolder = (collection) => {
  currentCollection.value = collection
  moveToFolderVisible.value = true
}

const handleMoveSuccess = () => {
  // Refresh the list after moving to folder
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleStatusChange = async ({ collection, status }) => {
  try {
    await updateAiKnowledgeSetApi(collection.id, {
      enabled: status,
    })

    if (refreshListFn.value) {
      refreshListFn.value()
    }
  } catch (error) {
    console.error('Failed to update collection status:', error)
  }
}

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  const key = `${exactModuleName.value}SetListIds`
  const setter = pageMethods[key]
  if (setter) setter(ids)
}

// Fetch function for FlotoCrudContainer
const fetchCollections = (limit, offset) => {
  folderId.value = parseInt(route.params.id, 10)

  const criterias = transformSearchCriteriasForServer(moduleName, searchCriterias.value)

  // Determine qualification based on filter and search criterias
  let qualDetails
  if (selectedFilter.value?.qualification === null) {
    qualDetails = criterias ?? {}
  } else if (selectedFilter.value?.qualification) {
    qualDetails = selectedFilter.value.qualification
  } else {
    qualDetails = criterias ?? {}
  }

  return getAiKnowledgeSetsApi(folderId.value, qualDetails, limit, offset).then((data) => {
    const current = offset / limit + 1
    const setterKey = `${exactModuleName.value}SetPageData`
    const setter = pageMethods[setterKey]
    if (setter) {
      setter({ current })
    }
    return data
  })
}

// CRUD operations for FlotoCrudContainer
const updateCollection = (data) => {
  return updateAiKnowledgeSetApi(data.id, data)
}

const deleteCollection = ({ id }) => {
  return deleteAiKnowledgeSetApi(id, false)
}

const createCollection = (data) => {
  return Promise.resolve(data)
}

// Load folder data
const loadFolderData = async () => {
  folderId.value = parseInt(route.params.id, 10)

  try {
    const folder = await getAiFolderApi(folderId.value)
    folderTitle.value = folder.name
  } catch (error) {
    console.error('Failed to load folder:', error)
  }
}

// Lifecycle
onMounted(async () => {
  await loadFolderData()

  const nameForFetch = exactModuleName.value
  const fetchKey = `fetch${nameForFetch.charAt(0).toUpperCase() + nameForFetch.slice(1)}Page`
  const fetchFn = pageMethods[fetchKey]

  if (fetchFn) {
    await fetchFn()
  }
})
</script>

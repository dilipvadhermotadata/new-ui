<template>
  <AdminPage :remove-scroll="true" class="font-semibold">
    <div class="flex flex-col flex-1 min-h-0">
      <FlotoCrudContainer
        ref="crudContainerRef"
        :restore-through-refresh="false"
        :fetch-fn="fetchFolders"
        :update-fn="updateFolder"
        :delete-fn="deleteFolder"
        :create-fn="createFolder"
        :show-no-data="false"
        :immediate="true"
        :module-name="moduleName"
        :resource-name="tc('knowledge_collection', 2)"
        :page="currentPage"
        skeleton="card"
        class="h-100 resource-list-table-layout"
        @items-received="handleNewItemsReceived"
      >
        <template #add-controls="{ refreshList }">
          <!-- Store refreshList for use in handlers -->
          {{ storeRefreshList(refreshList) }}

          <!-- Toolbar -->
          <div class="flex w-full gap-10 px-4">
            <div class="flex-1 flex gap-1 items-center">
              <div class="flex-1">
                <FlotoSearchBar
                  class="w-full"
                  :module-name="constants.AI_KNOWLEDGE_SET_FOLDER"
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
              <!-- Create Folder Button -->
              <MButton
                variant="default"
                class="!flex items-center h-full !px-2"
                @click="handleCreateFolder"
              >
                <MIcon name="folder" class="mr-1" />
                {{ t('create_folder') }}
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
          <div class="w-full flex flex-col flex-1 min-h-0">
            <!-- Grid View -->
            <FlotoFixedView v-if="viewMode === 'grid'" :no-height="listSlotData.items.length !== 0">
              <FlotoScrollView class="flex-1 min-h-0" suppress-x>
                <MRow :gutter="[16, 16]" class="px-4 mt-2">
                  <MCol v-for="collection in listSlotData.items" :key="collection.id" :span="8">
                    <KnowledgeCard
                      :collection="collection"
                      :is-archived="isArchived"
                      @click="handleCardClick"
                      @edit="handleEditCollection"
                      @delete="handleDeleteCollection(collection, listSlotData.removeItem)"
                      @archive="handleRestoreCollection"
                      @restore="handleRestoreCollection"
                    />
                  </MCol>
                </MRow>
              </FlotoScrollView>
            </FlotoFixedView>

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
                          @item-click="handleCardClick"
                        >
                          <template #row="rowSlotData">
                            <KnowledgeTableRow
                              v-bind="rowSlotData"
                              :update="rowSlotData.update"
                              :is-archived="isArchived"
                              @edit="handleEditCollection"
                              @delete="
                                handleDeleteCollection(rowSlotData.item, listSlotData.removeItem)
                              "
                              @archive="handleRestoreCollection"
                              @restore="handleRestoreCollection"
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
      <CreateFolderDrawer
        v-if="createFolderVisible"
        v-model:visible="createFolderVisible"
        :item="currentFolder"
        @create="handleFolderCreated"
        @update="handleFolderUpdated"
      />
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import { useModules } from '@/composables/useModules'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import ListTable from '@/components/table/list-table.vue'
import KnowledgeCard from './components/knowledge-card.vue'
import KnowledgeTableRow from './components/knowledge-table-row.vue'
import CreateFolderDrawer from './components/create-folder-drawer.vue'
import BulkActions from '@/modules/ai-management/components/bulk-actions.vue'
import { transformSearchCriteriasForServer } from '@/data/search'
import constants from '@/constants'
import {
  getAiFoldersApi,
  updateAiFolderApi,
  deleteAiFolderApi,
} from '@/modules/ai-management/ai-management-api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

defineOptions({
  name: 'AiKnowledge',
})

const router = useRouter()
const { t, tc } = useI18n()
const modules = useModules()

const pageComputed = usePageComputed()
const pageMethods = usePageMethods()

// State
const viewMode = ref('grid')
const createFolderVisible = ref(false)
const currentFolder = ref(null)
const isArchived = ref(false)
const searchCriteria = ref([])
const moduleName = constants.AI_KNOWLEDGE_SET_FOLDER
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

const aiKnowledgeSetFolderPageData = computed(() => {
  const key = `${exactModuleName.value}PageData`
  const getter = pageComputed[key]
  return getter ? getter() || {} : {}
})

currentPage.value = restoredPageFrom(aiKnowledgeSetFolderPageData.value)

// The restored page belongs to the filter it was fetched with, so restore both together
selectedFilter.value =
  filterOptions.value.find(({ value }) => value === aiKnowledgeSetFolderPageData.value.filter) ||
  filterOptions.value[0]
isArchived.value = selectedFilter.value.value === 'archive'

const bulkActionsMode = computed(() => {
  if (selectedFilter.value?.value === 'archive') return 'archive'
  return undefined
})

// Columns for list view
const columns = computed(() => [
  {
    key: 'name',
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
    key: 'aiKnowledgeSetCount',
    name: tc('collection', 2),
    sortable: true,
    default: true,
    order: 3,
  },
  {
    key: 'actions',
    name: t('actions'),
    sortable: false,
    default: true,
    order: 4,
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

const handleCreateFolder = () => {
  currentFolder.value = null
  createFolderVisible.value = true
}

const handleFolderCreated = () => {
  // Refresh the list after creating a folder
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleFolderUpdated = () => {
  // Refresh the list after updating a folder
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleCardClick = (collection) => {
  // Navigate to collection details
  router.push(
    modules.getModuleRoute('ai-knowledge', 'knowledge-detail', {
      params: { id: collection.id },
    })
  )
}

const handleEditCollection = (folder) => {
  currentFolder.value = folder
  createFolderVisible.value = true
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

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  const key = `${exactModuleName.value}SetListIds`
  const setter = pageMethods[key]
  if (setter) setter(ids)
}

// Fetch function for FlotoCrudContainer
const fetchFolders = (limit, offset) => {
  const criterias = transformSearchCriteriasForServer(moduleName, searchCriterias.value)

  const filterQuals = selectedFilter.value?.qualification?.quals || []
  const qualDetails = filterQuals.length
    ? buildFlatQualificationStructure([...(criterias?.quals || []), ...filterQuals])
    : (criterias ?? {})

  return getAiFoldersApi(qualDetails, limit, offset).then((data) => {
    const current = offset / limit + 1
    const setterKey = `${exactModuleName.value}SetPageData`
    const setter = pageMethods[setterKey]
    if (setter) {
      setter({ current, filter: selectedFilter.value?.value })
    }
    return data
  })
}

// CRUD operations for FlotoCrudContainer
const updateFolder = (data) => {
  return updateAiFolderApi(data.id, data)
}

const deleteFolder = ({ id }) => {
  return deleteAiFolderApi(id, false)
}

const createFolder = (data) => {
  // This is handled by the drawer, return a resolved promise
  return Promise.resolve(data)
}

// Lifecycle
onMounted(async () => {
  const nameForFetch = exactModuleName.value
  const fetchKey = `fetch${nameForFetch.charAt(0).toUpperCase() + nameForFetch.slice(1)}Page`
  const fetchFn = pageMethods[fetchKey]

  if (fetchFn) {
    await fetchFn()
  }
})
</script>

<style scoped>
.w-64 {
  width: 16rem;
}
</style>

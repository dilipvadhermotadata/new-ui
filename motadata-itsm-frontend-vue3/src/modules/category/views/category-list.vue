<template>
  <AdminPage :remove-scroll="true">
    <FlotoContentLoader :loading="loading" skeleton="list">
      <div class="flex flex-col min-h-full mx-3">
        <div class="mx-4">
          <FlotoModuleTabs
            :model-value="moduleName"
            :available-modules="availableModules"
            @change="handleModuleChange($event)"
          />
        </div>
        <MRow :gutter="0" class="px-4 pb-2">
          <MCol :size="6">
            <MInput
              ref="searchBox"
              v-model="searchText"
              auto-focus
              :placeholder="tc('search_by_name')"
              @enterKey="handleSearch"
            >
              <template v-slot:suffix>
                <MIcon name="search" size="lg" class="mt-1" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6">
            <div class="flex justify-end text-right">
              <HierarchyConfigDrawer
                :module-name="Constants.CATEGORY"
                :available-keywords="supportedData"
              />
            </div>
          </MCol>
        </MRow>
        <div ref="containerRef" class="flex flex-1 flex-col min-h-0 px-4">
          <div class="w-1/2">
            <div class="flex justify-between">
              <FlotoAnchorLink
                id="add-category-btn"
                :aria-label="t('add_category')"
                class="flex items-center"
                @click="() => openCategoryDrawer({}, null)"
              >
                <MIcon name="plus-circle" class="mx-1" size="lg" />
                <span>{{ t('add_category') }}</span>
              </FlotoAnchorLink>
              <div class="text-right flex items-center">
                <a
                  id="re-order-btn"
                  class="flex items-center"
                  @click="() => handleOpenSortDrawer()"
                >
                  <MIcon name="sort" size="lg" class="mx-1"></MIcon>
                  {{ tc('re_order') }}
                </a>
                <a class="flex items-center mx-2">|</a>
                <FlotoLink
                  id="import-csv-batch-btn"
                  class="mr-1 flex items-center"
                  variant="default"
                  :to="
                    getModuleRoute('import-csv-batch', '', {
                      params: {
                        moduleName: moduleName,
                        type: 'category',
                      },
                      query: {
                        type: 'category',
                      },
                    })
                  "
                >
                  <MIcon name="plus-circle" size="lg" class="mx-1" />
                  <span> {{ t('import') }} </span>
                </FlotoLink>
                <a class="flex items-center mx-2">|</a>
                <ExportButton
                  :button-text="t('export')"
                  :header="t('export')"
                  :file-name="`${tc(moduleName)} ${tc('category', 2)}`"
                  :options="exportFormatOptions"
                  :allow-password-protected="false"
                  :default-data="{ exportFormat: 'csv' }"
                  :download-fn="handleExport"
                >
                  <template v-slot:trigger>
                    <a id="export-btn" class="flex items-center">
                      <MIcon name="file-export" size="lg" class="mx-1" />
                      {{ t('export') }}
                    </a>
                  </template>
                </ExportButton>
              </div>
            </div>
          </div>
          <div
            class="flex-1 flex-col min-h-0 flex min-w-0 monitor-hierarchy-view hierarchy-explorer pt-2"
          >
            <div class="flex-1 flex-col min-h-0 flex min-w-0 w-1/2">
              <InfiniteTree
                ref="infiniteTreeRef"
                :data="data"
                :node-fields="['name', 'categoryPrefix', 'companyWisePrefix', 'color']"
                :search-term="searchTerm"
                @change="handleTargetChange"
              >
                <template v-slot="{ item, canAdd }">
                  <TreeItem
                    :category="item"
                    :can-add="canAdd"
                    class="pr-2"
                    @remove="handleRemoveNode"
                  >
                    <template v-if="item.canEdit" v-slot:edit-action>
                      <MTooltip>
                        <template v-slot:trigger>
                          <MButton
                            variant="transparent"
                            :class="{ invisible: !item.canEdit }"
                            class="small-icon-button"
                            :aria-label="t('edit')"
                            @click="() => openCategoryDrawer(item, null)"
                          >
                            <MIcon
                              :id="`edit-category-${item.id}-${item.label}`"
                              name="pencil"
                              size="lg"
                            />
                          </MButton>
                        </template>
                        {{ t('edit') }}
                      </MTooltip>
                    </template>
                    <template v-if="canAdd" v-slot:item-add-action>
                      <MTooltip>
                        <template v-slot:trigger>
                          <MButton
                            variant="transparent"
                            :class="{ invisible: !canAdd }"
                            class="small-icon-button"
                            :aria-label="t('add_sub_category')"
                            @click="() => openCategoryDrawer({}, item)"
                          >
                            <MIcon
                              :id="`add-sub-category-of-${item.id}-${item.label}`"
                              name="plus-circle"
                              size="lg"
                            />
                          </MButton>
                        </template>
                        {{ t('add_sub_category') }}
                      </MTooltip>
                    </template>
                    <template v-if="item.children.length > 1" v-slot:item-short-action>
                      <MTooltip>
                        <template v-slot:trigger>
                          <MButton
                            id="reorder-sub-category"
                            variant="transparent"
                            class="small-icon-button"
                            :aria-label="t('reorder_sub_category')"
                            @click="() => handleOpenSortDrawer(item)"
                          >
                            <MIcon name="sort" size="lg" />
                          </MButton>
                        </template>
                        {{ tc('reorder_sub_category', 2) }}
                      </MTooltip>
                    </template>
                  </TreeItem>
                </template>
              </InfiniteTree>
            </div>
          </div>
        </div>
        <CategoryDrawer
          :open="editingItem ? true : false"
          :default-value="editingItem"
          :parent="parentItem"
          :module-name="moduleName"
          :available-keywords="supportedData"
          @hide="hideCategoryDrawer"
          @add="handleAddNewItem"
          @update="handleUpdateNode"
        />
        <SortDrawer
          :open="selectedParentNode ? true : false"
          :parent-node="{ ...selectedParentNode }"
          :sortable-items="(selectedParentNode && selectedParentNode.children) || []"
          :root-sorting="selectedParentNode && selectedParentNode.id === '-1'"
          :module-name="moduleName"
          @hide="handleHideSortDrawer"
          @update-children="handleChangeChildOrder"
          @update-root="handleChangeRootOrder"
        />
        <FlotoConfirmModal
          :model-value="Boolean(archiveItemId)"
          prevent-auto-close-on-confirm
          :processing="archiveProcessing"
          @cancel="archiveItemId = null"
          @confirm="handleConfirmArchive"
        >
          <template v-slot:icon>
            <MIcon name="file-archive" class="w-full text-primary" size="2x" />
          </template>
          <template v-slot:message>
            {{
              t('confirm_delete', {
                resource: tc('category'),
              })
            }}
          </template>
        </FlotoConfirmModal>
      </div>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useCategoryMethods } from '@/state/category/helpers'
import { removeCategoryApi, updateCategoriesApi, getCategoryKeywordsApi } from '../category-api'
import { getCategoriesApi } from '@/state/category/api'
import HierarchyConfigDrawer from '@/components/layouts/hierarchy-config/hierarchy-config-drawer.vue'
import InfiniteTree from '@/components/hierarchy/InfiniteTree.vue'
import TreeItem from '../components/tree-item.vue'
import CategoryDrawer from '../components/category-drawer.vue'
import SortDrawer from '../components/sort-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import {
  buildCategoryExportRows,
  exportBlobFn,
  exportFormatOptions as buildExportFormatOptions,
} from '@/data/export-rows'

defineOptions({ name: 'CategoryList' })

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { myAllowedModules } = usePreferenceComputed()
const { fetchCategories: fetchCategoriesStore } = useCategoryMethods()

// Refs (matches Vue 2 data())
const infiniteTreeRef = ref(null)
const loading = ref(true)
const data = ref([])
const archiveItemId = ref(null)
const availableModules = ref([])
const archiveProcessing = ref(false)
const selectedParentNode = ref(null)
const supportedData = ref({})
const editingItem = ref(null)
const parentItem = ref(null)
const searchTerm = ref('')
const searchText = ref('')

// Determine initial module name (same as Vue 2 data())
const moduleName = ref(
  route.query.type ||
    ([
      Constants.REQUEST,
      Constants.PROBLEM,
      Constants.CHANGE,
      Constants.RELEASE,
      Constants.ASSET,
    ].indexOf(route.query.type) >= 0
      ? route.query.type
      : undefined)
)

// Methods (1:1 match with Vue 2)
function handleSearch() {
  searchTerm.value = searchText.value
}

function handleAddNewItem(item, parent) {
  if (parent) {
    handleAddChildrenNode(item, parent)
  } else {
    handleAddCategory(item)
  }
}

function handleAddCategory(category) {
  infiniteTreeRef.value.appendChildNode(category)
  fetchCategoriesStore(moduleName.value, { force: true })
}

function handleTargetChange() {
  // Vue 3 InfiniteTree handles selection internally (no selectNode method)
}

function handleRemoveNode(category) {
  archiveItemId.value = category.id
}

function handleConfirmArchive() {
  removeFn(archiveItemId.value).then((responseData) => {
    archiveItemId.value = null
    infiniteTreeRef.value.removeNode(responseData.id)
    fetchCategoriesStore(moduleName.value, { force: true })
  })
}

function handleUpdateNode(nodeData) {
  infiniteTreeRef.value.updateNode(nodeData.id, nodeData)
  fetchCategoriesStore(moduleName.value, { force: true })
}

function handleAddChildrenNode(category, parentNode) {
  infiniteTreeRef.value.appendChildNode(category, parentNode)
  fetchCategoriesStore(moduleName.value, { force: true })
}

function handleChangeChildOrder(parentNode, children) {
  // Vue 3 InfiniteTree replaceNodeChildren takes node object (not ID)
  const actualNode = infiniteTreeRef.value.getNodeById(parentNode.id)
  if (actualNode) {
    infiniteTreeRef.value.replaceNodeChildren(actualNode, children)
  }
}

function handleChangeRootOrder(children) {
  infiniteTreeRef.value.removeAllNodes()
  infiniteTreeRef.value.addRootNodes(children)
}

const CATEGORY_MODULE_TYPES = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.ASSET,
]

// Load a module's categories (+ keywords for form-bearing modules) and reset search.
// Shared by the on-page tab switch and by sidebar navigation (the route watcher below).
function loadModule(m) {
  moduleName.value = m
  searchText.value = ''
  searchTerm.value = ''
  getCategories(m)
  if ([Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(m) >= 0) {
    getCategoryKeywordsApi(Constants.CATEGORY).then((keywordsData) => {
      supportedData.value = keywordsData
    })
  }
}

function handleModuleChange(m) {
  if (!m) return
  if (m === moduleName.value) return
  loadModule(m)
  router.replace({ query: { type: m } })
}

// The category route stays mounted across sidebar switches (only ?type changes), so setup
// doesn't re-run. Without this the tab bar and category tree keep showing the previously
// opened module when navigating e.g. Request Category → Problem Category from the sidebar.
watch(
  () => route.query.type,
  (type) => {
    if (CATEGORY_MODULE_TYPES.indexOf(type) >= 0 && type !== moduleName.value) {
      loadModule(type)
    }
  }
)

function getCategories(modName) {
  loading.value = true
  getCategoriesApi(modName).then((responseData) => {
    data.value = responseData
    loading.value = false
  })
}

function bulkUpdateFn(children) {
  const newData = children.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  return updateCategoriesApi(moduleName.value, newData)
}

function removeFn(id) {
  archiveProcessing.value = true
  return removeCategoryApi(moduleName.value, { id }).then((responseData) => {
    archiveProcessing.value = false
    return responseData
  })
}

function findNodeInData(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node
    if (node.children && node.children.length) {
      const found = findNodeInData(node.children, id)
      if (found) return found
    }
  }
  return null
}

function handleOpenSortDrawer(item) {
  if (item) {
    // Read the live tree first: `data` is the page-load snapshot and never learns about
    // sub-categories added since, so those were missing from the reorder list.
    const liveNode = infiniteTreeRef.value?.getNodeById(item.id)
    const originalNode = liveNode || findNodeInData(data.value, item.id)
    selectedParentNode.value = CloneDeep({ ...(originalNode || item) })
  } else {
    selectedParentNode.value = CloneDeep({
      name: 'Root',
      id: '-1',
      children: infiniteTreeRef.value.getRootNodes(),
    })
  }
}

function handleHideSortDrawer() {
  selectedParentNode.value = null
}

function openCategoryDrawer(item, parent) {
  editingItem.value = item
  parentItem.value = parent
}

function hideCategoryDrawer() {
  editingItem.value = null
  parentItem.value = null
}

// created() equivalent — top-level synchronous code runs before first render
// Matches Vue 2 created() logic exactly
if (
  [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
    moduleName.value
  ) >= 0
) {
  getCategoryKeywordsApi(Constants.CATEGORY).then((keywordsData) => {
    supportedData.value = keywordsData
  })
}
if (!moduleName.value) {
  router.replace({ name: '404' })
} else {
  if (
    moduleName.value === Constants.REQUEST &&
    myAllowedModules.value.indexOf('admin.request_management') === -1
  ) {
    router.replace({ name: '404' })
  } else if (
    moduleName.value === Constants.PROBLEM &&
    myAllowedModules.value.indexOf('admin.problem_management') === -1
  ) {
    router.replace({ name: '404' })
  } else if (
    moduleName.value === Constants.CHANGE &&
    myAllowedModules.value.indexOf('admin.change_management') === -1
  ) {
    router.replace({ name: '404' })
  } else if (
    moduleName.value === Constants.RELEASE &&
    myAllowedModules.value.indexOf('admin.release_management') === -1
  ) {
    router.replace({ name: '404' })
  } else if (
    moduleName.value === Constants.ASSET &&
    myAllowedModules.value.indexOf('admin.asset_management') === -1
  ) {
    router.replace({ name: '404' })
  } else {
    const allowedModulesList = []
    if (myAllowedModules.value.indexOf('admin.request_management') >= 0) {
      allowedModulesList.push(Constants.REQUEST)
    }
    if (myAllowedModules.value.indexOf('admin.problem_management') >= 0) {
      allowedModulesList.push(Constants.PROBLEM)
    }
    if (myAllowedModules.value.indexOf('admin.change_management') >= 0) {
      allowedModulesList.push(Constants.CHANGE)
    }
    if (myAllowedModules.value.indexOf('admin.release_management') >= 0) {
      allowedModulesList.push(Constants.RELEASE)
    }
    if (myAllowedModules.value.indexOf('admin.asset_management') >= 0) {
      allowedModulesList.push(Constants.ASSET)
    }
    availableModules.value = allowedModulesList
    getCategories(moduleName.value)
  }
}

const exportFormatOptions = computed(() => buildExportFormatOptions())
// read at call time so the export follows the active category-type tab
const handleExport = exportBlobFn(() => buildCategoryExportRows(moduleName.value))
</script>

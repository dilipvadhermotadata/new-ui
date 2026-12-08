<template>
  <AdminPage :remove-scroll="true">
    <FlotoContentLoader :loading="loading" skeleton="list">
      <div class="flex flex-col min-h-full">
        <MRow :gutter="0" class="px-4 pb-2">
          <MCol :size="6">
            <MInput
              ref="searchBox"
              v-model="searchText"
              auto-focus
              :placeholder="tc('search_by_name')"
              @enterKey="handleSearch"
            >
              <template #suffix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6">
            <div class="flex justify-end text-right">
              <HierarchyConfigDrawer :module-name="Constants.DEPARTMENT" />
            </div>
          </MCol>
        </MRow>
        <div ref="departmentContainerRef" class="flex flex-1 flex-col min-h-0 px-4">
          <div class="w-1/2">
            <div class="flex justify-between">
              <a
                id="add-department-btn"
                class="flex items-center"
                role="button"
                tabindex="0"
                :aria-label="t('add_department')"
                @keydown.space.enter.stop="() => openDepartmentDrawer({}, null)"
                @click="() => openDepartmentDrawer({}, null)"
              >
                <MIcon name="plus-circle" class="mx-1"></MIcon>
                {{ t('add_department') }}
              </a>
              <div class="text-right flex items-center">
                <a
                  id="re-order-btn"
                  class="flex items-center"
                  @click="() => handleOpenSortDrawer()"
                >
                  <MIcon name="sort" class="mx-1"></MIcon>
                  {{ tc('re_order') }}
                </a>
                <a class="flex items-center mx-2">|</a>
                <FlotoLink
                  id="import-csv-batch-btn"
                  class="mr-1 flex items-center"
                  variant="default"
                  :to="
                    getModuleRoute('import-csv-batch', '', {
                      params: { moduleName: 'department' },
                    })
                  "
                >
                  <MIcon name="plus-circle" class="mx-1" />
                  <span> {{ t('import') }} </span>
                </FlotoLink>
                <a class="flex items-center mx-2">|</a>
                <ExportButton
                  :button-text="t('export')"
                  :header="t('export')"
                  :file-name="tc('department', 2)"
                  :options="exportFormatOptions"
                  :allow-password-protected="false"
                  :default-data="{ exportFormat: 'csv' }"
                  :download-fn="handleExport"
                >
                  <template v-slot:trigger>
                    <a id="export-btn" class="flex items-center">
                      <MIcon name="file-export" class="mx-1" />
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
                :row-height="70"
                :node-fields="['name', 'description', 'departmentHeadName', 'departmentHead']"
                :search-term="searchTerm"
                @change="handleTargetChange"
              >
                <template #default="{ item, canAdd }">
                  <TreeItem :department="item" :can-add="canAdd" @remove="handleRemoveNode">
                    <template v-if="item.canEdit" #edit-action>
                      <MTooltip>
                        <template #trigger>
                          <MButton
                            :class="{ invisible: !item.canEdit }"
                            :aria-label="t('edit')"
                            tabindex="0"
                            variant="transparent"
                            class="small-icon-button"
                            @click="() => openDepartmentDrawer(item, null)"
                          >
                            <MIcon
                              :id="`edit-department-${item.id}-${item.label}`"
                              name="pencil"
                              size="lg"
                            />
                          </MButton>
                        </template>
                        {{ t('edit') }}
                      </MTooltip>
                    </template>
                    <template v-if="canAdd" #item-add-action>
                      <MTooltip>
                        <template #trigger>
                          <MButton
                            :class="{ invisible: !canAdd }"
                            variant="transparent"
                            class="small-icon-button"
                            :aria-label="t('add_sub_department')"
                            tabindex="0"
                            @click="() => openDepartmentDrawer({}, item)"
                          >
                            <MIcon
                              :id="`add-sub-department-of-${item.id}-${item.label}`"
                              name="plus-circle"
                            />
                          </MButton>
                        </template>
                        {{ t('add_sub_department') }}
                      </MTooltip>
                    </template>
                    <template v-if="item.children.length > 1" #item-short-action>
                      <MTooltip>
                        <template #trigger>
                          <MButton
                            variant="transparent"
                            class="small-icon-button"
                            :aria-label="t('reorder_sub_department')"
                            tabindex="0"
                            @click="() => handleOpenSortDrawer(item)"
                          >
                            <MIcon
                              :id="`reorder-sub-department-${item.id}-${item.label}`"
                              name="sort"
                            />
                          </MButton>
                        </template>
                        {{ tc('reorder_sub_department', 2) }}
                      </MTooltip>
                    </template>
                  </TreeItem>
                </template>
              </InfiniteTree>
            </div>
          </div>
        </div>
        <DepartmentDrawer
          :open="editingItem ? true : false"
          :default-value="editingItem"
          :parent="parentItem"
          @hide="hideDepartmentDrawer"
          @add="handleAddNewItem"
          @update="handleUpdateNode"
        />
        <SortDrawer
          :open="selectedParentNode ? true : false"
          :parent-node="{ ...selectedParentNode }"
          :sortable-items="(selectedParentNode && selectedParentNode.children) || []"
          :root-sorting="selectedParentNode && selectedParentNode.id === '-1'"
          @hide="handleHideSortDrawer"
          @update-children="handleChangeChildOrder"
          @update-root="handleChangeRootOrder"
        />
        <FlotoConfirmModal
          :open="Boolean(archiveItemId)"
          prevent-auto-close-on-confirm
          :processing="archiveProcessing"
          @cancel="Boolean((archiveItemId = null))"
          @confirm="handleConfirmArchive"
        >
          <template #icon>
            <MIcon name="file-archive" class="w-full text-primary" size="2x" />
          </template>
          <template #message>
            {{
              t('confirm_delete', {
                resource: tc('department'),
              })
            }}
          </template>
        </FlotoConfirmModal>
      </div>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useDepartmentMethods } from '@/state/department/helpers'
import Constants from '@constants'
import CloneDeep from 'lodash/cloneDeep'
import HierarchyConfigDrawer from '@components/layouts/hierarchy-config/hierarchy-config-drawer.vue'
import DepartmentDrawer from '../components/department-drawer.vue'
import { fetchDepartmentsApi } from '@/state/department/api'
import InfiniteTree from '@components/hierarchy/InfiniteTree.vue'
import TreeItem from '../components/department/tree-item.vue'
import SortDrawer from '../components/department/sort-drawer.vue'
import { removeDepartmentApi } from '../department-api'
import ExportButton from '@/modules/reports/components/export-button.vue'
import {
  buildDepartmentExportRows,
  exportBlobFn,
  exportFormatOptions as buildExportFormatOptions,
} from '@/data/export-rows'

defineOptions({ name: 'DepartmentList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { fetchDepartments: fetchDepartmentsStore } = useDepartmentMethods()

const loading = ref(true)
const data = ref([])
const selectedParentNode = ref(null)
const archiveItemId = ref(null)
const archiveProcessing = ref(false)
const editingItem = ref(null)
const parentItem = ref(null)
const searchTerm = ref('')
const searchText = ref('')
const infiniteTreeRef = ref(null)

// created() equivalent - top level
fetchDepartments()

function handleSearch() {
  searchTerm.value = searchText.value
}

function handleAddNewItem(item, parent) {
  if (parent) {
    handleAddChildrenNode(item, parent)
  } else {
    handleAddDepartment(item)
  }
}

function fetchDepartments() {
  loading.value = true
  fetchDepartmentsApi().then((d) => {
    loading.value = false
    data.value = d
  })
}

function removeFn(id) {
  archiveProcessing.value = true
  return removeDepartmentApi({ id }).then((d) => {
    archiveProcessing.value = false
    return d
  })
}

function handleTargetChange() {
  // InfiniteTree handles selection internally in Vue 3
}

function handleAddDepartment(department) {
  infiniteTreeRef.value.appendChildNode(department)
  fetchDepartmentsStore({ force: true })
}

function handleUpdateNode(d) {
  infiniteTreeRef.value.updateNode(d.id, d)
  fetchDepartmentsStore({ force: true })
}

function handleAddChildrenNode(department, parentNode) {
  infiniteTreeRef.value.appendChildNode(department, parentNode)
  fetchDepartmentsStore({ force: true })
}

function handleChangeChildOrder(parentNode, children) {
  const treeNode = infiniteTreeRef.value.getNodeById(parentNode.id)
  infiniteTreeRef.value.replaceNodeChildren(treeNode, children)
}

function handleChangeRootOrder(children) {
  infiniteTreeRef.value.removeAllNodes()
  infiniteTreeRef.value.addRootNodes(children)
}

function handleRemoveNode(department) {
  archiveItemId.value = department.id
}

function handleConfirmArchive() {
  removeFn(archiveItemId.value).then((d) => {
    archiveItemId.value = null
    infiniteTreeRef.value.removeNode(d.id)
    fetchDepartmentsStore({ force: true })
  })
}

function handleOpenSortDrawer(item) {
  if (item) {
    selectedParentNode.value = CloneDeep({ ...item })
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

function openDepartmentDrawer(item, parent) {
  editingItem.value = item
  parentItem.value = parent
}

function hideDepartmentDrawer() {
  editingItem.value = null
  parentItem.value = null
}

const exportFormatOptions = computed(() => buildExportFormatOptions())
const handleExport = exportBlobFn(buildDepartmentExportRows)
</script>

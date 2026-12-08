<template>
  <AdminPage :remove-scroll="true">
    <FlotoContentLoader :loading="loading" skeleton="list">
      <div class="flex flex-col min-h-full">
        <MRow :gutter="0" class="px-4 pb-2">
          <MCol :size="6">
            <MInput
              ref="searchBox"
              v-model="searchText"
              :aria-label="tc('search_by_name')"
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
              <HierarchyConfigDrawer :module-name="Constants.LOCATION" />
            </div>
          </MCol>
        </MRow>
        <div ref="containerRef" class="flex flex-1 flex-col min-h-0 px-4">
          <div class="w-1/2">
            <div class="flex justify-between">
              <a
                id="add-location-btn"
                role="button"
                tabindex="0"
                class="flex items-center"
                :aria-label="t('add_location')"
                @keydown.space.enter.stop="() => openLocationDrawer({}, null)"
                @click="() => openLocationDrawer({}, null)"
              >
                <MIcon name="plus-circle" class="mx-1"></MIcon>
                {{ t('add_location') }}
              </a>
              <div class="text-right flex items-center">
                <a
                  id="re-order-btn"
                  class="flex items-center"
                  @click="() => handleOpenSortDrawer()"
                >
                  <MIcon name="sort" class="mx-1"></MIcon> {{ tc('re_order') }}
                </a>
                <a class="flex items-center mx-2">|</a>
                <FlotoLink
                  id="import-csv-batch-btn"
                  class="mr-1 flex items-center"
                  variant="default"
                  :to="
                    getModuleRoute('import-csv-batch', '', {
                      params: { moduleName: 'location' },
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
                  :file-name="tc('location', 2)"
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
                :node-fields="['name', 'description', 'barCodePrefix', 'latitude', 'longitude']"
                :search-term="searchTerm"
                @change="handleTargetChange"
              >
                <template #default="{ item, canAdd }">
                  <TreeItem
                    :location="item"
                    :can-add="canAdd"
                    class="pr-2"
                    @remove="handleRemoveNode"
                  >
                    <template v-if="item.canEdit" #edit-action>
                      <a
                        :class="{ invisible: !item.canEdit }"
                        class="text-neutral-light"
                        @click="() => openLocationDrawer(item, null)"
                      >
                        <MTooltip>
                          <template #trigger>
                            <MButton
                              variant="transparent"
                              class="small-icon-button"
                              :aria-label="t('edit')"
                              @click="() => openLocationDrawer(item, null)"
                            >
                              <MIcon :id="`edit-location-${item.id}-${item.label}`" name="pencil" />
                            </MButton>
                          </template>
                          {{ t('edit') }}
                        </MTooltip>
                      </a>
                    </template>
                    <template v-if="canAdd" #item-add-action>
                      <a
                        :class="{ invisible: !canAdd }"
                        class="text-neutral-light"
                        @click="() => openLocationDrawer({}, item)"
                      >
                        <MTooltip>
                          <template #trigger>
                            <MButton
                              variant="transparent"
                              class="small-icon-button"
                              @click="() => openLocationDrawer({}, item)"
                            >
                              <MIcon
                                :id="`add-sub-location-of-${item.id}-${item.label}`"
                                name="plus-circle"
                              />
                            </MButton>
                          </template>
                          {{ t('add_sub_location') }}
                        </MTooltip>
                      </a>
                    </template>
                    <template v-if="item.children.length > 1" #item-short-action>
                      <a
                        id="reorder-sub-location"
                        class="text-neutral-light"
                        @click="() => handleOpenSortDrawer(item)"
                      >
                        <MTooltip>
                          <template #trigger>
                            <MButton
                              variant="transparent"
                              class="small-icon-button"
                              :aria-label="t('reorder_sub_location')"
                              @click="() => handleOpenSortDrawer(item)"
                            >
                              <MIcon name="sort" />
                            </MButton>
                          </template>
                          {{ tc('reorder_sub_location', 2) }}
                        </MTooltip>
                      </a>
                    </template>
                  </TreeItem>
                </template>
              </InfiniteTree>
            </div>
          </div>
        </div>
        <LocationDrawer
          :open="editingItem ? true : false"
          :default-value="editingItem"
          :parent="parentItem"
          :barcodeprefix="tenantData && tenantData.barcodeGenerationStrategy === 'location_wise'"
          @hide="hideLocationDrawer"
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
                resource: tc('location'),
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
import { useLocationMethods } from '@/state/location/helpers'
import Constants from '@constants'
import CloneDeep from 'lodash/cloneDeep'
import { getLocationsApi } from '@/state/location/api'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import InfiniteTree from '@components/hierarchy/InfiniteTree.vue'
import { removeLocationApi } from '../location-api'
import LocationDrawer from '../components/location-drawer.vue'
import TreeItem from '../components/location/tree-item.vue'
import SortDrawer from '../components/location/sort-drawer.vue'
import HierarchyConfigDrawer from '@components/layouts/hierarchy-config/hierarchy-config-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import {
  buildLocationExportRows,
  exportBlobFn,
  exportFormatOptions as buildExportFormatOptions,
} from '@/data/export-rows'

defineOptions({ name: 'LocationList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { fetchLocation } = useLocationMethods()

const loading = ref(true)
const data = ref([])
const tenantData = ref({})
const selectedParentNode = ref(null)
const archiveItemId = ref(null)
const archiveProcessing = ref(false)
const editingItem = ref(null)
const parentItem = ref(null)
const searchTerm = ref('')
const searchText = ref('')
const infiniteTreeRef = ref(null)

// created() equivalent - top level
getLocations()
getTenantPreferenceData()

function handleSearch(e) {
  e.preventDefault()
  e.stopPropagation()
  setTimeout(() => {
    searchTerm.value = searchText.value
  })
}

function handleAddNewItem(item, parent) {
  if (parent) {
    handleAddChildrenNode(item, parent)
  } else {
    handleAddLocation(item)
  }
}

function handleAddLocation(location) {
  infiniteTreeRef.value.appendChildNode(location)
  fetchLocation({ force: true })
}

function handleTargetChange() {
  // InfiniteTree handles selection internally in Vue 3
}

function getTenantPreferenceData() {
  getTenantPrefrencesApi().then((d) => {
    tenantData.value = d
  })
}

function getLocations() {
  loading.value = true
  getLocationsApi().then((d) => {
    data.value = d
    loading.value = false
  })
}

function removeFn(id) {
  archiveProcessing.value = true
  return removeLocationApi({ id }).then((d) => {
    archiveProcessing.value = false
    return d
  })
}

function handleUpdateNode(d) {
  infiniteTreeRef.value.updateNode(d.id, d)
  fetchLocation({ force: true })
}

function handleRemoveNode(location) {
  archiveItemId.value = location.id
}

function handleConfirmArchive() {
  removeFn(archiveItemId.value).then((d) => {
    archiveItemId.value = null
    infiniteTreeRef.value.removeNode(d.id)
    fetchLocation({ force: true })
  })
}

function handleAddChildrenNode(location, parentNode) {
  infiniteTreeRef.value.appendChildNode(location, parentNode)
  fetchLocation({ force: true })
}

function handleChangeChildOrder(parentNode, children) {
  const treeNode = infiniteTreeRef.value.getNodeById(parentNode.id)
  infiniteTreeRef.value.replaceNodeChildren(treeNode, children)
}

function handleChangeRootOrder(children) {
  infiniteTreeRef.value.removeAllNodes()
  infiniteTreeRef.value.addRootNodes(children)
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

function openLocationDrawer(item, parent) {
  editingItem.value = item
  parentItem.value = parent
}

function hideLocationDrawer() {
  editingItem.value = null
  parentItem.value = null
}

const exportFormatOptions = computed(() => buildExportFormatOptions())
const handleExport = exportBlobFn(buildLocationExportRows)
</script>

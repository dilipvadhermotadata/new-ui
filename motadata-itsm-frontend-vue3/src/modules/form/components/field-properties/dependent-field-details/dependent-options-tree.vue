<template>
  <div class="min-h-0">
    <div ref="containerRef" class="flex flex-1 flex-col min-h-0 px-2">
      <div class="w-full">
        <div class="flex justify-between">
          <a
            id="add-option-btn"
            class="text-neutral-light md-text-base flex items-center hover:!text-primary flex items-center"
            @click="() => openOptionDrawer({}, null)"
          >
            <MIcon name="plus-circle" class="mx-1"></MIcon>
            {{ t('add') }}
          </a>
          <div class="text-right flex items-center">
            <template v-if="tree.length > 1">
              <a
                id="re-order-btn"
                class="text-neutral-light md-text-base !flex items-center hover:!text-primary"
                @click="() => handleOpenSortDrawer()"
              >
                <MIcon name="sort" class="mx-1"></MIcon> {{ t('re_order') }}
              </a>
              <a class="flex items-center mx-2 text-neutral-light hover:!text-primary">|</a>
            </template>
            <ImportCsvContainer
              :module-name="Constants.DEPENDENT_VALUE"
              :submit-button-text="t('save')"
              :field-id="fieldId"
              :ref-model="moduleName"
              @imported="handleImported"
            >
              <template v-slot:title>
                {{ t('import') }}
              </template>
              <template v-slot:trigger="{ open }">
                <a
                  class="text-neutral-light md-text-base !flex items-center hover:!text-primary"
                  @click="open"
                >
                  <MIcon name="plus-circle" class="mx-1" />
                  <span> {{ t('import') }} </span>
                </a>
              </template>
            </ImportCsvContainer>
            <template v-if="tree.length">
              <a class="flex items-center mx-2 text-neutral-light hover:!text-primary">|</a>
              <ExportButton
                :button-text="t('export')"
                :header="t('export')"
                :file-name="exportName"
                :options="formatOptions"
                :allow-password-protected="false"
                :default-data="{ exportFormat: 'csv' }"
                :download-fn="handleExport"
              >
                <template v-slot:trigger>
                  <a
                    id="export-btn"
                    class="text-neutral-light md-text-base !flex items-center hover:!text-primary"
                    :aria-label="t('export')"
                  >
                    <MIcon name="file-export" class="mx-1" /> {{ t('export') }}
                  </a>
                </template>
              </ExportButton>
            </template>
          </div>
        </div>
      </div>
      <div
        class="flex-1 flex-col min-h-0 flex min-w-0 monitor-hierarchy-view hierarchy-explorer pt-2"
      >
        <div
          class="flex-1 flex-col min-h-0 flex min-w-0 w-full tree-container"
          style="max-height: calc(100vh - 350px)"
        >
          <FlotoContentLoader :loading="loading" skeleton="form">
            <InfiniteTree
              ref="infinieTreeRef"
              :data="tree"
              :immediate-load-data="false"
              @change="handleTargetChange"
            >
              <template v-slot="{ item, canAdd }">
                <DependentItem
                  :option="item"
                  :can-add="canAdd"
                  :update-fn="handleUpdateNode"
                  @remove="handleRemoveNode(item)"
                >
                  <template v-slot:additional-actions>
                    <MTooltip v-if="canAdd">
                      <template v-slot:trigger>
                        <MIcon
                          :id="`add-sub-options-of-${item.id}-${item.label}`"
                          name="plus-circle"
                          class="mx-1 text-neutral-light cursor-pointer"
                          size="lg"
                          @click="() => openOptionDrawer({}, item)"
                        />
                      </template>
                      {{ t('add_sub') }}
                      {{ t('option', 2) }}
                    </MTooltip>
                    <MTooltip v-if="item.children.length > 1">
                      <template v-slot:trigger>
                        <MIcon
                          name="sort"
                          class="mx-1 text-neutral-light cursor-pointer"
                          size="lg"
                          @click="() => handleOpenSortDrawer(item)"
                        />
                      </template>
                      {{ t('re_order_sub') }}
                      {{ t('option', 2) }}
                    </MTooltip>
                  </template>
                </DependentItem>
              </template>
            </InfiniteTree>
          </FlotoContentLoader>
        </div>
      </div>
    </div>
    <OptionDrawerForm
      :open="editingItem ? true : false"
      :parent="parentItem"
      :api-fn="createFn"
      @hide="hideOptionDrawer"
      @submit="handleAddNewItem"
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
      :open="Boolean(archiveItem)"
      prevent-auto-close-on-confirm
      :processing="archiveProcessing"
      @cancel="Boolean((archiveItem = null))"
      @confirm="handleConfirmArchive"
    >
      <template v-slot:icon>
        <MIcon name="file-archive" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_delete', {
            resource: t('option'),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
// import Concat from 'lodash/concat'
// import Filter from 'lodash/filter'
import SortBy from 'lodash/sortBy'
// import MaxBy from 'lodash/maxBy'
import CloneDeep from 'lodash/cloneDeep'
import ImportCsvContainer from '@components/import-csv/import-csv-container.vue'
import {
  transformDependentFieldOptionsRecursive,
  transformDependentFieldOptions,
} from '@data/dependent-field-options'
import InfiniteTree from '@components/hierarchy/InfiniteTree.vue'
import DependentItem from './dependent-item.vue'
import SortDrawer from './sort-drawer.vue'
import { getDependentValuesApi } from '../../../form-api'
import OptionDrawerForm from './option-drawer-form.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { buildExportBlob } from '@utils/file-download'
import { flattenHierarchyForExport } from '@data/recursive'
// import { buildHierarchy, flattenRecursive } from '@data/recursive'
import { hierarchyWorker } from '@src/workers'
import * as hierarchyLocal from '@src/workers/hierarchy/worker'

// Helper to call worker with local fallback
const runHierarchy = async (method, ...args) => {
  // Prefer local implementation for reliability
  if (typeof hierarchyLocal[method] === 'function') {
    const result = await hierarchyLocal[method](...args)
    return result
  }
  try {
    if (hierarchyWorker && typeof hierarchyWorker[method] === 'function') {
      const result = await hierarchyWorker[method](...args)
      return result
    }
  } catch (err) {
    console.warn(`[runHierarchy] Worker ${method} failed:`, err)
  }
  console.error(`[runHierarchy] Method ${method} not available in worker or local`)
  throw new Error(`Hierarchy method ${method} not available`)
}

defineOptions({
  name: 'DependentOptionTree',
})

// Props
const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  fieldId: {
    type: Number,
    default: undefined,
  },
  moduleName: { type: String, required: true },
  exportFileName: {
    type: String,
    default: undefined,
  },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t } = useI18n()
// Template refs
const containerRef = ref(null)
const infinieTreeRef = ref(null)

// Reactive data
const selectedParentNode = ref(null)
const archiveProcessing = ref(false)
const editingItem = ref(null)
const parentItem = ref(null)
const archiveItem = ref(null)
const loading = ref(true)

// Computed properties
const tree = computed({
  get() {
    return props.modelValue || []
  },
  set(value) {
    emit('update:modelValue', [...value])
  },
})

// Methods
const createFn = (data) => {
  return Promise.resolve(data)
}

// Helper function to sanitize tree data for worker
const sanitizeTree = (treeData) => {
  if (!Array.isArray(treeData)) return []
  return treeData.map((item) => ({
    id: item.id,
    name: item.name,
    label: item.label,
    value: item.value,
    parentId: item.parentId,
    order: item.order,
    children: item.children ? sanitizeTree(item.children) : [],
  }))
}

const handleAddNewItem = (response, parentArg) => {
  const parent = parentArg || parentItem.value
  const items = Array.isArray(response) ? response : []

  try {
    const plainTree = sanitizeTree(tree.value)
    const plainItems = items.map((item) => ({
      id: item.id,
      name: item.name,
      label: item.label,
      value: item.value,
      parentId: item.parentId,
      order: item.order,
      children: item.children || [],
    }))

    if (parent) {
      const parentItemData = {
        id: parent.id,
        name: parent.name,
        label: parent.label,
        value: parent.value,
        parentId: parent.parentId,
        order: parent.order,
        children: parent.children || [],
      }
      runHierarchy('addChildItems', plainTree, plainItems, parentItemData)
        .then((data) => {
          tree.value = data
          items.forEach((item) => {
            handleAddChildrenNode(
              {
                ...transformDependentFieldOptions(item),
                parentId: parentItemData.id,
              },
              parent
            )
          })
        })
        .catch((error) => {
          console.error('Error adding child items:', error)
        })
    } else {
      runHierarchy('addRootItems', plainTree, plainItems)
        .then((data) => {
          tree.value = data
          items.forEach((item) => {
            handleAddOption(item)
          })
        })
        .catch((error) => {
          console.error('Error adding root items:', error)
        })
    }
  } catch (error) {
    console.error('Error in handleAddNewItem serialization:', error)
  }
}

const handleAddOption = (option) => {
  if (infinieTreeRef.value) {
    infinieTreeRef.value.appendChildNode(option)
  }
}

const handleTargetChange = () => {
  // Vue 3 InfiniteTree handles selection internally via selectedItem
}

const getDependentValues = () => {
  getDependentValuesApi(props.fieldId).then((data) => {
    loading.value = false
    tree.value = data
    if (infinieTreeRef.value) {
      infinieTreeRef.value.loadData(data)
    }
  })
}

const handleUpdateNode = (data) => {
  const serializableData = {
    id: data.id,
    name: data.name,
    label: data.label,
    value: data.value,
    parentId: data.parentId,
    order: data.order,
    children: data.children || [],
  }

  const serializableTree = sanitizeTree(tree.value)

  return runHierarchy('updateItem', serializableTree, serializableData)
    .then((r) => {
      tree.value = r
      if (infinieTreeRef.value) {
        infinieTreeRef.value.updateNode(data.id, data)
      }
      return r
    })
    .catch((error) => {
      console.error('Error updating node:', error)
      throw error
    })
}

const handleRemoveNode = (option) => {
  archiveItem.value = option
}

const handleConfirmArchive = () => {
  const serializableItem = {
    id: archiveItem.value.id,
    name: archiveItem.value.name,
    label: archiveItem.value.label,
    value: archiveItem.value.value,
    parentId: archiveItem.value.parentId,
    order: archiveItem.value.order,
    children: archiveItem.value.children || [],
  }

  const serializableTree = sanitizeTree(tree.value)

  runHierarchy('deleteItem', serializableTree, serializableItem)
    .then((data) => {
      tree.value = data
      if (infinieTreeRef.value) {
        infinieTreeRef.value.removeNode(archiveItem.value.id)
      }
      archiveItem.value = null
    })
    .catch((error) => {
      console.error('Error deleting item:', error)
    })
}

const handleAddChildrenNode = (option, parentNode) => {
  if (infinieTreeRef.value) {
    infinieTreeRef.value.appendChildNode(option, parentNode)
  }
}

const handleChangeChildOrder = (parentNode, children) => {
  const serializableParentNode = {
    id: parentNode.id,
    name: parentNode.name,
    label: parentNode.label,
    value: parentNode.value,
    parentId: parentNode.parentId,
    order: parentNode.order,
    children: parentNode.children || [],
  }

  const serializableChildren = children.map((child) => ({
    id: child.id,
    name: child.name,
    label: child.label,
    value: child.value,
    parentId: child.parentId,
    order: child.order,
    children: child.children || [],
  }))

  const serializableTree = sanitizeTree(tree.value)

  runHierarchy(
    'changeChildrenOrder',
    serializableTree,
    serializableParentNode,
    serializableChildren
  )
    .then((data) => {
      tree.value = data
      if (infinieTreeRef.value) {
        infinieTreeRef.value.replaceNodeChildren(parentNode, children)
      }
    })
    .catch((error) => {
      console.error('Error changing child order:', error)
    })
}

const handleChangeRootOrder = (children) => {
  const serializableChildren = children.map((child) => ({
    id: child.id,
    name: child.name,
    label: child.label,
    value: child.value,
    parentId: child.parentId,
    order: child.order,
    children: child.children || [],
  }))

  runHierarchy('changeRootOrder', serializableChildren)
    .then((data) => {
      tree.value = data
      nextTick(() => {
        if (infinieTreeRef.value) {
          infinieTreeRef.value.removeAllNodes()
          infinieTreeRef.value.addRootNodes(children)
        }
      })
    })
    .catch((error) => {
      console.error('Error changing root order:', error)
    })
}

const handleOpenSortDrawer = (item) => {
  if (item) {
    selectedParentNode.value = CloneDeep({ ...item })
  } else {
    // Read live root nodes from the tree component (not the possibly-stale `tree` ref),
    // so newly added options appear in the sort drawer without a reload.
    const liveRootNodes = infinieTreeRef.value?.getRootNodes?.() || tree.value || []
    selectedParentNode.value = {
      name: 'Root',
      id: '-1',
      children: CloneDeep(liveRootNodes),
    }
  }
}

const handleHideSortDrawer = () => {
  selectedParentNode.value = null
}

const openOptionDrawer = (item, parent) => {
  editingItem.value = item
  parentItem.value = parent
}

const hideOptionDrawer = () => {
  editingItem.value = null
  parentItem.value = null
}

const handleImported = (data) => {
  const treeData = transformDependentFieldOptionsRecursive(
    SortBy(data.tree, (d) => d.node.objOrder)
  )
  tree.value = treeData
  if (infinieTreeRef.value) {
    infinieTreeRef.value.loadData(treeData)
  }
}

// Lifecycle
onMounted(() => {
  if (props.fieldId) {
    getDependentValues()
  } else {
    loading.value = false
  }
})

// ECM_001 export
const formatOptions = computed(() => [
  { text: t('csv'), value: 'csv' },
  { text: t('excel'), value: 'excel' },
])

// the field title is user-entered, so strip what filesystems reject
const exportName = computed(
  () => (props.exportFileName || '').replace(/[/\\:*?"<>|]/g, '_').trim() || 'options'
)

// dependent options are a hierarchy, so each level gets its own column
const handleExport = (formData) =>
  buildExportBlob(
    flattenHierarchyForExport(tree.value, [{ key: 'name', label: t('option') }]),
    formData.exportFormat
  )
</script>

<style lang="less">
.tree-container {
  /* Use more of the available height */
  // min-height: 400px;

  /* For WebKit browsers (Chrome, Safari) */
  .recycle-scroller::-webkit-scrollbar {
    width: 6px;
  }

  .recycle-scroller::-webkit-scrollbar-track {
    background: var(--scrollbar-track);
    border-radius: 3px;
  }

  .recycle-scroller::-webkit-scrollbar-thumb {
    background: var(--scrollbar-thumb);
    border-radius: 3px;
  }

  .recycle-scroller::-webkit-scrollbar-thumb:hover {
    background: var(--scrollbar-thumb-hover);
  }

  /* For Firefox */
  .recycle-scroller {
    scrollbar-width: thin;
    scrollbar-color: var(--neutral-light) var(--scrollbar-track);
  }

  /* For Internet Explorer and Edge */
  .recycle-scroller {
    -ms-overflow-style: auto; /* IE and Edge */
  }

  /* Ensure the tree takes full width */
  .infinite-tree {
    width: 100%;
  }

  /* Make tree items use full width */
  .tree-item {
    width: 100%;
    min-width: 0;
  }
}
</style>

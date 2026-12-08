<template>
  <MCollapse v-model:activeKey="activeKeys" :accordion="false" class="asset-type-sections">
    <MCollapsePanel v-for="type in SECTION_TYPES" :key="type.moduleName">
      <template #header>
        <div class="flex items-center flex-1">
          <MIcon :name="type.icon" class="mr-2" />
          <span class="mr-2">{{ tc(type.labelKey, 2) }}</span>
          <span v-if="sectionTotals[type.moduleName] !== undefined" class="count-badge">
            {{ sectionTotals[type.moduleName] }}
          </span>
        </div>
      </template>
      <FlotoCrudContainer
        v-if="renderedKeys.includes(type.moduleName)"
        :selectable="selectable"
        :fetch-fn="fetchSectionAssets(type.moduleName)"
        :resource-name="tc(type.moduleName)"
        :item-key-prop="type.moduleName === constants.ASSET_CONSUMABLE ? 'rowKey' : 'id'"
        :show-no-data="false"
      >
        <template #list-items="{ items, pageInfo, toggleSelectItem, toggleSelectAll }">
          <div
            style="display: none"
            @vue:mounted="setSectionTotal(type.moduleName, pageInfo.total)"
            @vue:updated="setSectionTotal(type.moduleName, pageInfo.total)"
          ></div>
          <!-- ListTable drops its header (and select-all box) once rows are selected,
               so this bar is the only way back out of a selection. -->
          <div
            v-if="selectable && selectedFor(type.moduleName).length"
            class="p-3 flex items-center bulk-action-header"
            data-testid="asset-section-selection-bar"
          >
            <span class="mr-2">({{ selectedFor(type.moduleName).length }})</span>
            <FlotoAnchorLink
              class="flex items-center"
              data-testid="asset-section-unselect-all"
              @click="handleClearSelection(type.moduleName, toggleSelectAll)"
            >
              <MIcon name="minus-square" size="lg" class="mr-2" />
              {{ t('unselect_all') }}
            </FlotoAnchorLink>
          </div>
          <div class="overflow-x-auto">
            <ListTable
              :selectable="selectable"
              :resource-name="tc(type.moduleName)"
              :columns="columnsByModule[type.moduleName]"
              :items="items"
              :selected-item-ids="pageSelectedKeys(type.moduleName, items)"
              :toggle-select-item="
                (item) => handleToggleSelectItem(type.moduleName, item, toggleSelectItem)
              "
              :toggle-select-all="
                (selectValue) =>
                  handleToggleSelectAll(type.moduleName, items, selectValue, toggleSelectAll)
              "
              :update="() => {}"
              view="list"
              show-no-data
            >
              <template v-slot:row="rowSlotData">
                <TableRow
                  v-bind="rowSlotData"
                  :selected-item-ids="rowSelectedIds(type.moduleName, rowSlotData.item)"
                  :module-name="type.moduleName"
                  disabled
                  open-in-new-tab
                  :show-agent-status="false"
                />
              </template>
            </ListTable>
          </div>
        </template>
      </FlotoCrudContainer>
    </MCollapsePanel>
  </MCollapse>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAvailableColumnsForTable } from '@/modules/asset/helpers/table-columns'
import { allocationRowKey } from '@/data/asset'
import constants from '@/constants'
import ListTable from '@components/table/list-table.vue'
import TableRow from '@/modules/asset/components/list-table-row.vue'

defineOptions({ name: 'AssetTypeSections' })

const props = defineProps({
  // (moduleName) => (limit, offset, sortedColumn) => Promise<{ items, total }>
  fetchFnFor: { type: Function, required: true },
  selectable: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])

const { t, tc } = useI18n()

// Fixed columns per asset type; no column picker here.
const FIXED_COLUMN_KEYS = {
  [constants.ASSET_HARDWARE]: [
    'name',
    'displayName',
    'statusId',
    'assetTypeId',
    'hostName',
    'ipAddress',
    'assignedUserIds',
    'createdTime',
  ],
  [constants.ASSET_NON_IT]: [
    'name',
    'displayName',
    'assetTypeId',
    'statusId',
    'assignedUserIds',
    'createdTime',
  ],
  [constants.ASSET_CONSUMABLE]: [
    'name',
    'displayName',
    'assetTypeId',
    'allocationStatusId',
    'allocationLocationId',
    'allocationDepartmentId',
    'allocatedQuantityForUser',
    'allocatedOn',
    'createdTime',
  ],
}

const SECTION_TYPES = [
  { moduleName: constants.ASSET_HARDWARE, icon: 'hardware-asset', labelKey: 'asset_hardware' },
  { moduleName: constants.ASSET_NON_IT, icon: 'non-it-asset', labelKey: 'asset_non_it' },
  {
    moduleName: constants.ASSET_CONSUMABLE,
    icon: 'consumable-asset',
    labelKey: 'asset_consumable',
  },
]

// Collapsed panels render no table (rendering all three was the drawer's main cost);
// a one-row count request keeps their badges filled in.
const activeKeys = ref([constants.ASSET_HARDWARE])
// A section's list is fetched once, on first expand, and then kept mounted.
const renderedKeys = ref([constants.ASSET_HARDWARE])
watch(activeKeys, (keys) => {
  renderedKeys.value = [...new Set([...renderedKeys.value, ...keys])]
})
const sectionTotals = ref({})
const selectedItemsByType = ref({})

const setSectionTotal = (moduleName, total) => {
  // Guard against a no-op write: a new object reference here re-renders the
  // parent, which re-patches this hidden div, which fires @vue:updated again -
  // an infinite loop if every call always replaces sectionTotals.
  if (sectionTotals.value[moduleName] === total) {
    return
  }
  sectionTotals.value = { ...sectionTotals.value, [moduleName]: total }
}

onMounted(() => {
  SECTION_TYPES.filter((type) => !activeKeys.value.includes(type.moduleName)).forEach((type) => {
    props
      .fetchFnFor(type.moduleName)(1, 0)
      .then((response) => setSectionTotal(type.moduleName, response.total))
      .catch(() => {})
  })
})

const fetchSectionAssets = (moduleName) => (limit, offset, sortedColumn) => {
  return Promise.resolve(props.fetchFnFor(moduleName)(limit, offset, sortedColumn)).then(
    (response) => ({
      ...response,
      items: (response.items || []).map((item) => ({
        ...item,
        // Ids carry a ':model' suffix from transformAssetForList; the number is the part before it.
        id: Number(String(item.id).split(':')[0]),
        rowKey: allocationRowKey(item),
      })),
    })
  )
}

// Consumable allocations share an id; key by rowKey so each allocation selects separately.
const selectionKey = (i) => i.rowKey || i.id

const selectedFor = (moduleName) => selectedItemsByType.value[moduleName] || []

const selectedKeysByType = computed(() =>
  Object.fromEntries(
    Object.entries(selectedItemsByType.value).map(([moduleName, items]) => [
      moduleName,
      new Set(items.map(selectionKey)),
    ])
  )
)

// The CRUD container and TableRow track selection by `id`, which allocations share, so
// checkbox state is derived from our rowKey-based selection instead.
const isRowSelected = (moduleName, item) =>
  Boolean(selectedKeysByType.value[moduleName]?.has(selectionKey(item)))
const rowSelectedIds = (moduleName, item) => (isRowSelected(moduleName, item) ? [item.id] : [])
const pageSelectedKeys = (moduleName, pageItems) =>
  pageItems.filter((item) => isRowSelected(moduleName, item)).map(selectionKey)

const emitSelection = (moduleName, selected) => {
  selectedItemsByType.value = { ...selectedItemsByType.value, [moduleName]: selected }
  emit('selection-change', Object.values(selectedItemsByType.value).flat())
}

const handleToggleSelectItem = (moduleName, item, toggleSelectItem) => {
  toggleSelectItem(item)
  const current = selectedFor(moduleName)
  const key = selectionKey(item)
  emitSelection(
    moduleName,
    isRowSelected(moduleName, item)
      ? current.filter((i) => selectionKey(i) !== key)
      : [...current, item]
  )
}

// Same bookkeeping as row clicks; the CRUD payload is keyed by asset id and would collapse allocations.
const handleToggleSelectAll = (moduleName, pageItems, selectValue, toggleSelectAll) => {
  toggleSelectAll(selectValue)
  const pageKeys = new Set(pageItems.map(selectionKey))
  const current = selectedFor(moduleName).filter((i) => !pageKeys.has(selectionKey(i)))
  emitSelection(moduleName, selectValue ? [...current, ...pageItems] : current)
}

// allClear=true wipes selections on every page of this section, not just the visible one.
const handleClearSelection = (moduleName, toggleSelectAll) => {
  toggleSelectAll(false, true)
  emitSelection(moduleName, [])
}

const columnsFor = (moduleName) => {
  const isAllocationContext = moduleName === constants.ASSET_CONSUMABLE
  const available = getAvailableColumnsForTable(moduleName, [], false, isAllocationContext)
  return FIXED_COLUMN_KEYS[moduleName]
    .map((key) => available.find((c) => c.key === key))
    .filter(Boolean)
    .map((c) => ({ ...c, sortable: false }))
}

// computed, not a call in the template: columns rebuild only when translations change.
const columnsByModule = computed(() =>
  Object.fromEntries(SECTION_TYPES.map(({ moduleName }) => [moduleName, columnsFor(moduleName)]))
)
</script>

<style lang="less" scoped>
.count-badge {
  background-color: var(--neutral-lightest);
  color: var(--neutral-regular);
  border-radius: 10px;
  padding: 0 7px;
  font-size: 11.5px;
}
</style>

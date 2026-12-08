<template>
  <div class="flex !h-full flex-col flex-1">
    <FlotoCrudContainer
      prepend-new-item
      allow-keyboard-navigation
      class="!h-full"
      :fetch-fn="getAssetMovement"
      :show-no-data="false"
      @select-item="handleItemSelected"
    >
      <template #add-controls="{ refreshList }">
        <FlotoPageHeader :use-padding="false">
          <template #after-title>
            <MCol class="flex items-center justify-end">
              <MTooltip>
                <template #trigger>
                  <MButton
                    variant="neutral-lighter"
                    shape="circle"
                    :aria-label="t('refresh')"
                    :shadow="false"
                    class="cursor-pointer mx-2"
                    @click="refreshList"
                  >
                    <MIcon name="sync" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
              <ColumnSelector
                class="mx-1"
                :value="columns"
                :column-order="orderedColumns"
                :available-columns="allAvailableColumns"
                @change="($event) => updateColumnPreferences($event, refreshList)"
              />
            </MCol>
            <FlotoDropdownPicker
              id="create-new-btn"
              :options="createOptions"
              placement="bottomRight"
              avoid-keyboard-navigation
              @update:model-value="handleChange"
            >
              <template #trigger="{ toggle }">
                <MButton id="create-new-btn" class="flex items-center mx-2" @click="toggle">
                  {{ t('asset_movement') }}
                </MButton>
              </template>
              <template v-if="createOptions.length" #menu-item="{ item, selectItem }">
                <FlotoAnchorLink :id="item.key" :aria-label="item.name" @click="selectItem(item)">
                  <div class="flex">
                    <div>
                      {{ item.name }}
                    </div>
                  </div>
                </FlotoAnchorLink>
              </template>
            </FlotoDropdownPicker>
          </template>
        </FlotoPageHeader>
        <MRow class="mb-2 mx-2" :gutter="0">
          <MCol class="!flex !items-stretch">
            <slot name="search-selector" :refresh-list="refreshList">
              <FlotoSearchSelector
                :module-name="moduleName"
                allow-pin
                persist-search
                icon-name="list"
                trigger-class="dropdown-button mr-2 py-1.5!"
                @change="handleSearchChange($event, refreshList)"
              />
            </slot>
            <div class="flex-1">
              <slot name="search" :refresh-list="refreshList">
                <FlotoSearchBar
                  :allow-keywords="false"
                  :module-name="Constants.ASSET_MOVEMENT"
                  :persist-criteria="true"
                  :default-value="currentSelectedSearch.qualifications"
                  @change="refreshList"
                />
              </slot>
            </div>
          </MCol>
        </MRow>
      </template>
      <template #form>
        <span />
      </template>
      <template #list-items="listSlotData">
        <div class="w-full flex flex-col flex-1">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0"
                    :class="{
                      'flex-1 h-full': listSlotData.items.length === 0,
                    }"
                  >
                    <ListTable
                      v-if="listSlotData.items.length >= 0"
                      :key="`${columns.length}`"
                      :shrink-table="false"
                      :selectable="false"
                      :resource-name="tc(moduleName)"
                      :columns="columns"
                      view="list"
                      show-no-data
                      v-bind="listSlotData"
                      @update="listSlotData.update"
                      @item-click="listSlotData.activateItem"
                    >
                      <template #row="rowSlotData">
                        <TableRow
                          v-bind="rowSlotData"
                          :module-name="moduleName"
                          :location-map="locationMap"
                          :requester-map="getRequesterMapForItems(listSlotData.items)"
                          :selectable="currentSelectedSearch.systemName !== 'archived deployments'"
                        />
                      </template>
                    </ListTable>
                  </div>
                </FlotoScrollView>
              </FlotoFixedView>
            </MCol>
          </MRow>
        </div>
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          <FlotoLink
            :to="
              modulesStore.getModuleRoute('asset-management', 'movement-view', {
                params: { id: item.id },
              })
            "
            class="mr-2"
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import ColumnSelector from '@/components/crud/column-selector.vue'
import ListTable from '@/components/table/list-table.vue'
import { flattenFields } from '@/data/form'
import { transformSearchCriteriasForServer } from '@/data/search'
import { useFormComputed } from '@/state/form/helpers'
import { usePageComputed } from '@/state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useLocationComputed } from '@/state/location/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { getAssetMovementApi } from '../../api/asset-movement-api'
import { getAvailableColumnsForTable } from '../../helpers/asset-movement-table-columns'
import TableRow from './list-table-row.vue'
import { searchLocationsApi } from '@/state/location/api'
import { flattenRecursive } from '@/data/recursive'
import { getRequestersApi } from '@/modules/users/users-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import Constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'AssetMovement',
})

const props = defineProps({
  moduleName: {
    type: String,
    default: Constants.ASSET_MOVEMENT,
  },
})

// Composables
const router = useRouter()
const { t, tc } = useI18n()
const modulesStore = useModulesStore()

// Store helpers
const { locationOptions } = useLocationComputed()
const { defaultListingColumns, userPreferences } = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const pageComputed = usePageComputed()
// Result unused: this page reads its search from the page store (its selector writes there too).
usePersistedSearch(props.moduleName, { savedSearches: true })
const formComputed = useFormComputed()
const statusMethods = useStatusMethods()

// Reactive state
const orderedColumns = ref([])
const allAvailableColumns = ref([])
const columns = ref([])
const requesterCache = ref({})
const locationCache = ref({})

// Computed properties
const searchCriterias = computed(() => {
  return pageComputed[`${props.moduleName}SearchCriterias`]?.() || []
})

const currentSelectedSearch = computed(() => {
  return pageComputed[`${props.moduleName}SelectedSearch`]?.() || {}
})

const asset_movementForm = computed(() => {
  return formComputed.asset_movementForm?.value
})

const hasLocationColumn = computed(() => {
  return (
    columns.value.some((column) => column.key === 'fromLocation') ||
    columns.value.some((column) => column.key === 'toLocation')
  )
})

const hasRequesterColumn = computed(() => {
  return columns.value.some((column) => column.key === 'requesterId')
})

const locationMap = computed(() => {
  if (!hasLocationColumn.value) {
    return {}
  }
  const flattenedLocations = flattenRecursive(locationOptions.value, 'children')
  const map = {}
  flattenedLocations.forEach((location) => {
    map[location.id] = location.name
  })

  // Merge with cached locations
  Object.keys(locationCache.value).forEach((id) => {
    if (!map[id]) {
      map[id] = locationCache.value[id]
    }
  })

  return map
})

const createOptions = computed(() => {
  return [
    {
      key: 'send_to_repair',
      name: `${t('send_to_repair')} `,
      route: modulesStore.getModuleRoute('asset-management', 'movement-assettorepair'),
    },
    {
      key: 'return_from_repair',
      name: `${t('return_from_repair')} `,
      route: modulesStore.getModuleRoute('asset-management', 'movement-assetfromrepair'),
    },
    {
      key: 'asset_transfer',
      name: `${t('asset_transfer')} `,
      route: modulesStore.getModuleRoute('asset-management', 'movement-assettransfer'),
    },
  ]
})

// Methods
const handleChange = (v) => {
  const item = createOptions.value.find((o) => o.key === v)
  if (item.route) {
    router.push(item.route)
  }
}

const handleSearchChange = (_, refreshList) => {
  refreshList()
}

const handleItemSelected = (item) => {
  router.push(
    modulesStore.getModuleRoute('asset-management', 'movement-view', {
      params: {
        id: item.id,
      },
    })
  )
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(props.moduleName))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const allFields = flattenFields((asset_movementForm.value || {}).fields || [])
  const filteredFields = allFields.filter(
    (f) => ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number'].indexOf(f.type) >= 0
  )
  const availableColumns = Object.freeze(getAvailableColumnsForTable(filteredFields))
  allAvailableColumns.value = availableColumns
  changeOrderedColumns()
}

const updateColumnPreferences = (value, refreshFn) => {
  const cols = value.map((v) => v.key)
  const moduleName = props.moduleName
  updateModulePreference({
    moduleName,
    columns: cols,
  }).then(() => refreshFn())
}

const getAssetMovement = async (limit, offset, sortedColumn) => {
  const searchCriteriasValue = transformSearchCriteriasForServer(
    props.moduleName,
    searchCriterias.value
  )

  const response = await getAssetMovementApi(searchCriteriasValue, limit, offset, sortedColumn)

  // Pre-cache requester and location data
  const promises = []

  if (hasRequesterColumn.value && response.items && response.items.length > 0) {
    promises.push(preloadRequesterData(response.items))
  }

  if (hasLocationColumn.value && response.items && response.items.length > 0) {
    promises.push(preloadLocationData(response.items))
  }

  if (promises.length > 0) {
    await Promise.all(promises)
  }

  return response
}

const getRequesterMapForItems = (items) => {
  if (!hasRequesterColumn.value || !items) {
    return {}
  }
  return requesterCache.value
}

const preloadRequesterData = async (items) => {
  const requesterIds = items
    .map((item) => item.requesterId)
    .filter((id) => id && !requesterCache.value[id])

  if (requesterIds.length > 0) {
    try {
      const data = await getRequestersApi(false, { ids: requesterIds }, requesterIds.length, 0)
      data.items.forEach((requester) => {
        requesterCache.value[requester.id] = {
          name: requester.name,
          email: requester.email,
          userLogOnName: requester.userLogOnName,
        }
      })
    } catch {
      // Handle error silently, fallback to showing IDs
    }
  }
}

const preloadLocationData = async (items) => {
  const locationIds = []
  items.forEach((item) => {
    if (item.fromLocation && !locationCache.value[item.fromLocation]) {
      locationIds.push(item.fromLocation)
    }
    if (item.toLocation && !locationCache.value[item.toLocation]) {
      locationIds.push(item.toLocation)
    }
  })

  const uniqueLocationIds = [...new Set(locationIds)]

  if (uniqueLocationIds.length > 0) {
    try {
      const data = await searchLocationsApi(
        {
          quals: [
            buildRelationalQualificationStructure('id', 'in', uniqueLocationIds, 'long', 'db'),
          ],
        },
        uniqueLocationIds.length,
        0,
        { archived: true }
      )

      data.items.forEach((location) => {
        locationCache.value[location.id] = location.name
      })
    } catch {
      // Handle error silently, fallback to showing IDs
    }
  }
}

const clearCaches = () => {
  requesterCache.value = {}
  locationCache.value = {}
}

// Watchers
watch(
  asset_movementForm,
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  userPreferences,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)

watch(
  searchCriterias,
  () => {
    clearCaches()
  },
  { deep: true }
)

// Lifecycle
onMounted(() => {
  statusMethods.fetch(props.moduleName)
  prepareAvailableColumns()
  clearCaches()
})
</script>
